import { ApplicationRef, ErrorHandler, Injector, isSignal, PendingTasks, signal } from '@angular/core';
import { FormlyFieldConfig, FormlyFieldConfigCache } from '../models';
import { createdControls, unregisterControl } from '../extensions/field-form/utils';
import { clone, defineHiddenProp, getFieldValue, hasKey, isEqualValue } from '../utils';
import type { FormlyConfig } from './formly.config';
import { addPlaceholder, disable, disableControl, hasDisabledParent, RowConnections } from './pending-controls';
import { getFullKeyPath, getRoot, isAttached, LoadFn, PendingField } from './pending-field';
import { PendingFormState } from './pending-form-state';
import { PendingVisibility } from './pending-visibility';

const fieldLoaders = new WeakMap<FormlyFieldConfig, FieldLoader>();

/** Shares the control of an array row with a field outside of the array, once the row is built. */
export function shareControlWhenBuilt(
  field: FormlyFieldConfigCache,
  row: FormlyFieldConfigCache,
  getTarget: () => FormlyFieldConfigCache,
) {
  fieldLoaders.get(getRoot(field))?.waitForRow(field, row, getTarget);
}

/** Whether a visible field that waits for its component uses the same value, although it has no control yet. */
export function isUsedByPendingField(field: FormlyFieldConfigCache): boolean {
  return !!fieldLoaders.get(getRoot(field))?.hasPendingOwner(field);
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
  /** The state of the form of the form component. */
  readonly formState = new PendingFormState();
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

  /** The fields that are built again after a load. */
  private rebuildTarget?: FormlyFieldConfigCache;

  private readonly visibility: PendingVisibility;
  private readonly rows: RowConnections;

  constructor(
    private readonly config: FormlyConfig,
    private readonly injector: Injector | null,
    private readonly build: (field: FormlyFieldConfig) => void,
  ) {
    this.visibility = new PendingVisibility(config, injector, () => this.updateFormLater());
    this.rows = new RowConnections(build);
  }

  /** Whether the form component waits before it builds the current fields. */
  get waitingToBuild() {
    return this._waitingToBuild;
  }

  /** Has to run before a build, because a new field enables the form again. */
  markDisabledFields() {
    if (this.root) {
      this.formState.markDisabledFields(
        this.root,
        this.getFormFields().map((field) => this.pendingFields.get(field)),
      );
    }
  }

  waitForRow(field: FormlyFieldConfigCache, row: FormlyFieldConfigCache, getTarget: () => FormlyFieldConfigCache) {
    this.rows.add(field, row, getTarget);
  }

  /** Connects the fields that waited for an array row which is built or removed now. */
  connectFields() {
    this.rows.connect();
  }

  register(root: FormlyFieldConfig) {
    fieldLoaders.set(root, this);
  }

  /** Prepares for new fields, whose components can be loaded again if they failed before. */
  reset() {
    this.initialized = false;
    this.pendingFields.clear();
    this.rows.clear();
    this.visibility.stop();
    this.failed.clear();
  }

  destroy() {
    this.destroyed = true;
    this.loadId++;
    this.formState.stopFollowing();
    this.pendingFields.clear();
    this.rows.clear();
    this.visibility.stop();
    this.formState.setPending(undefined);
  }

  /** Loads the components of new fields, then calls `onLoaded`. Returns false if the form can be built right away. */
  loadForm(root: FormlyFieldConfig, onLoaded: () => void): boolean {
    this.root = root;
    const loadId = ++this.loadId;
    const loadFns = this.initialized
      ? []
      : this.config.getPendingLoaders(root, true).filter((loadFn) => !this.failed.has(loadFn));
    this._waitingToBuild = loadFns.length > 0;
    this.formState.stopFollowing();
    if (!this._waitingToBuild) {
      return false;
    }

    this._initializing.set(true);
    this.formState.setPending(root.form);
    this.formState.followControls(root);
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
    this.markDisabledFields();
    this.resetHiddenFields();
    const fields = this.getFormFields().map((field) => this.pendingFields.get(field));
    if (!this.initialized) {
      // The first build can reveal more types: display the form once these are loaded too.
      this.initialized = !fields.some(({ loadFns }) => loadFns.some((loadFn) => this.loading.has(loadFn)));
      this._initializing.set(!this.initialized);
    }
    this.watchHideExpressions();
    const visibleFields = this.getFormFields().filter((field) => !this.visibility.isHidden(field));
    this.formState.setPending(
      visibleFields.length ? this.root.form : undefined,
      visibleFields.every((field) => this.formState.isDisabled(this.pendingFields.get(field))),
    );
  }

  /** Whether `updateForm()` has to run because a pending field was hidden or displayed. */
  get visibilityChanged() {
    if (this._waitingToBuild || !this.root) {
      return false;
    }

    return (
      this.formState.isPending !== this.hasVisiblePendingField() ||
      this.formState.ancestorsChanged ||
      this.getFormFields().some((field) => this.pendingFields.get(field).hidden !== this.visibility.isHidden(field))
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
    const disabledFields = [...this.pendingFields]
      .filter(([, pendingField]) => this.formState.isDisabled(pendingField))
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
    return field === this.rebuildTarget && this.visibility.isHidden(field);
  }

  /** Clears the model of the fields that were hidden since the last check, like a field that is built. */
  private resetHiddenFields() {
    this.getFormFields().forEach((field) => {
      const pendingField = this.pendingFields.get(field);
      const hidden = this.visibility.isHidden(field);
      if (hidden && pendingField.hidden === false && !field._expressions) {
        this.visibility.resetModel(field);
      }
      pendingField.hidden = hidden;
    });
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
    return this.getFormFields().some((field) => !this.visibility.isHidden(field));
  }

  hasPendingOwner(field: FormlyFieldConfigCache) {
    const path = getFullKeyPath(field).join('.');

    return this.getFormFields().some(
      (f) => f !== field && f._placeholder && !this.visibility.isHidden(f) && getFullKeyPath(f).join('.') === path,
    );
  }

  private watchHideExpressions() {
    const fields = this.getFormFields().filter(
      // The others are rendered or built soon, which subscribes to the expression. A signal can have two subscribers.
      (field) =>
        isSignal(field.expressions?.hide) ||
        this.pendingFields.get(field).loadFns.some((loadFn) => this.failed.has(loadFn)),
    );
    this.visibility.watch(fields);
  }

  /** For changes during a change detection, in which the form can already be checked. */
  updateFormLater() {
    void Promise.resolve().then(() => !this.destroyed && this.onLoad?.());
  }
}
