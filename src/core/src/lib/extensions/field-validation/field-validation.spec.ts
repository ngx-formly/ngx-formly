import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { createBuilder } from '@ngx-formly/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { FormlyFieldConfigCache } from '../../models';

function buildField(field: FormlyFieldConfigCache): FormlyFieldConfigCache {
  const builder = createBuilder({
    extensions: ['core', 'validation'],
    onInit: (c) =>
      c.addConfig({
        validators: [
          { name: 'required', validation: Validators.required },
          { name: 'asyncRequired', validation: (ctrl) => of(Validators.required(ctrl)) },
          {
            name: 'val_with_options',
            options: { foo: 'test' },
            validation: (c, f, options) => ({ val_with_options: options }),
          },
        ],
      }),
  });

  field = { formControl: new FormControl(), ...field };
  builder.build(field);

  return field;
}

function validate(field: FormlyFieldConfigCache, value: unknown, errors: ValidationErrors) {
  const formControl = new FormControl(value, { validators: field._validators });
  expect(formControl.errors).toEqual(errors);
}

async function asyncValidate(field: FormlyFieldConfigCache, value: unknown, errors: ValidationErrors) {
  const formControl = new FormControl(value, { asyncValidators: field._asyncValidators });
  if (formControl.pending) {
    await firstValueFrom(formControl.statusChanges);
  }
  expect(formControl.errors).toEqual(errors);
}

describe('FieldValidationExtension: initialise field validators', () => {
  describe('built-in validations', () => {
    it('required', () => {
      const field = buildField({
        props: { required: true },
      });

      validate(field, 'test', null);
      validate(field, null, { required: true });
    });

    it('pattern', () => {
      const field = buildField({
        props: { pattern: '[0-9]{5}' },
      });

      validate(field, '75964', null);
      validate(field, 'ddd', { pattern: { requiredPattern: '^[0-9]{5}$', actualValue: 'ddd' } });
    });

    it('minLength', () => {
      const field = buildField({
        props: { minLength: 5 },
      });

      validate(field, '12345', null);
      validate(field, '123', { minLength: { requiredLength: 5, actualLength: 3 } });
    });

    it('maxLength', () => {
      const field = buildField({
        props: { maxLength: 10 },
      });

      validate(field, '123', null);
      validate(field, '12345678910', { maxLength: { requiredLength: 10, actualLength: 11 } });
    });

    it('min', () => {
      const field = buildField({
        props: { min: 10 },
      });

      validate(field, null, null);
      validate(field, 10, null);
      validate(field, 5, { min: { min: 10, actual: 5 } });
    });

    it('max', () => {
      const field = buildField({
        props: { max: 4 },
      });

      validate(field, null, null);
      validate(field, 3, null);
      validate(field, 5, { max: { max: 4, actual: 5 } });
    });

    describe('step', () => {
      it.each([
        [0.01, 123.45, true],
        [0.01, 123.456, false],
        [0.05, 1.15, true],
        [0.05, 1.12, false],
        [0.1, 0.3, true],
        [0.15, 15.3, true],
        [0.01, -123.45, true],
        [0.01, -123.456, false],
        [1, 0, true],
        [1, 1.5, false],
        [1e-7, 3e-7, true],
        [1e-7, 3.1e-7, false],
        [0.03, 1e20, false],
        [Number.MIN_VALUE, Number.MIN_VALUE, true],
        [0.01, Infinity, false],
        [0.01, NaN, false],
      ])('validates step %s with value %s', (step, value, valid) => {
        const field = buildField({ props: { step } });
        validate(field, value, valid ? null : { step: { step, base: 0, actual: value } });
      });

      it('uses min as the step base', () => {
        const field = buildField({ props: { min: 0.005, step: 0.01 } });
        validate(field, 0.015, null);
        validate(field, 0.01, { step: { step: 0.01, base: 0.005, actual: 0.01 } });
      });

      it('does not use defaultValue as the step base', () => {
        const field = buildField({ defaultValue: 0.005, props: { step: 0.01 } });
        validate(field, 0.01, null);
      });

      it.each([undefined, 'any', 0, -1, NaN, Infinity] as const)('ignores step %s', (step) => {
        const field = buildField({ props: { step } });
        validate(field, 123.456, null);
      });

      it.each([null, undefined, '', '12:34'])('ignores empty or nonnumeric value %s', (value) => {
        const field = buildField({ props: { step: 0.01 } });
        validate(field, value, null);
      });

      it('revalidates when step or min changes', () => {
        const field = buildField({ props: { step: 0.1 } });
        field.formControl = new FormControl(0.3, field._validators);
        expect(field.formControl.valid).toBe(true);

        field.props.step = 0.2;
        expect(field.formControl.errors).toEqual({ step: { step: 0.2, base: 0, actual: 0.3 } });
        field.props.min = 0.1;
        expect(field.formControl.valid).toBe(true);
        field.props.step = 'any';
        field.props.min = 0;
        expect(field.formControl.valid).toBe(true);
        field.props.step = 0.2;
        expect(field.formControl.valid).toBe(false);
        field.props.step = undefined;
        expect(field.formControl.valid).toBe(true);
      });

      it('revalidates when step is first added', () => {
        const field = buildField({});
        field.formControl = new FormControl(123.456, field._validators);
        expect(field.formControl.valid).toBe(true);
        field.props.step = 0.01;
        expect(field.formControl.hasError('step')).toBe(true);
      });

      it('leaves JSON Schema multipleOf validation independent of min', () => {
        const field = buildField({
          props: { min: 0.05, step: 0.1 },
          validators: { multipleOf: (control) => control.value === 0.1 },
        });
        validate(field, 0.1, null);
        validate(field, 0.15, { multipleOf: true });
      });
    });

    it(`should take account of programmatic changes`, () => {
      const field = buildField({});
      field.formControl = new FormControl(null, field._validators);
      expect(field.formControl.valid).toBe(true);

      field.props.required = true;
      expect(field.formControl.valid).toBe(false);
    });

    it(`should ignore fieldGroup with empty key`, () => {
      const field = buildField({
        props: { max: 4 },
        fieldGroup: [],
      });
      expect(field._validators).toHaveLength(0);
    });
  });

  describe('validators', () => {
    describe('using `validation` option', () => {
      it(`using pre-defined type`, () => {
        const field = buildField({
          validators: { validation: ['required'] },
        });

        validate(field, 'test', null);
        validate(field, null, { required: true });
      });

      it(`using custom type`, () => {
        const field = buildField({
          validators: { validation: [Validators.required] },
        });

        validate(field, 'test', null);
        validate(field, null, { required: true });
      });
    });

    describe('without validation option', () => {
      it(`using function`, () => {
        const field = buildField({
          validators: { custom: (form) => form.value },
        });

        validate(field, 'test', null);
        validate(field, null, { custom: true });
      });

      it(`using expression property`, () => {
        const field = buildField({
          validators: {
            custom: { expression: (control: AbstractControl) => control.value === 'test' },
          },
        });

        validate(field, 'test', null);
        validate(field, null, { custom: true });
      });

      it('evaluates string expressions with the current control value and field context', () => {
        const field = buildField({
          model: { enabled: true },
          props: { upperBound: 20 },
          options: { formState: { min: 10 } },
          validators: {
            custom: {
              expression:
                '!model.enabled || (control.value >= formState.min && control.value <= field.props.upperBound)',
              message: 'Value is outside the allowed range',
            },
          },
        });
        const errors = { custom: { message: 'Value is outside the allowed range' } };

        validate(field, 15, null);
        validate(field, 5, errors);
        validate(field, 25, errors);
        field.options.formState = { min: 5 };
        validate(field, 5, null);
        field.model.enabled = false;
        validate(field, 25, null);
      });

      it('evaluates the JSON date expression from #2278', () => {
        const field = buildField(
          JSON.parse(`{
          "model": { "startdate": "2026-10-01", "enddate": "2026-10-02" },
          "validators": {
            "endAfterStart": {
              "expression": "(model.startdate && model.enddate)?model.enddate>model.startdate:true",
              "message": "End date must be greater than start date"
            }
          }
        }`),
        );

        validate(field, null, null);
        field.model.enddate = '2026-10-01';
        validate(field, null, { endAfterStart: { message: 'End date must be greater than start date' } });
        field.model.startdate = undefined;
        validate(field, null, null);
      });

      it('checks membership after normalizing the control value', () => {
        const field = buildField({
          validators: { custom: { expression: "['draft', 'pending'].includes(control.value?.trim().toLowerCase())" } },
        });

        validate(field, ' Draft ', null);
        validate(field, 'sent', { custom: true });
        validate(field, null, { custom: true });
      });

      it.each(['', 'control.value >', 'control.value.slice()'])(
        'rejects invalid or unsupported string expression %p',
        (expression) => {
          const error = vi.spyOn(console, 'error').mockImplementation(() => {});
          try {
            expect(() => buildField({ validators: { custom: { expression } } })).toThrow(
              '[Formly Error] Invalid validation expression for "custom"',
            );
          } finally {
            error.mockRestore();
          }
        },
      );

      it('revalidates a JSON group expression when either date changes and routes its error to the end date', () => {
        const field = JSON.parse(`{
          "model": { "range": { "startdate": "2026-10-01", "enddate": "2026-10-02" } },
          "fieldGroup": [{
            "key": "range",
            "validators": {
              "endAfterStart": {
                "expression": "!control.value.startdate || !control.value.enddate || control.value.enddate > control.value.startdate",
                "errorPath": "enddate",
                "message": "End date must be greater than start date"
              }
            },
            "fieldGroup": [{ "key": "startdate" }, { "key": "enddate", "props": { "required": true } }]
          }]
        }`);
        const form: FormGroup = new FormGroup({});
        createBuilder().build({ ...field, form });
        const start = form.get('range.startdate');
        const end = form.get('range.enddate');

        expect(form.valid).toBe(true);
        start.setValue('2026-10-03');
        expect(end.errors).toEqual({ endAfterStart: { message: 'End date must be greater than start date' } });
        end.setValue('2026-10-04');
        expect(form.valid).toBe(true);
        start.setValue('2026-10-04');
        expect(end.hasError('endAfterStart')).toBe(true);
        start.setValue('2026-10-03');
        expect(form.valid).toBe(true);
        end.setValue('');
        expect(end.errors).toEqual({ required: true });
      });

      it(`using expression property with errorPath`, () => {
        const field = buildField({
          key: 'address',
          fieldGroup: [{ key: 'city' }],
          validators: {
            custom: {
              errorPath: 'pwd',
              expression: () => false,
              message: 'custom msg',
            },
          },
        });

        field.formControl = new FormGroup({ pwd: new FormControl() }, { validators: field._validators });

        field.formControl.setValue({ pwd: 'oo' });
        expect(field.formControl.errors).toEqual({
          custom: {
            errorPath: 'pwd',
            message: 'custom msg',
          },
        });
        expect(field.formControl.get('pwd').errors).toEqual({
          custom: {
            message: 'custom msg',
          },
        });
      });

      it(`using expression property with validation option`, () => {
        const field = buildField({
          validators: {
            validation: ['required'],
            required: { expression: (control: AbstractControl) => control.value === 'test' },
          },
        });

        validate(field, 'test', null);
        validate(field, null, { required: true });
      });
    });
  });

  describe('asyncValidators', () => {
    it(`using Promise`, async () => {
      const field = buildField({
        asyncValidators: {
          custom: (control: FormControl) => new Promise((resolve) => resolve(control.value === 'test')),
        },
      });

      await asyncValidate(field, 'test', null);
      await asyncValidate(field, 'custom', { custom: true });
    });

    it(`using Observable`, async () => {
      const field = buildField({
        asyncValidators: {
          custom: (control: FormControl) => of(control.value === 'test'),
        },
      });

      await asyncValidate(field, 'test', null);
      await asyncValidate(field, 'custom', { custom: true });
    });
  });

  it(`pass parameters to pre-defined type`, () => {
    const field = buildField({
      validators: {
        validation: [{ name: 'val_with_options', options: { foo: 'true' } }],
      },
    });

    const control = new FormControl(null, { validators: field._validators });
    expect(control.errors).toEqual({ val_with_options: { foo: 'true' } });
  });

  it(`pass parameters to FormlyConfig validator`, () => {
    const field = buildField({
      validators: {
        validation: [{ name: 'val_with_options' }],
      },
    });

    const control = new FormControl(null, { validators: field._validators });
    expect(control.errors).toEqual({ val_with_options: { foo: 'test' } });
  });
});
