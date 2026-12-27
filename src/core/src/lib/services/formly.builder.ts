import {
  ApplicationRef,
  DestroyRef,
  ErrorHandler,
  EventEmitter,
  Inject,
  Injectable,
  Injector,
  OnDestroy,
  Optional,
  PendingTasks,
  ViewContainerRef,
} from '@angular/core';
import { FormControl, UntypedFormGroup, UntypedFormArray, FormGroupDirective } from '@angular/forms';
import { FormlyConfig } from './formly.config';
import { getRoot, rootBuilders } from './root-builders';
import { FormlyFieldConfig, FormlyFormOptions, FormlyFieldConfigCache, ConfigOption } from '../models';
import {
  clone,
  defineHiddenProp,
  observe,
  disableTreeValidityCall,
  getFieldValue,
  getKeyPath,
  hasKey,
  isEqualValue,
  isHiddenField,
  isSignalRequired,
} from '../utils';
import { FORMLY_CONFIG } from '../core.config';
import { FORMLY_SIGNAL_FORMS } from '../signal-forms';

type Loader = ReturnType<FormlyConfig['getPendingLoaders']>[number];

const buildOwners = new WeakMap<FormlyFormOptions['build'], { field: FormlyFieldConfig }>();

function isAttached(field: FormlyFieldConfigCache): boolean {
  return !field.parent || (!!field.parent.fieldGroup?.includes(field) && isAttached(field.parent));
}

const loadingValidator = () => ({ formlyLoading: true });

/** Parent types can read the control and the props of their children, also while these wait for a component. */
function setPlaceholder(field: FormlyFieldConfigCache) {
  if (!field) {
    return;
  }

  field.props ??= {};
  if (!hasKey(field) && field.fieldGroup) {
    field.fieldGroup.forEach(setPlaceholder);
  } else if (!field.formControl) {
    const value = hasKey(field) && field.parent ? getFieldValue(field) : field.defaultValue;
    defineHiddenProp(field, 'formControl', new FormControl(value, loadingValidator));
    defineHiddenProp(field, '_placeholder', true);
  }
}

@Injectable({ providedIn: 'root' })
export class FormlyFormBuilder implements OnDestroy {
  /** @ignore @internal Called when a load has settled. */
  onLoad?: () => void;
  /** @ignore @internal False until the components that the current fields need are loaded. */
  initialized = true;
  /** @ignore @internal The root field of the form component. Other fields do not affect its form. */
  root?: FormlyFieldConfig;
  /** Fields that wait for a component, including those whose component failed to load. */
  private readonly pendingFields = new Map<FormlyFieldConfigCache, { loaders: Loader[]; attached: boolean }>();
  private readonly loading = new Set<Loader>();
  private readonly failed = new Set<Loader>();
  private destroyed = false;
  private readonly initializedForms = new WeakSet<UntypedFormGroup | UntypedFormArray>();

  constructor(
    private config: FormlyConfig,
    private injector: Injector,
    @Optional() private viewContainerRef: ViewContainerRef,
    @Optional() private parentForm: FormGroupDirective,
    @Optional() @Inject(FORMLY_CONFIG) configs: ConfigOption[] = [],
  ) {
    if (configs) {
      configs.forEach((c) => config.addConfig(c));
    }
  }

  buildForm(
    form: UntypedFormGroup | UntypedFormArray,
    fieldGroup: FormlyFieldConfig[] = [],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Keep the public builder compatible with arbitrary consumer model shapes.
    model: any,
    options: FormlyFormOptions,
  ) {
    this.build({ fieldGroup, model, form, options });
  }

  build(field: FormlyFieldConfig) {
    if (!this.config.extensions.core) {
      throw new Error('NgxFormly: missing `forRoot()` call. use `forRoot()` when registering the `FormlyModule`.');
    }

    if (!field.parent) {
      this._setOptions(field);
    }

    const firstBuild = !field.parent && !this.initializedForms.has(field.form);
    let lastEmittedStatus: string | undefined;
    const subscription = firstBuild
      ? field.form.statusChanges.subscribe((status) => (lastEmittedStatus = status))
      : undefined;
    if (firstBuild) {
      this.initializedForms.add(field.form);
    }

    const options = (field as FormlyFieldConfigCache).options;
    const controlsForCheck = options._formControlsForCheck;
    options._formControlsForCheck = controlsForCheck || new Set();

    try {
      disableTreeValidityCall(field.form, () => {
        this._build(field);
        // TODO: add test for https://github.com/ngx-formly/ngx-formly/issues/3910
        if (!field.parent || (field as FormlyFieldConfigCache).fieldArray) {
          // detect changes early to avoid reset value by hidden fields
          if (field.parent && isHiddenField(field)) {
            // when hide is used in expression set defaul value will not be set until detect hide changes
            // which causes default value not set on new item is added
            options._hiddenFieldsForCheck?.push({ field, default: false });
          }

          options.checkExpressions?.(field, true);
          options._detectChanges?.(field);
        }
        this.checkComponents(field);
      });

      if (!controlsForCheck) {
        const controls = options._formControlsForCheck;
        delete options._formControlsForCheck;
        // Resume independent editors only after rebuilding and resolving their visibility.
        controls.forEach((f) => (f._controlActive = !f._hide && f.form.get(getKeyPath(f)) === f.formControl));
      }
    } catch (error) {
      if (firstBuild) {
        this.initializedForms.delete(field.form);
      }
      throw error;
    } finally {
      if (controlsForCheck) {
        options._formControlsForCheck = controlsForCheck;
      } else {
        delete options._formControlsForCheck;
      }
      subscription?.unsubscribe();
    }

    if (firstBuild && lastEmittedStatus !== field.form.status) {
      (field.form.statusChanges as EventEmitter<string>).emit(field.form.status);
    }

    if (!controlsForCheck) {
      options._afterBuild?.forEach((afterBuild) => afterBuild());
    }
  }

  ngOnDestroy() {
    this.destroyed = true;
    this.pendingFields.clear();
  }

  /** @ignore @internal Forgets the fields that were waiting, so that failed components can be loaded again. */
  resetPending() {
    this.initialized = false;
    this.pendingFields.clear();
    this.failed.clear();
  }

  /** @ignore @internal */
  get hasPendingFields() {
    this.pendingFields.forEach(({ attached }, field) => {
      if (attached && !isAttached(field)) {
        this.pendingFields.delete(field);
      }
    });

    return this.formFields.length > 0;
  }

  /** @ignore @internal */
  get isLoading() {
    return this.formFields.some((field) =>
      this.pendingFields.get(field).loaders.some((loader) => this.loading.has(loader)),
    );
  }

  /** The waiting fields of the form, without those that a component builds on its own. */
  private get formFields() {
    return [...this.pendingFields.keys()].filter((field) => isAttached(field) && getRoot(field) === this.root);
  }

  /** @ignore @internal */
  loadRenderedField(field: FormlyFieldConfigCache): boolean {
    const waiting = this.waitFor(field, this.config.getPendingLoaders(field));
    if (waiting) {
      // The field is being rendered, so update the form afterwards.
      void Promise.resolve().then(() => !this.destroyed && this.onLoad?.());
    }

    return waiting;
  }

  /** @ignore @internal Loads the components that are known before the first build. Returns null if there are none. */
  loadFields(field: FormlyFieldConfig): Promise<void> | null {
    const loaders = this.config.getPendingLoaders(field, true).filter((loader) => !this.failed.has(loader));

    return loaders.length ? this.load(loaders) : null;
  }

  private async load(loaders: Loader[]) {
    const { injector } = this.injector.get(ApplicationRef);
    await Promise.all(
      loaders.map(async (loader) => {
        try {
          await this.config.loadComponent(loader, injector);
        } catch (error) {
          this.failed.add(loader);
          console.error('[Formly Error] A field type or wrapper could not be loaded.', error);
        }
      }),
    );
  }

  /** Returns true when the field has to wait for a component that was not known before the build. */
  private waitFor(field: FormlyFieldConfigCache, loaders: Loader[]) {
    if (!loaders.length || !this.injector) {
      this.pendingFields.delete(field);
      if (field._pending) {
        field._pending = false;
      }
      return false;
    }

    defineHiddenProp(field, '_pending', true);
    this.pendingFields.set(field, { loaders, attached: isAttached(field) });
    loaders
      .filter((loader) => !this.loading.has(loader) && !this.failed.has(loader))
      .forEach((loader) => {
        this.loading.add(loader);
        void this.injector.get(PendingTasks).run(async () => {
          await this.load([loader]);
          this.loading.delete(loader);
          if (this.destroyed) {
            return;
          }

          this.buildLoadedFields();
          this.onLoad?.();
        });
      });

    return true;
  }

  private buildLoadedFields() {
    const { initialized } = this;
    const targets = new Map<FormlyFieldConfigCache, FormlyFieldConfigCache[]>();
    this.pendingFields.forEach(({ loaders, attached }, field) => {
      if ((attached && !isAttached(field)) || !loaders.every((loader) => this.config.isLoaded(loader))) {
        return;
      }

      // Build from the closest array or root, which also applies the expressions and validators of the parents.
      let target = field;
      while (target.parent && attached && (target === field || !target.fieldArray)) {
        target = target.parent;
      }
      targets.set(target, [...(targets.get(target) ?? []), field]);
    });

    targets.forEach((fields, target) => {
      // A previous build can already have included or removed these fields.
      const entries = fields
        .map((field) => [field, this.pendingFields.get(field)] as const)
        .filter(([field, entry]) => entry && (!entry.attached || isAttached(field)));
      if (!entries.length) {
        return;
      }

      const options = target.options;
      const initialModel = options._initialModel;
      const previousValue = clone(getFieldValue(target));
      try {
        this.build(target);
      } catch (error) {
        // Keep the fields waiting, so that an incomplete form is not valid and the other fields are still built.
        entries.forEach(([field, entry]) => {
          defineHiddenProp(field, '_pending', true);
          this.pendingFields.set(field, entry);
        });
        this.injector.get(ErrorHandler).handleError(error);
        return;
      } finally {
        if (!target.parent) {
          // The user may have changed the model since the first build.
          options._initialModel = initialModel;
        }
      }

      const value = getFieldValue(target);
      // Default values of the first build are not reported either.
      if (target.parent && !fields.includes(target) && initialized && !isEqualValue(previousValue, value)) {
        options.fieldChanges.next({ field: target, value, type: 'valueChanges' });
      }
    });
  }

  /** The loaders of the type, without which the field cannot be built. */
  private getTypeLoaders(field: FormlyFieldConfigCache) {
    const { type, fieldGroup, options } = field;

    // Without a view the component is never created, so only the rendering has to wait.
    return options?._viewContainerRef ? this.config.getPendingLoaders({ type, fieldGroup, wrappers: [] }) : [];
  }

  /** Finds the types and wrappers that were set during the build, for example by an expression. */
  private checkComponents(field: FormlyFieldConfigCache) {
    if (!field) {
      return;
    }

    this.waitFor(field, this.config.getPendingLoaders(field));
    // The children of a field without its type are not built.
    if (!this.getTypeLoaders(field).length) {
      field.fieldGroup?.forEach((f) => this.checkComponents(f));
    }
  }

  private _build(field: FormlyFieldConfigCache) {
    if (!field) {
      return;
    }

    if (field._placeholder) {
      delete field._placeholder;
      delete (field as { formControl?: unknown }).formControl;
    }

    const extensions = Object.values(this.config.extensions);
    extensions.forEach((extension) => extension.prePopulate?.(field));
    if (this.waitFor(field, this.getTypeLoaders(field))) {
      setPlaceholder(field);
      return;
    }
    extensions.forEach((extension) => extension.onPopulate?.(field));
    field.fieldGroup?.forEach((f) => this._build(f));
    extensions.forEach((extension) => extension.postPopulate?.(field));
  }

  private _setOptions(field: FormlyFieldConfigCache) {
    field.form = field.form || new UntypedFormGroup({});
    field.model = field.model || {};
    field.options = field.options || {};
    const options = field.options;

    if (!options._viewContainerRef) {
      defineHiddenProp(options, '_viewContainerRef', this.viewContainerRef);
    }

    if (!options._injector) {
      const createSignalControl = options.signalForms === false ? null : this.injector?.get(FORMLY_SIGNAL_FORMS, null);
      if (options.signalForms && !createSignalControl) {
        throw new Error(
          '[Formly Error] `options.signalForms` requires `provideFormlySignals()` from `@ngx-formly/core/signals`.',
        );
      }
      defineHiddenProp(options, '_injector', this.injector);
      defineHiddenProp(options, '_createSignalControl', createSignalControl);
      if (this.viewContainerRef && createSignalControl) {
        const customBuild = options.build;
        const customParent = options.parentForm;
        this.injector.get(DestroyRef).onDestroy(() => {
          delete options._injector;
          delete options._viewContainerRef;
          if (!customBuild) {
            delete options.build;
          }
          if (!customParent) {
            delete options.parentForm;
          }
        });
      }
    }

    rootBuilders.set(field, this);
    if (!options.build) {
      const owner = { field };
      options.build = (f: FormlyFieldConfig = owner.field) => {
        // Shared options keep a default form, but explicit rebuilds use the target form's configuration.
        let root = f;
        while (root.parent) {
          root = root.parent;
        }
        const builder = rootBuilders.get(root) ?? rootBuilders.get(owner.field);
        builder.build(f);

        return f;
      };
      buildOwners.set(options.build, owner);
    } else {
      // buildForm wraps the same form in a new root.
      const owner = buildOwners.get(options.build);
      if (owner && owner.field.form === field.form) {
        owner.field = field;
      }
    }

    if (!options.parentForm && this.parentForm) {
      defineHiddenProp(options, 'parentForm', this.parentForm);

      if (!isSignalRequired()) {
        observe(options, ['parentForm', 'submitted'], ({ firstChange }) => {
          if (!firstChange) {
            options.detectChanges(field);
          }
        });
      }
    }
  }
}
