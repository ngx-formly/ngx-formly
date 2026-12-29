import { Component } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { FormlyFieldInput } from '@ngx-formly/core/testing';
import { FieldType, FieldWrapper, FormlyFieldConfig } from '../core';
import { FormlyConfig } from './formly.config';

@Component({
  selector: 'formly-test-cmp',
  template: '',
  standalone: false,
})
class FieldTypeComponent extends FieldType {}

@Component({
  selector: 'formly-test-cmp',
  template: '',
  standalone: false,
})
class FieldWrapperComponent extends FieldWrapper {}

describe('FormlyConfig service', () => {
  let config: FormlyConfig;
  beforeEach(() => {
    config = new FormlyConfig();
    config.addConfig({
      wrappers: [{ name: 'layout', component: FieldWrapperComponent }],
      types: [{ name: 'input' }],
      validators: [{ name: 'required', validation: Validators.required }],
      validationMessages: [{ name: 'required', message: 'This field is required.' }],
    });
  });

  describe('extra option: showError', () => {
    it('should return false when fied is untouched', () => {
      const field = {},
        formControl = new FormControl(null, Validators.required),
        options = { parentForm: { submitted: false } };

      expect(config.extras.showError({ options, formControl, field } as unknown as FieldType)).toBe(false);
    });

    it('should showError when form is submitted and form is invalid', () => {
      const field = {},
        formControl = new FormControl(null, Validators.required),
        options = { parentForm: { submitted: true } };

      expect(config.extras.showError({ options, formControl, field } as unknown as FieldType)).toBe(true);
    });

    it('should showError when field is touched and form is invalid', () => {
      const field = {},
        formControl = new FormControl(null, Validators.required),
        options = { parentForm: { submitted: false } };

      formControl.markAsTouched();

      expect(config.extras.showError({ options, formControl, field } as unknown as FieldType)).toBe(true);
    });

    it('should show error when option `show` is true', () => {
      const field = { validation: { show: true } },
        formControl = new FormControl(null, Validators.required),
        options = { parentForm: { submitted: false } };

      expect(config.extras.showError({ options, formControl, field } as unknown as FieldType)).toBe(true);
    });

    it('should use `options.showValidation` to decide when to show errors', () => {
      const formControl = new FormControl(null, Validators.required);
      const showError = (showValidation: () => boolean) =>
        config.extras.showError({ options: { showValidation }, formControl, field: {} } as unknown as FieldType);

      expect(showError(() => true)).toBe(true);

      formControl.markAsTouched();
      expect(showError(() => false)).toBe(false);
    });

    it('should not force errors with `validation.show` when `options.showValidation` is custom', () => {
      const formControl = new FormControl(null, Validators.required);
      const field = { validation: { show: true } };
      const options = { showValidation: () => false };

      expect(config.extras.showError({ options, formControl, field } as unknown as FieldType)).toBe(false);
    });
  });

  describe('extra option: showValidation', () => {
    it('should show the validation state of a valid field once touched', () => {
      const formControl = new FormControl('valid');
      const field = { options: { parentForm: { submitted: false } }, formControl, field: {} } as unknown as FieldType;

      expect(config.extras.showValidation(field)).toBe(false);

      formControl.markAsTouched();
      expect(config.extras.showValidation(field)).toBe(true);
    });
  });

  describe('wrappers', () => {
    it('should add wrapper', () => {
      config.setWrapper({ name: 'custom_wrapper', component: FieldWrapperComponent });

      expect(config.getWrapper('layout').name).toEqual('layout');
      expect(config.getWrapper('custom_wrapper').name).toEqual('custom_wrapper');
    });

    it('should throw when wrapper not found', () => {
      const config = new FormlyConfig();
      expect(() => config.getWrapper('custom_wrapper')).toThrow(
        '[Formly Error] The wrapper "custom_wrapper" could not be found. Please make sure that is registered through the FormlyModule declaration.',
      );
    });
  });

  describe('types', () => {
    it('should add type', () => {
      config.setType({ name: 'custom_input' });

      expect(config.getType('input').name).toEqual('input');
      expect(config.getType('custom_input').name).toEqual('custom_input');
    });

    it('should add type as an array', () => {
      config.setType([{ name: 'custom_input1' }, { name: 'custom_input2' }]);

      expect(config.getType('custom_input1').name).toEqual('custom_input1');
      expect(config.getType('custom_input2').name).toEqual('custom_input2');
    });

    it('should handle passing component as type', () => {
      expect(config.getType(FormlyFieldInput).name).toEqual('FormlyFieldInput');
    });

    it('should throw when type not found', () => {
      const config = new FormlyConfig();
      expect(() => config.getType('custom_input', true)).toThrow(
        '[Formly Error] The type "custom_input" could not be found. Please make sure that is registered through the FormlyModule declaration.',
      );
    });

    it('should merge existing options when replacing a field type', () => {
      const config = new FormlyConfig();
      config.setType([
        { name: 'input1', component: FieldTypeComponent },
        { name: 'input1', wrappers: ['label'] },
      ]);

      expect(config.getType('input1')).toEqual({
        name: 'input1',
        component: FieldTypeComponent,
        wrappers: ['label'],
      });
    });

    it('should extends component + wrappers when not defined', () => {
      const config = new FormlyConfig();
      config.setType([
        { name: 'custom_input1', component: FieldTypeComponent, wrappers: ['label'] },
        { name: 'custom_input2', extends: 'custom_input1' },
      ]);

      expect(config.getType('custom_input2')).toEqual({
        name: 'custom_input2',
        component: FieldTypeComponent,
        wrappers: ['label'],
        extends: 'custom_input1',
      });
    });

    it('should allow override wrappers', () => {
      const config = new FormlyConfig();
      config.setType([
        { name: 'input', component: FieldTypeComponent, wrappers: ['label'] },
        { name: 'input', wrappers: [] },
      ]);

      expect(config.getType('input')).toEqual({
        name: 'input',
        component: FieldTypeComponent,
        wrappers: [],
      });
    });
  });

  describe('validators', () => {
    it('should add validator', () => {
      config.setValidator({ name: 'null', validation: Validators.nullValidator });

      expect(config.getValidator('null').name).toEqual('null');
      expect(config.getValidator('required').name).toEqual('required');
    });

    it('should throw when validator not found', () => {
      const config = new FormlyConfig();
      expect(() => config.getValidator('custom_validator')).toThrow(
        '[Formly Error] The validator "custom_validator" could not be found. Please make sure that is registered through the FormlyModule declaration.',
      );
    });
  });

  describe('loadComponent', () => {
    const loadComponent = async () => FieldTypeComponent;

    it('throws when a type or wrapper also has a component', () => {
      expect(() => config.setType({ name: 'lazy', component: FieldTypeComponent, loadComponent })).toThrow(
        '[Formly Error] The type "lazy" cannot use both `component` and `loadComponent`.',
      );
      expect(() =>
        config.setWrapper({
          name: 'lazy',
          component: FieldWrapperComponent,
          loadComponent: async () => FieldWrapperComponent,
        }),
      ).toThrow('[Formly Error] The wrapper "lazy" cannot use both `component` and `loadComponent`.');
    });

    it('uses the last registration of a type', () => {
      config.setType({ name: 'lazy', component: FieldTypeComponent });
      config.setType({ name: 'lazy', loadComponent });
      expect(config.getType('lazy').component).toBeUndefined();
      expect(config.getPendingLoaders({ type: 'lazy' })).toEqual([loadComponent]);

      config.setType({ name: 'lazy', component: FieldTypeComponent });
      expect(config.getType('lazy').loadComponent).toBeUndefined();
      expect(config.getPendingLoaders({ type: 'lazy' })).toEqual([]);
    });

    it('finds nested types once, including recursive ones', () => {
      const fieldArray: FormlyFieldConfig = { type: 'tree', fieldGroup: [{ type: 'lazy' }] };
      fieldArray.fieldArray = fieldArray;
      config.setType([
        { name: 'lazy', loadComponent },
        { name: 'tree', component: FieldTypeComponent, defaultOptions: { fieldGroup: [{ type: 'tree' }] } },
      ]);

      expect(config.getPendingLoaders({ fieldGroup: [null, { fieldArray }] }, true)).toEqual([loadComponent]);
      expect(config.getPendingLoaders({ fieldGroup: [{ type: 'lazy' }] })).toEqual([]);
    });
  });

  describe('message validation', () => {
    it('get validator error message', () => {
      expect(config.getValidatorMessage('required')).toEqual('This field is required.');
      expect(config.getValidatorMessage('maxLength')).toEqual(undefined);
    });

    it('add validator error message', () => {
      config.addValidatorMessage('maxLength', 'Maximum Length Exceeded.');
      expect(config.getValidatorMessage('maxLength')).toEqual('Maximum Length Exceeded.');
    });
  });
});
