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
import { UntypedFormGroup, UntypedFormArray, FormGroupDirective } from '@angular/forms';
import { FormlyConfig } from './formly.config';
import { FormlyFieldConfig, FormlyFormOptions, FormlyFieldConfigCache, ConfigOption } from '../models';
import {
  defineHiddenProp,
  observe,
  disableTreeValidityCall,
  getFieldValue,
  getKeyPath,
  isHiddenField,
  isSignalRequired,
} from '../utils';
import { FORMLY_CONFIG } from '../core.config';
import { FORMLY_SIGNAL_FORMS } from '../signal-forms';

type Loader = ReturnType<FormlyConfig['getPendingLoaders']>[number];

const buildOwners = new WeakMap<FormlyFormOptions['build'], { field: FormlyFieldConfig }>();
const rootBuilders = new WeakMap<FormlyFieldConfig, FormlyFormBuilder>();

function isAttached(field: FormlyFieldConfigCache): boolean {
  return !field.parent || (!!field.parent.fieldGroup?.includes(field) && isAttached(field.parent));
}

@Injectable({ providedIn: 'root' })
export class FormlyFormBuilder implements OnDestroy {
  /** @ignore @internal Called when a load has settled. */
  onLoad?: () => void;
  /** @ignore @internal False until the components that the current fields need are loaded. */
  initialized = true;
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

    return this.pendingFields.size > 0;
  }

  /** @ignore @internal */
  get isLoading() {
    return (
      this.hasPendingFields &&
      [...this.pendingFields.values()].some(({ loaders }) => loaders.some((loader) => this.loading.has(loader)))
    );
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

          try {
            this.buildLoadedFields();
            this.onLoad?.();
          } catch (error) {
            this.injector.get(ErrorHandler).handleError(error);
          }
        });
      });

    return true;
  }

  private buildLoadedFields() {
    const { initialized } = this;
    [...this.pendingFields].forEach(([field, { loaders, attached }]) => {
      // A previous iteration can already have built the field.
      if (
        !this.pendingFields.has(field) ||
        (attached && !isAttached(field)) ||
        !loaders.every((loader) => this.config.isLoaded(loader))
      ) {
        return;
      }

      // Build from the closest array or root, which also applies the expressions and validators of the parents.
      let target = field;
      while (target.parent && attached && (target === field || !target.fieldArray)) {
        target = target.parent;
      }

      const options = target.options;
      const initialModel = options._initialModel;
      this.build(target);
      if (!target.parent) {
        // The user may have changed the model since the first build.
        options._initialModel = initialModel;
      } else if (target !== field && initialized) {
        // Default values of the first build are not reported either.
        options.fieldChanges.next({ field: target, value: getFieldValue(target), type: 'valueChanges' });
      }
    });
  }

  private _build(field: FormlyFieldConfigCache) {
    if (!field) {
      return;
    }

    const extensions = Object.values(this.config.extensions);
    extensions.forEach((extension) => extension.prePopulate?.(field));
    // Without a view the component is never created, so only the rendering has to wait.
    const canSkip = !!field.options?._viewContainerRef;
    const { type, fieldGroup } = field;
    if (canSkip && this.waitFor(field, this.config.getPendingLoaders({ type, fieldGroup, wrappers: [] }))) {
      return;
    }
    extensions.forEach((extension) => extension.onPopulate?.(field));
    field.fieldGroup?.forEach((f) => this._build(f));
    extensions.forEach((extension) => extension.postPopulate?.(field));
    this.waitFor(field, this.config.getPendingLoaders(field));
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
