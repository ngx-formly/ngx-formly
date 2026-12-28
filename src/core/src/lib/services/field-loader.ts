import {
  ApplicationRef,
  effect,
  ErrorHandler,
  Injector,
  isSignal,
  PendingTasks,
  signal,
  untracked,
} from '@angular/core';
import { AbstractControl, FormControl, UntypedFormArray, UntypedFormGroup } from '@angular/forms';
import { isObservable, Subscription } from 'rxjs';
import { FormlyComponentLoader, FormlyFieldConfig, FormlyFieldConfigCache, FormlyValueChangeEvent } from '../models';
import type { FieldExpressionExtension } from '../extensions/field-expression-legacy/field-expression';
import {
  acceptsImperativeApi,
  createdControls,
  isLeafControl,
  registerControl,
  unregisterControl,
} from '../extensions/field-form/utils';
import { assignFieldValue, clone, defineHiddenProp, getFieldValue, getKeyPath, hasKey, isEqualValue } from '../utils';
import type { FormlyConfig } from './formly.config';

type LoadFn = FormlyComponentLoader<unknown>;

interface HideWatcher {
  hide: unknown;
  /** The last value of an Observable. */
  hidden?: boolean;
  stop: () => void;
}

interface PendingField {
  loadFns: LoadFn[];
  /** Whether the field was part of its parent. Such a field stops waiting when it is removed from the parent. */
  attached: boolean;
  /** Whether the field was hidden in the last check of the form. */
  hidden?: boolean;
  /** The controls that the application disabled together with the form, while the field had none. */
  disabledWith?: AbstractControl[];
}

const fieldLoaders = new WeakMap<FormlyFieldConfig, FieldLoader>();

const pendingValidator = () => ({ formlyLoading: true });

function getRoot(field: FormlyFieldConfigCache): FormlyFieldConfigCache {
  return field.parent ? getRoot(field.parent) : field;
}

function isAttached(field: FormlyFieldConfigCache): boolean {
  return !field.parent || (!!field.parent.fieldGroup?.includes(field) && isAttached(field.parent));
}

/** Without the object, Angular turns `undefined` into `null`, which would end up in the model. */
const createTemporaryControl = (value: unknown) => new FormControl({ value, disabled: false }, pendingValidator);

/** Parent types can read the control and the props of their children, also while these wait for a component. */
function addPlaceholder(field: FormlyFieldConfigCache) {
  if (!field) {
    return;
  }

  field.props ??= {};
  if (!hasKey(field) && field.fieldGroup) {
    field.fieldGroup.forEach(addPlaceholder);
  } else if (!field.formControl) {
    const value = hasKey(field) && field.parent ? getFieldValue(field) : field.defaultValue;
    defineHiddenProp(field, 'formControl', createTemporaryControl(value));
    defineHiddenProp(field, '_placeholder', true);
  }
}

/** A group without a key does not disable its children. */
function hasDisabledParent({ parent }: FormlyFieldConfigCache): boolean {
  if (!parent || parent.cascadeDisabled === false) {
    return false;
  }

  return (hasKey(parent) && !!parent.props?.disabled) || hasDisabledParent(parent);
}

function disable(field: FormlyFieldConfigCache) {
  if (field.fieldGroup) {
    // Angular would not reset the property of the group when a parent is enabled.
    if (field.cascadeDisabled !== false) {
      field.fieldGroup.forEach((f) => f && disable(f));
    }
  } else if (hasKey(field)) {
    field.props.disabled = true;
  }
}

function disableControl(field: FormlyFieldConfigCache) {
  if (!hasKey(field) && field.fieldGroup) {
    field.fieldGroup.forEach((f) => f && disableControl(f));
  } else if (acceptsImperativeApi(field.formControl)) {
    field.formControl?.disable();
  }
}

function getDisabledControls(field: FormlyFieldConfigCache): AbstractControl[] {
  if (field?.fieldGroup) {
    return field.fieldGroup.flatMap(getDisabledControls);
  }

  return field?.formControl?.disabled ? [field.formControl] : [];
}

/** Shares a control with a field outside of its array, which would otherwise enable a disabled control. */
export function shareControl(field: FormlyFieldConfigCache, control: FormlyFieldConfigCache['formControl']) {
  registerControl(field, control);
  if (isLeafControl(control) && control.disabled) {
    field.props.disabled = true;
  }
}

/** Shares the control of an array row with a field outside of the array, once the row is built. */
export function shareControlWhenBuilt(
  field: FormlyFieldConfigCache,
  row: FormlyFieldConfigCache,
  getTarget: () => FormlyFieldConfigCache,
) {
  fieldLoaders.get(getRoot(field))?.waitForRow(field, row, getTarget);
}

/** Loads the components that a field needs to be rendered. Returns false if there are none. */
export function loadRenderedField(field: FormlyFieldConfigCache): boolean {
  return !!fieldLoaders.get(getRoot(field))?.waitToRender(field);
}

/**
 * Loads the types and wrappers that use `loadComponent`, for one form.
 *
 * - `loadForm()` loads what is known from the configuration, before the form is built.
 * - `waitToBuild()` and `waitForComponents()` find what is only known during a build. These fields are pending:
 *   they are skipped, and built once their components are loaded.
 *
 * The form is `initializing` until both are done for the first time, and invalid while one of its fields is pending.
 */
export class FieldLoader {
  /** Called when the state of the form may have changed after a load. */
  onLoad?: () => void;

  private readonly _initializing = signal(false);
  readonly initializing = this._initializing.asReadonly();

  /** The root field of the form component. A builder without a form component has none. */
  private root?: FormlyFieldConfigCache;
  /** False from the moment that the form gets new fields until they can be displayed. */
  private initialized = true;
  private _waitingToBuild = false;
  /** Identifies the last call of `loadForm()`, so that the result of a previous one is ignored. */
  private loadId = 0;
  private destroyed = false;

  /** Includes the fields whose component failed to load. */
  private readonly pendingFields = new Map<FormlyFieldConfigCache, PendingField>();
  /** Fields outside of an array that wait for one of its rows, with a function that finds the field to share with. */
  private readonly waitingForRow = new Map<FormlyFieldConfigCache, () => FormlyFieldConfigCache>();
  /** Follows the `hide` expression of fields that failed to load, which are never built. */
  private readonly hideWatchers = new Map<FormlyFieldConfigCache, HideWatcher>();
  private readonly loading = new Set<LoadFn>();
  private readonly failed = new Set<LoadFn>();

  /** Follows the controls of the previous fields, which are not displayed while the form waits for the new ones. */
  private controlChanges?: Subscription;
  private lastChange?: FormlyValueChangeEvent;
  /** The fields that are built again after a load. */
  private rebuildTarget?: FormlyFieldConfigCache;

  private disabledFieldsMarked = false;
  private invalidForm?: AbstractControl;
  // Every form component adds its own validator, because several of them can share a form.
  private readonly formValidator = () => ({ formlyLoading: true });

  constructor(
    private readonly config: FormlyConfig,
    private readonly injector: Injector | null,
    private readonly build: (field: FormlyFieldConfig) => void,
  ) {}

  /** Whether the form component waits before it builds the current fields. */
  get waitingToBuild() {
    return this._waitingToBuild;
  }

  /**
   * Whether the application disabled the form during the load, so that the late fields have to be disabled too.
   * This removes the errors of the form, unlike disabling each of its fields.
   */
  isDisabledDuringLoad(form: AbstractControl | undefined) {
    return !!form && this.invalidForm === form && form.disabled && !form.errors?.formlyLoading;
  }

  /** Disables the fields of the first build, and those that wait for another type after it. */
  disableForm(form: AbstractControl) {
    form.disable();
    this.disabledFieldsMarked = false;
  }

  /** Has to run before a build, because a new field enables the form again. */
  markDisabledFields() {
    const disabled = !!this.root && this.isDisabledDuringLoad(this.root.form);
    // Fields that are added after the form was disabled stay enabled.
    if (disabled && !this.disabledFieldsMarked) {
      const controls = getDisabledControls(this.root);
      this.getFormFields().forEach((field) => (this.pendingFields.get(field).disabledWith ??= controls));
    }
    this.disabledFieldsMarked = disabled;
  }

  /** Returns the last value that the application gave to a previous control during the load, once. */
  takeLastChange() {
    const change = this.lastChange;
    this.lastChange = undefined;
    return change;
  }

  register(root: FormlyFieldConfig) {
    fieldLoaders.set(root, this);
  }

  /** Prepares for new fields, whose components can be loaded again if they failed before. */
  reset() {
    this.initialized = false;
    this.pendingFields.clear();
    this.clearWaitingForRow();
    this.stopHideWatchers();
    this.failed.clear();
  }

  destroy() {
    this.destroyed = true;
    this.loadId++;
    this.controlChanges?.unsubscribe();
    this.pendingFields.clear();
    this.clearWaitingForRow();
    this.stopHideWatchers();
    this.setFormPending(false);
  }

  /** Loads the components of new fields, then calls `onLoaded`. Returns false if the form can be built right away. */
  loadForm(root: FormlyFieldConfig, onLoaded: () => void): boolean {
    this.root = root;
    const loadId = ++this.loadId;
    const loadFns = this.initialized
      ? []
      : this.config.getPendingLoaders(root, true).filter((loadFn) => !this.failed.has(loadFn));
    this._waitingToBuild = loadFns.length > 0;
    this.controlChanges?.unsubscribe();
    if (!this._waitingToBuild) {
      return false;
    }

    this._initializing.set(true);
    this.setFormPending(true);
    this.controlChanges = new Subscription();
    this.followControls(root.form);
    void this.injector.get(PendingTasks).run(async () => {
      await this.load(loadFns);
      if (loadId === this.loadId) {
        this.runGuarded(onLoaded);
      }
    });

    return true;
  }

  /** Updates the form after a build or a load, either of which can change the pending fields. */
  updateForm() {
    if (this._waitingToBuild) {
      // Another form with the same options was built.
      return;
    }

    this.removeDetachedFields();
    this.resetHiddenFields();
    const fields = this.getFormFields().map((field) => this.pendingFields.get(field));
    if (!this.initialized) {
      // The first build can reveal more types: display the form once these are loaded too.
      this.initialized = !fields.some(({ loadFns }) => loadFns.some((loadFn) => this.loading.has(loadFn)));
      this._initializing.set(!this.initialized);
    }
    this.watchHideExpressions();
    this.setFormPending(this.hasVisiblePendingField());
  }

  /** Whether `updateForm()` has to run because a pending field was hidden or displayed. */
  get visibilityChanged() {
    if (this._waitingToBuild || !this.root) {
      return false;
    }

    return (
      !!this.invalidForm !== this.hasVisiblePendingField() ||
      this.getFormFields().some((field) => this.pendingFields.get(field).hidden !== this.isHidden(field))
    );
  }

  /** Returns true if the field cannot be built yet, because its type is not loaded. */
  waitToBuild(field: FormlyFieldConfigCache): boolean {
    if (field._waitingRow) {
      return true;
    }

    const pending = this.waitFor(field, this.getTypeLoadFns(field));
    if (pending) {
      addPlaceholder(field);
    }

    return pending;
  }

  /** Removes the temporary control of a field before it is built. */
  removePlaceholder(field: FormlyFieldConfigCache) {
    if (field._placeholder) {
      delete field._placeholder;
      delete (field as { formControl?: unknown }).formControl;
    }
  }

  waitForRow(field: FormlyFieldConfigCache, row: FormlyFieldConfigCache, getTarget: () => FormlyFieldConfigCache) {
    defineHiddenProp(field, '_waitingRow', row);
    field.formControl = getTarget()?.formControl ?? createTemporaryControl(getFieldValue(field));
    this.waitingForRow.set(field, getTarget);
  }

  /** Lets the next build of these fields, possibly by another form component, find their control again. */
  private clearWaitingForRow() {
    this.waitingForRow.forEach((_, field) => {
      delete field._waitingRow;
      field.formControl = null;
    });
    this.waitingForRow.clear();
  }

  /** Connects the fields that waited for an array row which is built or removed now. */
  connectFields() {
    this.waitingForRow.forEach((getTarget, field) => {
      const row = field._waitingRow;
      if (row?._placeholder && isAttached(row) && isAttached(field)) {
        return;
      }

      this.waitingForRow.delete(field);
      if (!row || !isAttached(field)) {
        // The array has already connected the field to another row.
        return;
      }

      delete field._waitingRow;
      field.formControl = null;
      const control = getTarget()?.formControl;
      if (control) {
        shareControl(field, control);
      }
      this.build(field);
      field.options.detectChanges(field);
    });
  }

  /** Finds the types and wrappers that were set during the build, for example by an expression. */
  waitForComponents(field: FormlyFieldConfigCache) {
    // Without a view the components are only needed if the fields are rendered later.
    if (!field?.options?._viewContainerRef) {
      return;
    }

    this.waitFor(field, this.config.getPendingLoaders(field));
    // The children of a field without its type are not built.
    if (!this.getTypeLoadFns(field).length) {
      field.fieldGroup?.forEach((f) => this.waitForComponents(f));
    } else if (createdControls.has(field.formControl) && !field._componentRefs?.length) {
      // The type can bring its own children, which need another kind of control.
      unregisterControl(field);
      field.formControl = null;
      addPlaceholder(field);
    }
  }

  /** Returns true if the field cannot be rendered yet, because its type or a wrapper is not loaded. */
  waitToRender(field: FormlyFieldConfigCache): boolean {
    const pending = this.waitFor(field, this.config.getPendingLoaders(field));
    if (pending) {
      // The field is being rendered.
      this.updateFormLater();
    }

    return pending;
  }

  /** The functions that load the type, without which the field cannot be built. */
  private getTypeLoadFns({ type, fieldGroup, options }: FormlyFieldConfigCache) {
    // Without a view the component is never created, so only the rendering has to wait.
    return options?._viewContainerRef ? this.config.getPendingLoaders({ type, fieldGroup, wrappers: [] }) : [];
  }

  private waitFor(field: FormlyFieldConfigCache, loadFns: LoadFn[]): boolean {
    if (!loadFns.length || !this.injector) {
      this.pendingFields.delete(field);
      if (field._pending) {
        field._pending = false;
        field._onLoaded?.();
        delete field._onLoaded;
      }
      return false;
    }

    this.addPendingField(field, { loadFns, attached: isAttached(field) });
    loadFns
      .filter((loadFn) => !this.loading.has(loadFn) && !this.failed.has(loadFn))
      .forEach((loadFn) => this.loadPendingFields(loadFn));

    return true;
  }

  private addPendingField(field: FormlyFieldConfigCache, pendingField: PendingField) {
    defineHiddenProp(field, '_pending', true);
    this.pendingFields.set(field, { ...this.pendingFields.get(field), ...pendingField });
  }

  private loadPendingFields(loadFn: LoadFn) {
    this.loading.add(loadFn);
    void this.injector.get(PendingTasks).run(async () => {
      await this.load([loadFn]);
      this.loading.delete(loadFn);
      if (!this.destroyed) {
        this.buildLoadedFields();
        this.onLoad?.();
      }
    });
  }

  private async load(loadFns: LoadFn[]) {
    const { injector } = this.injector.get(ApplicationRef);
    await Promise.all(
      loadFns.map(async (loadFn) => {
        try {
          await this.config.loadComponent(loadFn, injector);
        } catch (error) {
          this.failed.add(loadFn);
          console.error('[Formly Error] A field type or wrapper could not be loaded.', error);
        }
      }),
    );
  }

  private buildLoadedFields() {
    const { initialized } = this;
    this.markDisabledFields();
    // The fields stay enabled if the application enabled the form again.
    const disabledFields = [...this.pendingFields]
      .filter(([, { disabledWith }]) => disabledWith && (!disabledWith.length || disabledWith.some((c) => c.disabled)))
      .map(([field]) => field);
    const targets = new Map<FormlyFieldConfigCache, FormlyFieldConfigCache[]>();
    this.pendingFields.forEach((pendingField, field) => {
      if (this.canBuild(field, pendingField)) {
        const target = this.getBuildTarget(field, pendingField);
        targets.set(target, [...(targets.get(target) ?? []), field]);
      }
    });

    targets.forEach((fields, target) => {
      // The build of a previous target can already have included or removed these fields.
      const entries = [...this.pendingFields].filter(
        ([field, { attached }]) => fields.includes(field) && (!attached || isAttached(field)),
      );
      if (!entries.length) {
        return;
      }

      const previousValue = clone(getFieldValue(target));
      if (!this.runGuarded(() => this.rebuild(target))) {
        // Keep the fields pending, so that an incomplete form is not valid and the other fields are still built.
        entries.forEach(([field, pendingField]) => this.addPendingField(field, pendingField));
        return;
      }

      // The parents were possibly disabled while the fields were loading.
      fields.filter(hasDisabledParent).forEach(disable);

      const value = getFieldValue(target);
      // Default values of the first build are not reported either.
      if (initialized && target.parent && !fields.includes(target) && !isEqualValue(previousValue, value)) {
        target.options.fieldChanges.next({ field: target, value, type: 'valueChanges' });
      }
    });
    disabledFields.filter((field) => !field._pending && isAttached(field)).forEach(disableControl);
  }

  private canBuild(field: FormlyFieldConfigCache, { loadFns, attached }: PendingField) {
    return (!attached || isAttached(field)) && loadFns.every((loadFn) => this.config.isLoaded(loadFn));
  }

  /** The closest array or root, whose build also applies the expressions and validators of the parents. */
  private getBuildTarget(field: FormlyFieldConfigCache, { attached }: PendingField) {
    let target = field;
    while (target.parent && attached && (target === field || !target.fieldArray)) {
      target = target.parent;
    }

    return target;
  }

  private rebuild(target: FormlyFieldConfigCache) {
    const { options } = target;
    const initialModel = options._initialModel;
    // These defaults were applied before, so the user or the application has cleared the fields.
    const clearedFields = this.getClearedFields(target);
    clearedFields.forEach((field) => defineHiddenProp(field, '_keepEmpty', true));
    this.rebuildTarget = target;
    try {
      this.build(target);
    } finally {
      this.rebuildTarget = undefined;
      clearedFields.forEach((field) => delete field._keepEmpty);
      if (!target.parent) {
        // The user may have changed the model since the first build.
        options._initialModel = initialModel;
      }
    }
  }

  private getClearedFields(field: FormlyFieldConfigCache): FormlyFieldConfigCache[] {
    if (!field) {
      return [];
    }

    const cleared =
      hasKey(field) &&
      !!field._expressions &&
      !field._pending &&
      !field._hide &&
      field.defaultValue !== undefined &&
      getFieldValue(field) === undefined;

    return [...(cleared ? [field] : []), ...(field.fieldGroup ?? []).flatMap((f) => this.getClearedFields(f))];
  }

  /** Whether a build after a load has to keep the field hidden, because one of its parents is. */
  isRebuildHidden(field: FormlyFieldConfigCache): boolean {
    return field === this.rebuildTarget && this.isHidden(field);
  }

  /** Writes the values that the application sets on the previous controls to the model, like a displayed field does. */
  private followControls(control: FormlyFieldConfigCache['formControl']) {
    if (control instanceof UntypedFormGroup || control instanceof UntypedFormArray) {
      Object.values(control.controls).forEach((c) => this.followControls(c));
      return;
    }

    const field = control?._fields?.[0];
    if (!field || !isLeafControl(control)) {
      return;
    }

    this.controlChanges.add(
      control.valueChanges.subscribe((controlValue: unknown) => {
        const value = (field.parsers ?? []).reduce(
          (v: unknown, parse) => (parse as (value: unknown, field: FormlyFieldConfig) => unknown)(v, field),
          controlValue,
        );
        assignFieldValue(field, value);
        this.lastChange = { field, value, type: 'valueChanges' };
      }),
    );
  }

  /** Clears the model of the fields that were hidden since the last check, like a field that is built. */
  private resetHiddenFields() {
    this.getFormFields().forEach((field) => {
      const pendingField = this.pendingFields.get(field);
      const hidden = this.isHidden(field);
      if (hidden && pendingField.hidden === false && !field._expressions) {
        this.resetField(field, field.parent?.model, field);
      }
      pendingField.hidden = hidden;
    });
  }

  // The children of a pending field are not built, so they do not know their model.
  private resetField(field: FormlyFieldConfig, model: unknown, pendingField: FormlyFieldConfigCache) {
    if (!field || !(field.resetOnHide ?? this.config.extras.resetFieldOnHide)) {
      return;
    }
    if (!hasKey(field)) {
      field.fieldGroup?.forEach((f) => this.resetField(f, model, pendingField));
      return;
    }

    const path = getKeyPath(field);
    const key = path.pop();
    const target = path.reduce((value, k) => value?.[k] as Record<string, unknown>, model as Record<string, unknown>);
    if (target?.[key] === undefined) {
      return;
    }

    delete target[key];
    pendingField.options.fieldChanges.next({ field, value: undefined, type: 'valueChanges' });
  }

  /** Returns false if the function throws. */
  private runGuarded(fn: () => void): boolean {
    try {
      fn();
      return true;
    } catch (error) {
      this.injector.get(ErrorHandler).handleError(error);
      return false;
    }
  }

  private removeDetachedFields() {
    this.pendingFields.forEach(({ attached }, field) => {
      if (attached && !isAttached(field)) {
        this.pendingFields.delete(field);
      }
    });
  }

  /** The pending fields of the form, without those that a component builds on its own. */
  private getFormFields() {
    return [...this.pendingFields.keys()].filter((field) => isAttached(field) && getRoot(field) === this.root);
  }

  /** Hidden fields are not part of the form, so it can be valid without them. */
  private hasVisiblePendingField() {
    return this.getFormFields().some((field) => !this.isHidden(field));
  }

  /** Observables and signals can change without a check of the form. The other expressions are evaluated by `isHidden()`. */
  private watchHideExpressions() {
    const fields = this.getFormFields().filter(
      (field) => !field._expressions && this.pendingFields.get(field).loadFns.some((loadFn) => this.failed.has(loadFn)),
    );
    this.stopHideWatchers((field, { hide }) => !fields.includes(field) || field.expressions?.hide !== hide);
    fields
      .filter((field) => !this.hideWatchers.has(field))
      .forEach((field) => untracked(() => this.watchHideExpression(field)));
  }

  private watchHideExpression(field: FormlyFieldConfigCache) {
    const hide: unknown = field.expressions?.hide;
    if (isSignal(hide)) {
      const ref = effect(
        () => {
          hide();
          this.updateFormLater();
        },
        { injector: this.injector },
      );
      this.hideWatchers.set(field, { hide, stop: () => ref.destroy() });
    } else if (isObservable(hide)) {
      const watcher: HideWatcher = { hide, hidden: false, stop: () => subscription.unsubscribe() };
      this.hideWatchers.set(field, watcher);
      const subscription = hide.subscribe((hidden) => {
        watcher.hidden = !!hidden;
        this.updateFormLater();
      });
    }
  }

  private stopHideWatchers(filter?: (field: FormlyFieldConfigCache, watcher: HideWatcher) => boolean) {
    this.hideWatchers.forEach((watcher, field) => {
      if (!filter || filter(field, watcher)) {
        watcher.stop();
        this.hideWatchers.delete(field);
      }
    });
  }

  /** For changes during a change detection, in which the form can already be checked. */
  updateFormLater() {
    void Promise.resolve().then(() => !this.destroyed && this.onLoad?.());
  }

  private isHidden(field: FormlyFieldConfigCache): boolean {
    if (field.hide || (field.parent && this.isHidden(field.parent))) {
      return true;
    }
    if (field._expressions) {
      return false;
    }

    // The expressions of a field that is not built are not evaluated yet.
    const extension = this.config.extensions['field-expression'] as FieldExpressionExtension | undefined;
    try {
      return this.hideWatchers.get(field)?.hidden ?? !!extension?.isHidden?.(field);
    } catch {
      // The build of the field reports the error.
      return false;
    }
  }

  private setFormPending(pending: boolean) {
    const form = pending ? this.root.form : undefined;
    if (this.invalidForm === form) {
      return;
    }

    if (this.invalidForm) {
      this.removeFormError(this.invalidForm);
    }
    this.invalidForm = form;
    if (form) {
      this.addFormError(form);
    }
  }

  // Both set the errors directly, because an update of the validity also emits the value of the form.
  private addFormError(form: AbstractControl) {
    const { errors } = form;
    form.addValidators(this.formValidator);
    if (form.asyncValidator) {
      // Stop a running check, whose result would replace the error.
      form.updateValueAndValidity({ emitEvent: false });
    }
    form.setErrors({ ...errors, ...form.errors, ...this.formValidator() });
  }

  private removeFormError(form: AbstractControl) {
    form.removeValidators(this.formValidator);
    if (form.asyncValidator) {
      form.updateValueAndValidity();
    } else if (!form.validator?.(form)?.formlyLoading) {
      const { formlyLoading: _, ...errors } = form.errors ?? {};
      form.setErrors(Object.keys(errors).length ? errors : null);
    }
  }
}
