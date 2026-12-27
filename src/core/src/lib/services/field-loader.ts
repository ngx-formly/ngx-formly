import { ApplicationRef, ErrorHandler, Injector, PendingTasks, signal } from '@angular/core';
import { AbstractControl, FormControl } from '@angular/forms';
import { FormlyComponentLoader, FormlyFieldConfig, FormlyFieldConfigCache } from '../models';
import { clone, defineHiddenProp, getFieldValue, hasKey, isEqualValue } from '../utils';
import type { FormlyConfig } from './formly.config';

type LoadFn = FormlyComponentLoader<unknown>;

interface PendingField {
  loadFns: LoadFn[];
  /** Whether the field was part of its parent. Such a field stops waiting when it is removed from the parent. */
  attached: boolean;
}

const fieldLoaders = new WeakMap<FormlyFieldConfig, FieldLoader>();

const pendingValidator = () => ({ formlyLoading: true });

function getRoot(field: FormlyFieldConfigCache): FormlyFieldConfigCache {
  return field.parent ? getRoot(field.parent) : field;
}

function isAttached(field: FormlyFieldConfigCache): boolean {
  return !field.parent || (!!field.parent.fieldGroup?.includes(field) && isAttached(field.parent));
}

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
    defineHiddenProp(field, 'formControl', new FormControl(value, pendingValidator));
    defineHiddenProp(field, '_placeholder', true);
  }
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
  private readonly loading = new Set<LoadFn>();
  private readonly failed = new Set<LoadFn>();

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

  register(root: FormlyFieldConfig) {
    fieldLoaders.set(root, this);
  }

  /** Prepares for new fields, whose components can be loaded again if they failed before. */
  reset() {
    this.initialized = false;
    this.pendingFields.clear();
    this.failed.clear();
  }

  destroy() {
    this.destroyed = true;
    this.loadId++;
    this.pendingFields.clear();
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
    if (!this._waitingToBuild) {
      return false;
    }

    this._initializing.set(true);
    this.setFormPending(true);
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
    const fields = this.getFormFields();
    if (!this.initialized) {
      // The first build can reveal more types: display the form once these are loaded too.
      this.initialized = !fields.some(({ loadFns }) => loadFns.some((loadFn) => this.loading.has(loadFn)));
      this._initializing.set(!this.initialized);
    }
    this.setFormPending(fields.length > 0);
  }

  /** Returns true if the field cannot be built yet, because its type is not loaded. */
  waitToBuild(field: FormlyFieldConfigCache): boolean {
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

  /** Finds the types and wrappers that were set during the build, for example by an expression. */
  waitForComponents(field: FormlyFieldConfigCache) {
    if (!field) {
      return;
    }

    this.waitFor(field, this.config.getPendingLoaders(field));
    // The children of a field without its type are not built.
    if (!this.getTypeLoadFns(field).length) {
      field.fieldGroup?.forEach((f) => this.waitForComponents(f));
    }
  }

  /** Returns true if the field cannot be rendered yet, because its type or a wrapper is not loaded. */
  waitToRender(field: FormlyFieldConfigCache): boolean {
    const pending = this.waitFor(field, this.config.getPendingLoaders(field));
    if (pending) {
      // The field is being rendered, so update the form afterwards.
      void Promise.resolve().then(() => !this.destroyed && this.onLoad?.());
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
    this.pendingFields.set(field, pendingField);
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

      const value = getFieldValue(target);
      // Default values of the first build are not reported either.
      if (initialized && target.parent && !fields.includes(target) && !isEqualValue(previousValue, value)) {
        target.options.fieldChanges.next({ field: target, value, type: 'valueChanges' });
      }
    });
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
    try {
      this.build(target);
    } finally {
      if (!target.parent) {
        // The user may have changed the model since the first build.
        options._initialModel = initialModel;
      }
    }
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
    return [...this.pendingFields]
      .filter(([field]) => isAttached(field) && getRoot(field) === this.root)
      .map(([, pendingField]) => pendingField);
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
