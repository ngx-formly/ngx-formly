import { ComponentRef, Injectable, Injector, Type, reflectComponentType, runInInjectionContext } from '@angular/core';
import { FieldType } from './../templates/field.type';
import { reverseDeepMerge } from './../utils';
import {
  FormlyFieldConfig,
  FormlyFieldConfigCache,
  ConfigOption,
  TypeOption,
  ValidatorOption,
  WrapperOption,
  FormlyExtension,
  ValidationMessageOption,
  ExtensionOption,
  FormlyFieldConfigPresetProvider,
  FormlyComponentLoader,
} from '../models';
import { FieldWrapper } from '../templates/field.wrapper';

type ComponentLoader = FormlyComponentLoader<unknown>;

function defaultShowValidation(field: FieldType) {
  return field.formControl?.touched || field.options.parentForm?.submitted || !!field.field.validation?.show;
}

function assertSingleComponent(kind: string, { name, component, loadComponent }: TypeOption | WrapperOption) {
  if (component && loadComponent) {
    throw new Error(`[Formly Error] The ${kind} "${name}" cannot use both \`component\` and \`loadComponent\`.`);
  }
}

/**
 * Maintains list of formly config options. This can be used to register new field type.
 */
@Injectable({ providedIn: 'root' })
export class FormlyConfig {
  types: { [name: string]: TypeOption } = {};
  validators: { [name: string]: ValidatorOption } = {};
  wrappers: { [name: string]: WrapperOption } = {};
  messages: { [name: string]: ValidationMessageOption['message'] } = {};

  extras: NonNullable<ConfigOption['extras']> = {
    webMcp: false,
    checkExpressionOn: 'modelChange',
    lazyRender: true,
    resetFieldOnHide: true,
    renderFormlyFieldElement: true,
    showError(field: FieldType) {
      return field.formControl?.invalid && (field.options?.showValidation ?? defaultShowValidation)(field);
    },
    showValidation: defaultShowValidation,
  };
  extensions: { [name: string]: FormlyExtension } = {};
  presets: { [name: string]: FormlyFieldConfig | FormlyFieldConfigPresetProvider } = {};
  private extensionsByPriority: Record<number, { [name: string]: FormlyExtension }> = {};
  private componentRefs: Record<string, ComponentRef<FieldType>> = {};
  // Every form registers the configuration again, so the results are kept by loader.
  private loadedComponents = new WeakMap<ComponentLoader, Type<unknown>>();
  private componentLoads = new Map<ComponentLoader, Promise<void>>();

  addConfig(config: ConfigOption | ConfigOption[]) {
    if (Array.isArray(config)) {
      config.forEach((c) => this.addConfig(c));
      return;
    }

    if (config.types) {
      config.types.forEach((type) => this.setType(type));
    }
    if (config.validators) {
      config.validators.forEach((validator) => this.setValidator(validator));
    }
    if (config.wrappers) {
      config.wrappers.forEach((wrapper) => this.setWrapper(wrapper));
    }
    if (config.validationMessages) {
      config.validationMessages.forEach((validation) => this.addValidatorMessage(validation.name, validation.message));
    }
    if (config.extensions) {
      this.setSortedExtensions(config.extensions);
    }
    if (config.extras) {
      this.extras = { ...this.extras, ...config.extras };
    }
    if (config.presets) {
      this.presets = {
        ...this.presets,
        ...config.presets.reduce((acc, curr) => ({ ...acc, [curr.name]: curr.config }), {}),
      };
    }
  }

  /**
   * Allows you to specify a custom type which you can use in your field configuration.
   * You can pass an object of options, or an array of objects of options.
   */
  setType(options: TypeOption | TypeOption[]) {
    if (Array.isArray(options)) {
      options.forEach((option) => this.setType(option));
    } else {
      assertSingleComponent('type', options);
      if (!this.types[options.name]) {
        this.types[options.name] = <TypeOption>{ name: options.name };
      }

      (['component', 'extends', 'defaultOptions', 'wrappers'] as (keyof TypeOption)[]).forEach(
        <K extends keyof TypeOption>(prop: K) => {
          if (options.hasOwnProperty(prop)) {
            this.types[options.name][prop] = options[prop];
          }
        },
      );

      // The last registration of a type wins, whichever way it provides the component.
      if (options.loadComponent) {
        this.types[options.name].loadComponent = options.loadComponent;
        this.types[options.name].component = this.loadedComponents.get(options.loadComponent) as Type<FieldType>;
      } else if (options.component) {
        delete this.types[options.name].loadComponent;
      }
    }
  }

  getType(name: FormlyFieldConfig['type'], throwIfNotFound = false): TypeOption {
    if (name instanceof Type) {
      return { component: name, name: name.prototype.constructor.name };
    }

    if (!this.types[name]) {
      if (throwIfNotFound) {
        throw new Error(
          `[Formly Error] The type "${name}" could not be found. Please make sure that is registered through the FormlyModule declaration.`,
        );
      }

      return null;
    }

    this.mergeExtendedType(name);

    return this.types[name];
  }

  /** @ignore */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Keep the existing public return type for consumers of getMergedField.
  getMergedField(field: FormlyFieldConfig = {}): any {
    const type = this.getType(field.type);
    if (!type) {
      return;
    }

    if (type.defaultOptions) {
      reverseDeepMerge(field, type.defaultOptions);
    }

    const extendDefaults = type.extends && this.getType(type.extends).defaultOptions;
    if (extendDefaults) {
      reverseDeepMerge(field, extendDefaults);
    }

    const componentRef = this.resolveFieldTypeRef(field);
    if (componentRef?.instance?.defaultOptions) {
      reverseDeepMerge(field, componentRef.instance.defaultOptions);
    }

    if (!field.wrappers && type.wrappers) {
      field.wrappers = [...type.wrappers];
    }
  }

  /** @ignore @internal */
  resolveFieldTypeRef(field: FormlyFieldConfigCache = {}): ComponentRef<FieldType> {
    const type: TypeOption = this.getType(field.type);
    if (!type) {
      return null;
    }

    if (!type.component) {
      return null;
    }

    if (!this.componentRefs[type.name]) {
      const { _viewContainerRef, _injector } = field.options;
      if (!_viewContainerRef || !_injector) {
        return null;
      }

      const componentRef = _viewContainerRef.createComponent<FieldType>(type.component, { injector: _injector });
      this.componentRefs[type.name] = componentRef;
      try {
        componentRef.destroy();
      } catch (e) {
        console.error(`An error occurred while destroying the Formly component type "${field.type}"`, e);
      }
    }

    return this.componentRefs[type.name];
  }
  /** @ignore @internal */
  clearRefs() {
    this.componentRefs = {};
  }

  /** @ignore @internal Returns the loaders of the components that are required by the field and not loaded yet. */
  getPendingLoaders(field: FormlyFieldConfig, includeChildren = false): ComponentLoader[] {
    const loaders = new Set<ComponentLoader>();
    const visited = new Set<unknown>();
    const visitChildren = ({ fieldGroup, fieldArray }: FormlyFieldConfig) => {
      if (includeChildren) {
        fieldGroup?.forEach(visit);
        if (typeof fieldArray !== 'function') {
          visit(fieldArray);
        }
      }
    };
    const visit = (f: FormlyFieldConfig) => {
      if (!f || visited.has(f)) {
        return;
      }
      visited.add(f);

      const type = f.type ?? (f.fieldGroup ? 'formly-group' : undefined);
      let wrappers = f.wrappers;
      let typeWrappers: string[];
      let resolved = false;
      let option = typeof type === 'string' ? this.types[type] : undefined;
      for (const parents = new Set<TypeOption>(); option && !parents.has(option); option = this.types[option.extends]) {
        parents.add(option);
        if (!resolved && !option.component && option.loadComponent) {
          loaders.add(option.loadComponent);
        }
        resolved ||= !!option.component || !!option.loadComponent;
        wrappers ??= option.defaultOptions?.wrappers;
        typeWrappers ??= option.wrappers;
        if (option.defaultOptions && !visited.has(option)) {
          visited.add(option);
          visitChildren(option.defaultOptions);
        }
      }

      (wrappers ?? typeWrappers)?.forEach((name) => {
        const wrapper = typeof name === 'string' ? this.wrappers[name] : undefined;
        if (wrapper?.loadComponent && !wrapper.component) {
          loaders.add(wrapper.loadComponent);
        }
      });
      visitChildren(f);
    };
    visit(field);

    return [...loaders];
  }

  /** @ignore @internal */
  isLoaded(loader: ComponentLoader) {
    return this.loadedComponents.has(loader);
  }

  /** @ignore @internal Loads a component once. A failed load is not kept, so that the next form can try again. */
  loadComponent(loader: ComponentLoader, injector: Injector): Promise<void> {
    if (!this.componentLoads.has(loader)) {
      const load = async () => {
        try {
          const result = await runInInjectionContext(injector, loader);
          const component = (result && 'default' in result ? result.default : result) as Type<unknown>;
          const isStandalone = component && reflectComponentType(component)?.isStandalone;
          if (!isStandalone) {
            throw new Error('[Formly Error] `loadComponent` must return a standalone component.');
          }

          this.loadedComponents.set(loader, component);
          [...Object.values(this.types), ...Object.values(this.wrappers)]
            .filter((option) => option.loadComponent === loader)
            .forEach((option) => (option.component = component as Type<FieldType> & Type<FieldWrapper>));
        } finally {
          this.componentLoads.delete(loader);
        }
      };
      // Start after the entry is stored, so that a loader which throws synchronously is removed as well.
      this.componentLoads.set(loader, Promise.resolve().then(load));
    }

    return this.componentLoads.get(loader);
  }

  setWrapper(options: WrapperOption) {
    assertSingleComponent('wrapper', options);
    this.wrappers[options.name] = options.loadComponent
      ? { ...options, component: this.loadedComponents.get(options.loadComponent) as Type<FieldWrapper> }
      : options;
    if (options.types) {
      options.types.forEach((type) => {
        this.setTypeWrapper(type, options.name);
      });
    }
  }

  getWrapper(name: string | Type<FieldWrapper>): WrapperOption {
    if (name instanceof Type) {
      return { component: name, name: name.prototype.constructor.name };
    }

    if (!this.wrappers[name]) {
      throw new Error(
        `[Formly Error] The wrapper "${name}" could not be found. Please make sure that is registered through the FormlyModule declaration.`,
      );
    }

    return this.wrappers[name];
  }

  /** @ignore */
  setTypeWrapper(type: string, name: string) {
    if (!this.types[type]) {
      this.types[type] = <TypeOption>{};
    }
    if (!this.types[type].wrappers) {
      this.types[type].wrappers = [];
    }
    if (this.types[type].wrappers.indexOf(name) === -1) {
      this.types[type].wrappers.push(name);
    }
  }

  setValidator(options: ValidatorOption) {
    this.validators[options.name] = options;
  }

  getValidator(name: string): ValidatorOption {
    if (!this.validators[name]) {
      throw new Error(
        `[Formly Error] The validator "${name}" could not be found. Please make sure that is registered through the FormlyModule declaration.`,
      );
    }

    return this.validators[name];
  }

  addValidatorMessage(name: string, message: ValidationMessageOption['message']) {
    this.messages[name] = message;
  }

  getValidatorMessage(name: string) {
    return this.messages[name];
  }

  private setSortedExtensions(extensionOptions: ExtensionOption[]) {
    // insert new extensions, grouped by priority
    extensionOptions.forEach((extensionOption) => {
      const priority = extensionOption.priority ?? 1;
      this.extensionsByPriority[priority] = {
        ...this.extensionsByPriority[priority],
        [extensionOption.name]: extensionOption.extension,
      };
    });
    // flatten extensions object with sorted keys
    this.extensions = Object.keys(this.extensionsByPriority)
      .map(Number)
      .sort((a, b) => a - b)
      .reduce(
        (acc, prio) => ({
          ...acc,
          ...this.extensionsByPriority[prio],
        }),
        {},
      );
  }

  private mergeExtendedType(name: string) {
    if (!this.types[name].extends) {
      return;
    }

    const extendedType = this.getType(this.types[name].extends);
    if (!this.types[name].component && !this.types[name].loadComponent) {
      this.types[name].component = extendedType.component;
    }

    if (!this.types[name].wrappers) {
      this.types[name].wrappers = extendedType.wrappers;
    }
  }
}
