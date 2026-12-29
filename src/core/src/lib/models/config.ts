/* eslint-disable @typescript-eslint/no-explicit-any -- Public model and callback types must accept consumer-defined values. */
import { Type } from '@angular/core';
import { ValidationErrors, AbstractControl } from '@angular/forms';
import { Observable } from 'rxjs';
import { FormlyFieldConfig } from './fieldconfig';
import { FieldType } from './../templates/field.type';
import { FieldWrapper } from '../templates/field.wrapper';

export interface FormlyExtension<F extends FormlyFieldConfig = FormlyFieldConfig> {
  priority?: number;

  prePopulate?(field: F): void;
  onPopulate?(field: F): void;
  postPopulate?(field: F): void;
}

/** Loads a component, or a module with the component as its default export, usually with a dynamic `import()`. */
export type FormlyComponentLoader<T> = () => Promise<Type<T> | { default: Type<T> }>;

export interface TypeOption {
  name: string;
  component?: Type<FieldType>;
  /**
   * Loads a standalone component the first time a form uses this type. Cannot be combined with `component`.
   * The form is built and displayed once the types and wrappers of its fields are loaded.
   */
  loadComponent?: FormlyComponentLoader<FieldType>;
  wrappers?: string[];
  extends?: string;
  defaultOptions?: FormlyFieldConfig;
}

export interface WrapperOption {
  name: string;
  component?: Type<FieldWrapper>;
  /**
   * Loads a standalone component the first time a form uses this wrapper. Cannot be combined with `component`.
   */
  loadComponent?: FormlyComponentLoader<FieldWrapper>;
  types?: string[];
}

export type FieldValidatorFn = (
  c: AbstractControl,
  field: FormlyFieldConfig,
  options?: { [id: string]: any },
) => ValidationErrors | null;

export interface ValidatorOption {
  name: string;
  validation: FieldValidatorFn;
  options?: { [id: string]: any };
}

export interface ExtensionOption {
  name: string;
  extension: FormlyExtension;
  priority?: number;
}

export interface ValidationMessageOption {
  name: string;
  message: string | ((error: any, field: FormlyFieldConfig) => string | Observable<string>);
}

export interface PresetOption {
  name: string;
  config: FormlyFieldConfig | FormlyFieldConfigPresetProvider;
}

export interface FormlyFieldConfigPresetProvider {
  getConfiguration: () => FormlyFieldConfig;
}

/** Options for the CSP-safe field expression parser. */
export interface FormlyFieldExpressionOptions {
  /** Synchronous functions callable by name in field expressions. Validate arguments and avoid side effects. */
  functions?: Record<string, (...args: any[]) => unknown>;
}

export interface ConfigOption {
  types?: TypeOption[];
  wrappers?: WrapperOption[];
  validators?: ValidatorOption[];
  extensions?: ExtensionOption[];
  validationMessages?: ValidationMessageOption[];
  extras?: {
    /**
     * Default field participation when `provideFormlyWebMcp()` is registered. Fields and groups can override it. Defaults to false.
     * @experimental
     */
    webMcp?: boolean;
    immutable?: boolean;
    showError?: (field: FieldType) => boolean;

    /**
     * Decides when validation feedback (errors, valid or pending state) is displayed for a field.
     * The default `showError` displays errors when the control is invalid and this function returns `true`.
     * Display only: validators always run and `form.valid` is unaffected.
     *
     * Defaults to `true` when the field is touched, the form is submitted, or `validation.show` is set.
     */
    showValidation?: (field: FieldType) => boolean;

    /**
     * Defines the option which formly rely on to check field expression properties.
     * - `modelChange`: perform a check when the value of the form control changes.
     * - `changeDetectionCheck`: triggers an immediate check when `ngDoCheck` is called.
     *
     * Defaults to `modelChange`.
     */
    checkExpressionOn?: 'modelChange' | 'changeDetectionCheck';

    /**
     * Whether to lazily render field components or not when marked as hidden.
     * - `true`: lazily render field components.
     * - `false`: render field components and use CSS to control their visibility.
     *
     * Defaults to `true`.
     */
    lazyRender?: boolean;

    /**
     * When `true`, reset the value of a hidden field.
     *
     * Defaults to `true`.
     */
    resetFieldOnHide?: boolean;

    /**
     * Whether to render fields inside <formly-field> component or not.
     *
     * Defaults to `true`.
     */
    renderFormlyFieldElement?: boolean;
  };
  presets?: PresetOption[];
}
