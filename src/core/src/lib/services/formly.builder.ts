import {
  DestroyRef,
  EventEmitter,
  Inject,
  Injectable,
  Injector,
  OnDestroy,
  Optional,
  ViewContainerRef,
} from '@angular/core';
import { UntypedFormGroup, UntypedFormArray, FormGroupDirective } from '@angular/forms';
import { FieldLoader } from './field-loader';
import { FormlyConfig } from './formly.config';
import { removePlaceholder } from './pending-controls';
import { FormlyFieldConfig, FormlyFormOptions, FormlyFieldConfigCache, ConfigOption } from '../models';
import {
  defineHiddenProp,
  observe,
  disableTreeValidityCall,
  getKeyPath,
  isHiddenField,
  isSignalRequired,
} from '../utils';
import { FORMLY_CONFIG } from '../core.config';
import type { FieldFormExtension } from '../extensions/field-form/field-form';
import { FORMLY_SIGNAL_FORMS } from '../signal-forms';

const buildOwners = new WeakMap<FormlyFormOptions['build'], { field: FormlyFieldConfig }>();
const rootBuilders = new WeakMap<FormlyFieldConfig, FormlyFormBuilder>();

@Injectable({ providedIn: 'root' })
export class FormlyFormBuilder implements OnDestroy {
  /** @ignore @internal */
  readonly loader: FieldLoader;
  private readonly initializedForms = new WeakSet<UntypedFormGroup | UntypedFormArray>();

  constructor(
    private config: FormlyConfig,
    private injector: Injector,
    @Optional() private viewContainerRef: ViewContainerRef,
    @Optional() private parentForm: FormGroupDirective,
    @Optional() @Inject(FORMLY_CONFIG) configs: ConfigOption[] = [],
  ) {
    this.loader = new FieldLoader(config, injector, (field) => this.build(field));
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

    this.loader.markDisabledFields();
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

    const fieldForm = this.config.extensions['field-form'] as FieldFormExtension | undefined;
    const buildRoot = fieldForm?.root;

    try {
      disableTreeValidityCall(field.form, () => {
        this._build(field);
        // TODO: add test for https://github.com/ngx-formly/ngx-formly/issues/3910
        if (!field.parent || (field as FormlyFieldConfigCache).fieldArray) {
          // detect changes early to avoid reset value by hidden fields
          if (field.parent && isHiddenField(field)) {
            // when hide is used in expression set defaul value will not be set until detect hide changes
            // which causes default value not set on new item is added
            options._hiddenFieldsForCheck?.push({ field, default: this.loader.isRebuildHidden(field) });
          }

          options.checkExpressions?.(field, true);
          options._detectChanges?.(field);
        }
        this.loader.waitForComponents(field);
      });

      if (!controlsForCheck) {
        const controls = options._formControlsForCheck;
        delete options._formControlsForCheck;
        // Resume independent editors only after rebuilding and resolving their visibility.
        controls.forEach((f) => (f._controlActive = !f._hide && f.form.get(getKeyPath(f)) === f.formControl));
      }
    } catch (error) {
      if (fieldForm) {
        // The extension is shared, so a field that failed must not stay the root of the next builds.
        fieldForm.root = buildRoot;
      }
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

    this.loader.connectFields();

    if (!controlsForCheck) {
      options._afterBuild?.forEach((afterBuild) => afterBuild());
    }
  }

  ngOnDestroy() {
    this.loader.destroy();
  }

  private _build(field: FormlyFieldConfigCache) {
    if (!field) {
      return;
    }

    removePlaceholder(field);
    const extensions = Object.values(this.config.extensions);
    extensions.forEach((extension) => extension.prePopulate?.(field));
    if (this.loader.waitToBuild(field)) {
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
    this.loader.register(field);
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
