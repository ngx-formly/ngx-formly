import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { FieldArrayType, FormlyFieldConfig, FormlyFieldProps } from '@ngx-formly/core';
import { createComponent, FormlyFieldInput, FormlyInputModule, ɵCustomEvent } from '@ngx-formly/core/testing';
import { JSONSchema7 } from 'json-schema';
import { FormlyJsonschema, FormlyJsonschemaOptions } from './formly-json-schema.service';

const renderComponent = ({
  schema,
  model,
  options,
}: {
  schema: JSONSchema7;
  model?: FormlyFieldConfig['model'];
  options?: FormlyJsonschemaOptions;
}) => {
  const field = new FormlyJsonschema().toFieldConfig(schema, options);

  const component = createComponent({
    template: `
      <form [formGroup]="form">
        <formly-form
          [model]="model"
          [fields]="fields"
          [options]="options"
          [form]="form">
        </formly-form>
      </form>
    `,
    inputs: {
      fields: [field],
      model: model || {},
      form: Array.isArray(model) ? new FormArray([]) : new FormGroup({}),
    },
    imports: [FormlyInputModule],
    declarations: [ArrayTypeComponent],
    config: {
      types: [
        { name: 'object', extends: 'formly-group' },
        { name: 'array', component: ArrayTypeComponent },
        { name: 'multischema', extends: 'formly-group' },
        { name: 'enum', extends: 'input' },
        { name: 'string', extends: 'input' },
        { name: 'number', extends: 'input', defaultOptions: { type: 'number' } },
        { name: 'integer', extends: 'input', defaultOptions: { type: 'number' } },
      ],
    },
  });

  return { ...component, field };
};

describe('Service: FormlyJsonschema', () => {
  it('should validate tuple items at their current positions after insertion', () => {
    const { field, query, detectChanges } = renderComponent({
      schema: {
        type: 'object',
        properties: { rows: { type: 'array', items: [{ type: 'string' }, { type: 'number' }] } },
      },
      model: { rows: ['A'] },
    });
    const arrayType = query('formly-array-type').componentInstance as ArrayTypeComponent;

    arrayType.add(0, 42);
    detectChanges();

    expect(field.model).toEqual({ rows: [42, 'A'] });
    expect(field.formControl.valid).toBe(false);
    expect(field.fieldGroup[0].fieldGroup.map((f) => f.type)).toEqual(['string', 'number']);

    arrayType.remove(0);
    detectChanges();
    expect(field.model).toEqual({ rows: ['A'] });
    expect(field.formControl.valid).toBe(true);
    expect(field.fieldGroup[0].fieldGroup[0].type).toBe('string');
  });

  it.each([false, true])('should keep recursive oneOf branches at current positions (nested: %s)', (nested) => {
    const { field, query, detectChanges } = renderComponent({
      schema: {
        definitions: {
          predicate: {
            oneOf: [
              { title: 'Equals', type: 'object', properties: { value: { type: 'string' } } },
              {
                title: 'Not',
                type: 'object',
                properties: { predicate: { $ref: '#/definitions/predicate' } },
              },
            ],
          },
        },
        type: 'object',
        properties: { rows: { type: 'array', items: { $ref: '#/definitions/predicate' } } },
      },
      model: { rows: [nested ? { predicate: { value: 'A' } } : { value: 'A' }] },
    });
    const arrayType = query('formly-array-type').componentInstance as ArrayTypeComponent;
    expect(field.fieldGroup[0].fieldGroup[0].fieldGroup[0].fieldGroup[0].formControl.value).toBe(nested ? 1 : 0);

    arrayType.add(0, { value: 'New' });
    detectChanges();

    const rows = field.fieldGroup[0].fieldGroup;
    const insertedBranch = rows[0].fieldGroup[0].fieldGroup[1].fieldGroup[0];
    expect(insertedBranch.key).toBe('0');
    insertedBranch.fieldGroup[0].formControl.setValue('Edited');
    expect(field.model).toEqual({
      rows: [{ value: 'Edited' }, nested ? { predicate: { value: 'A' } } : { value: 'A' }],
    });
    expect(rows[1].fieldGroup[0].fieldGroup[0].formControl.value).toBe(nested ? 1 : 0);

    for (const [index, row] of rows.entries()) {
      const [selector, branches] = row.fieldGroup[0].fieldGroup;
      selector.formControl.setValue(1);
      detectChanges();
      expect(branches.fieldGroup[1].key).toBe(`${index}`);
      selector.formControl.setValue(0);
      detectChanges();
      expect(branches.fieldGroup[0].key).toBe(`${index}`);
      branches.fieldGroup[0].fieldGroup[0].formControl.setValue(`Row ${index}`);
    }
    expect(field.model).toEqual({ rows: [{ value: 'Row 0' }, { value: 'Row 1' }] });

    arrayType.remove(0);
    detectChanges();
    const remainingBranch = field.fieldGroup[0].fieldGroup[0].fieldGroup[0].fieldGroup[1].fieldGroup[0];
    expect(remainingBranch.key).toBe('0');
    remainingBranch.fieldGroup[0].formControl.setValue('Remaining');
    expect(field.model).toEqual({ rows: [{ value: 'Remaining' }] });
  });

  let formlyJsonschema: FormlyJsonschema;
  const emmptyFieldProps: FormlyFieldProps = {
    label: undefined,
    readonly: undefined,
    description: undefined,
  };
  beforeEach(() => {
    formlyJsonschema = new FormlyJsonschema();
  });

  describe('keyword support', () => {
    // https://json-schema.org/latest/json-schema-validation.html#rfc.section.6.1
    describe('type keywords', () => {
      it('should guess type as object when properties is set', () => {
        const schema: JSONSchema7 = {
          properties: {
            string: { type: 'string' },
          },
        };
        const config = formlyJsonschema.toFieldConfig(schema);
        expect(config.type).toBe('object');
      });

      it('should guess a single array value', () => {
        const schema: JSONSchema7 = { type: ['string'] };
        const config = formlyJsonschema.toFieldConfig(schema);
        expect(config.type).toBe('string');
      });

      it('should support nullable field type', () => {
        const schema: JSONSchema7 = { type: ['null', 'string'] };
        const config = formlyJsonschema.toFieldConfig(schema);
        expect(config.type).toBe('string');
      });
    });

    // https://json-schema.org/latest/json-schema-validation.html#numeric
    describe('number validation keywords', () => {
      it('should support minimum, maximum and multipleOf', () => {
        const numSchema: JSONSchema7 = {
          type: 'number',
          minimum: 5,
          maximum: 10,
        };
        const { props } = formlyJsonschema.toFieldConfig(numSchema);
        expect(props.min).toBe(numSchema.minimum);
        expect(props.max).toBe(numSchema.maximum);
      });

      it('should support exclusiveMinimum', () => {
        const numSchema: JSONSchema7 = {
          type: 'number',
          exclusiveMinimum: 5,
        };
        const config = formlyJsonschema.toFieldConfig(numSchema);

        const exclusiveMinimum = config.validators.exclusiveMinimum;
        expect(exclusiveMinimum).toBeDefined();
        expect(exclusiveMinimum(new FormControl(4))).toBe(false);
        expect(exclusiveMinimum(new FormControl(5))).toBe(false);
        expect(exclusiveMinimum(new FormControl(6))).toBe(true);
      });

      it('should support exclusiveMaximum', () => {
        const numSchema: JSONSchema7 = {
          type: 'number',
          exclusiveMaximum: 10,
        };
        const config = formlyJsonschema.toFieldConfig(numSchema);

        const exclusiveMaximum = config.validators.exclusiveMaximum;
        expect(exclusiveMaximum).toBeDefined();
        expect(exclusiveMaximum(new FormControl(10))).toBe(false);
        expect(exclusiveMaximum(new FormControl(11))).toBe(false);
        expect(exclusiveMaximum(new FormControl(6))).toBe(true);
      });

      it('should support multipleOf', () => {
        const numSchema: JSONSchema7 = {
          type: 'number',
          multipleOf: 5,
        };
        const config = formlyJsonschema.toFieldConfig(numSchema);
        expect(config.props.step).toBe(numSchema.multipleOf);

        const multipleOfValidator = config.validators.multipleOf;
        expect(multipleOfValidator).toBeDefined();
        expect(multipleOfValidator(new FormControl(9))).toBe(false);
        expect(multipleOfValidator(new FormControl(10))).toBe(true);
      });

      it('should support passing float multipleOf', () => {
        const numSchema: JSONSchema7 = {
          type: 'number',
          multipleOf: 0.15,
        };
        const config = formlyJsonschema.toFieldConfig(numSchema);
        expect(config.props.step).toBe(numSchema.multipleOf);

        const multipleOfValidator = config.validators.multipleOf;
        expect(multipleOfValidator).toBeDefined();
        expect(multipleOfValidator(new FormControl(0))).toBe(true);
        expect(multipleOfValidator(new FormControl(1))).toBe(false);
        expect(multipleOfValidator(new FormControl(10))).toBe(false);
        expect(multipleOfValidator(new FormControl(15))).toBe(true);
        // rounding issues (15.30/0.15 = 102.00000000000001)
        expect(multipleOfValidator(new FormControl(15.3))).toBe(true);
        expect(multipleOfValidator(new FormControl(150))).toBe(true);
      });

      it('should validate multipleOf from zero when minimum is not a multiple', () => {
        const { field } = renderComponent({
          schema: { type: 'number', minimum: 0.05, multipleOf: 0.15 },
          model: 0.3,
        });

        expect(field.formControl.valid).toBe(true);
        field.formControl.setValue(0.2);
        expect(field.formControl.hasError('multipleOf')).toBe(true);
        expect(field.formControl.hasError('step')).toBe(false);
      });

      it('should be a number value', () => {
        const f = formlyJsonschema.toFieldConfig({ type: 'number' });
        expect(validateType(f, 5)).toBe(true);
        expect(validateType(f, 1.5)).toBe(true);
        expect(validateType(f, undefined)).toBe(true);
        expect(validateType(f, '1')).toBe(false);
        expect(validateType(f, null)).toBe(false);
      });

      it('should be an integer value', () => {
        const f = formlyJsonschema.toFieldConfig({ type: 'integer' });
        expect(validateType(f, 5)).toBe(true);
        expect(validateType(f, undefined)).toBe(true);
        expect(validateType(f, 1.5)).toBe(false);
        expect(validateType(f, '1')).toBe(false);
        expect(validateType(f, null)).toBe(false);
      });
    });

    describe('null type', () => {
      it('should be a null value', () => {
        const f = formlyJsonschema.toFieldConfig({ type: 'null' });
        expect(validateType(f, null)).toBe(true);
        expect(validateType(f, undefined)).toBe(true);
        expect(validateType(f, '1')).toBe(false);
        expect(validateType(f, 5)).toBe(false);
      });
    });

    // https://json-schema.org/latest/json-schema-validation.html#string
    describe('string validation keywords', () => {
      it('should support pattern', () => {
        const schema: JSONSchema7 = {
          type: 'string',
          pattern: 'Hello World!',
        };
        const { props } = formlyJsonschema.toFieldConfig(schema);
        expect(props.pattern).toBe(schema.pattern);
      });

      it('should support minLength and maxLength', () => {
        const schema: JSONSchema7 = {
          type: 'string',
          minLength: 5,
          maxLength: 10,
        };
        const { props } = formlyJsonschema.toFieldConfig(schema);
        expect(props.minLength).toBe(schema.minLength);
        expect(props.maxLength).toBe(schema.maxLength);
      });

      it('should set nullable string type to `null` if empty', () => {
        const schema: JSONSchema7 = {
          type: ['string', 'null'],
        };

        const {
          parsers: [nullIfEmpty],
        } = formlyJsonschema.toFieldConfig(schema);
        expect(nullIfEmpty('')).toBeNull();
        expect(nullIfEmpty('test')).toEqual('test');
      });

      it('should be a string value', () => {
        const f = formlyJsonschema.toFieldConfig({ type: 'string' });
        expect(validateType(f, '1')).toBe(true);
        expect(validateType(f, undefined)).toBe(true);
        expect(validateType(f, null)).toBe(false);
        expect(validateType(f, 5)).toBe(false);
      });

      it('should be a string or null value', () => {
        const f = formlyJsonschema.toFieldConfig({ type: ['string', 'null'] });
        expect(validateType(f, '1')).toBe(true);
        expect(validateType(f, undefined)).toBe(true);
        expect(validateType(f, null)).toBe(true);
        expect(validateType(f, 5)).toBe(false);
      });
    });

    // TODO: Add support for contains
    // https://json-schema.org/latest/json-schema-validation.html#rfc.section.6.4
    describe('array validation keywords', () => {
      it('should be an array value', () => {
        const f = formlyJsonschema.toFieldConfig({ type: 'array' });
        expect(validateType(f, ['sss'])).toBe(true);
        expect(validateType(f, undefined)).toBe(true);
        expect(validateType(f, null)).toBe(false);
        expect(validateType(f, 5)).toBe(false);
        expect(validateType(f, {})).toBe(false);
      });

      it('supports array items keyword as object', () => {
        const schema: JSONSchema7 = {
          type: 'array',
          items: { type: 'string' },
        };

        const config = formlyJsonschema.toFieldConfig(schema);
        const baseConfig: FormlyFieldConfig = {
          type: 'array',
          defaultValue: undefined,
          props: { ...emmptyFieldProps },
          templateOptions: { ...emmptyFieldProps },
          fieldArray: expect.any(Function),
          validators: expectTypeValidator(['array']),
        };

        expect(config).toEqual(baseConfig);
      });

      it('supports array items as array of schemas', () => {
        const schema: JSONSchema7 = {
          type: 'array',
          items: [{ type: 'string' }, { type: 'number' }],
        };

        const config = formlyJsonschema.toFieldConfig(schema);

        const childConfig: FormlyFieldConfig = {
          props: { ...emmptyFieldProps, required: true, removable: false },
          templateOptions: { ...emmptyFieldProps, required: true, removable: false },
          type: 'string',
          defaultValue: undefined,
          parsers: [expect.any(Function)],
          validators: expectTypeValidator(['string']),
        };
        const childConfig2: FormlyFieldConfig = {
          props: { ...emmptyFieldProps, required: true, removable: false },
          templateOptions: { ...emmptyFieldProps, required: true, removable: false },
          type: 'number',
          defaultValue: undefined,
          parsers: [expect.any(Function)],
          validators: expectTypeValidator(['number']),
        };

        expect(config.type).toEqual('array');
        expect(getFieldArrayChild(config)).toEqual(childConfig);
        expect(config.fieldGroup).toBeUndefined();
        // TODO: is this the best way to test this?
        // artificially increase the length of the fieldGroup
        // since the getter that is defined is based on that.
        config.fieldGroup = [null];
        expect(getFieldArrayChild(config)).toEqual(childConfig2);
        config.fieldGroup.push(null);
        expect(getFieldArrayChild(config)).toEqual({});
      });

      it('supports array additionalitems when array items are defined as an array of schemas', () => {
        const schema: JSONSchema7 = {
          type: 'array',
          items: [{ type: 'string' }, { type: 'number' }],
          additionalItems: { type: 'boolean' },
        };

        const config = formlyJsonschema.toFieldConfig(schema);

        const childConfig: FormlyFieldConfig = {
          props: { ...emmptyFieldProps, required: true, removable: false },
          templateOptions: { ...emmptyFieldProps, required: true, removable: false },
          type: 'string',
          defaultValue: undefined,
          parsers: [expect.any(Function)],
          validators: expectTypeValidator(['string']),
        };
        const childConfig2: FormlyFieldConfig = {
          props: { ...emmptyFieldProps, required: true, removable: false },
          templateOptions: { ...emmptyFieldProps, required: true, removable: false },
          type: 'number',
          defaultValue: undefined,
          parsers: [expect.any(Function)],
          validators: expectTypeValidator(['number']),
        };
        const childConfig3: FormlyFieldConfig = {
          props: { ...emmptyFieldProps, required: true },
          templateOptions: { ...emmptyFieldProps, required: true },
          type: 'boolean',
          defaultValue: undefined,
          validators: expectTypeValidator(['boolean']),
        };

        expect(getFieldArrayChild(config)).toEqual(childConfig);
        // TODO: is this the best way to test this?
        // artificially increase the length of the fieldGroup
        // since the getter that is defined is based on that.
        config.fieldGroup = [null];
        expect(getFieldArrayChild(config)).toEqual(childConfig2);
        config.fieldGroup.push(null);
        // should return the additional items schema when the fieldGroup's length
        // is greater than the number of items array config validatoins
        expect(getFieldArrayChild(config)).toEqual(childConfig3);
        expect(config.type).toEqual('array');
      });

      it('supports array without items keyword', () => {
        const schema: JSONSchema7 = {
          type: 'array',
        };
        const config = formlyJsonschema.toFieldConfig(schema);
        const childConfig: FormlyFieldConfig = {};

        expect(getFieldArrayChild(config)).toEqual(childConfig);
        expect(config.type).toEqual('array');
      });

      it('should support minItems', () => {
        const numSchema: JSONSchema7 = {
          type: 'array',
          minItems: 2,
        };
        const config = formlyJsonschema.toFieldConfig(numSchema);
        expect(config.props.minItems).toBe(numSchema.minItems);

        const minItemsValidator = (model: unknown) => config.validators.minItems(new FormControl(model), { model });
        expect(minItemsValidator(undefined)).toBe(true);
        expect(minItemsValidator([1])).toBe(false);
        expect(minItemsValidator([])).toBe(false);
        expect(minItemsValidator([1, 2])).toBe(true);
        expect(minItemsValidator([1, 2, 3])).toBe(true);
      });

      it('minItems: should set default value', () => {
        const numSchema: JSONSchema7 = {
          type: 'array',
          minItems: 2,
        };
        const config = formlyJsonschema.toFieldConfig(numSchema);
        expect(config.defaultValue).toEqual([undefined, undefined]);
      });

      it('minItems: should not set default value if array is optional', () => {
        const numSchema: JSONSchema7 = {
          type: 'object',
          properties: {
            array: {
              type: 'array',
              minItems: 2,
            },
          },
        };
        const config = formlyJsonschema.toFieldConfig(numSchema).fieldGroup[0];
        expect(config.defaultValue).toEqual(undefined);
      });

      it('should support maxItems', () => {
        const numSchema: JSONSchema7 = {
          type: 'array',
          maxItems: 2,
        };
        const config = formlyJsonschema.toFieldConfig(numSchema);
        expect(config.props.maxItems).toBe(numSchema.maxItems);

        const maxItemsValidator = (model: unknown) => config.validators.maxItems(new FormControl(model), { model });
        expect(maxItemsValidator(undefined)).toBe(true);
        expect(maxItemsValidator([1, 2, 3])).toBe(false);
        expect(maxItemsValidator([1, 2])).toBe(true);
        expect(maxItemsValidator([])).toBe(true);
      });

      it('should support uniqueItems', () => {
        const numSchema: JSONSchema7 = {
          type: 'array',
          uniqueItems: true,
        };
        const config = formlyJsonschema.toFieldConfig(numSchema);
        expect(config.props.uniqueItems).toBe(true);

        const uniqueItemsValidator = (model: unknown) =>
          config.validators.uniqueItems(new FormControl(model), { model });
        expect(uniqueItemsValidator(undefined)).toBe(true);
        expect(uniqueItemsValidator([1, 2, 3])).toBe(true);
        expect(uniqueItemsValidator([1, 2, 2])).toBe(false);
        expect(
          uniqueItemsValidator([
            { a: 2, b: 1 },
            { b: 1, a: 2 },
          ]),
        ).toBe(false);

        expect(uniqueItemsValidator([{ foo: { a: 2, b: 1 } }, { foo: { b: 1, a: 2 } }])).toBe(false);
        expect(uniqueItemsValidator([{ a: 2 }, { a: 1 }])).toBe(true);
        expect(uniqueItemsValidator([{ a: 1 }, { a: 1 }])).toBe(false);
      });
    });

    // TODO: complete support for Object validation keywords
    // https://json-schema.org/latest/json-schema-validation.html#rfc.section.6.5
    describe('object validation keywords', () => {
      it('should be an object value', () => {
        const f = formlyJsonschema.toFieldConfig({ type: 'object' });
        expect(validateType(f, {})).toBe(true);
        expect(validateType(f, undefined)).toBe(true);
        expect(validateType(f, null)).toBe(false);
        expect(validateType(f, 5)).toBe(false);
        expect(validateType(f, ['sss'])).toBe(false);
      });

      describe('required keyword', () => {
        it.each([undefined, false])(
          'should preserve implicit string defaults when ignoreImplicitStringDefaults is %s',
          (ignoreImplicitStringDefaults) => {
            const { field, fixture } = renderComponent({
              schema: { type: 'object', required: ['name'], properties: { name: { type: 'string' } } },
              options: ignoreImplicitStringDefaults === undefined ? undefined : { ignoreImplicitStringDefaults },
            });
            const [name] = field.fieldGroup;

            expect(name.defaultValue).toBe('');
            expect(field.model).toEqual({ name: '' });
            expect(name.formControl.hasError('required')).toBe(true);

            name.formControl.setValue('Ada');
            fixture.detectChanges();
            expect(field.form.valid).toBe(true);
            field.options.resetModel({});
            fixture.detectChanges();
            expect(field.model).toEqual({ name: '' });
            expect(name.formControl.hasError('required')).toBe(true);
          },
        );

        it('should leave required strings undefined when implicit string defaults are ignored', () => {
          const { field, fixture } = renderComponent({
            schema: { type: 'object', required: ['name'], properties: { name: { type: 'string' } } },
            options: { ignoreImplicitStringDefaults: true },
          });
          const [name] = field.fieldGroup;

          expect(name.defaultValue).toBeUndefined();
          expect(field.model).toEqual({});
          expect(name.formControl.hasError('required')).toBe(true);

          name.formControl.setValue('Ada');
          fixture.detectChanges();
          expect(field.model).toEqual({ name: 'Ada' });
          expect(field.form.valid).toBe(true);
          field.options.resetModel({});
          fixture.detectChanges();
          expect(field.model).toEqual({});
          expect(name.formControl.hasError('required')).toBe(true);
        });

        it.each(['', 'Ada'])(
          'should preserve the explicit string default %j when implicit defaults are ignored',
          (value) => {
            const { field, fixture } = renderComponent({
              schema: { type: 'object', required: ['name'], properties: { name: { type: 'string', default: value } } },
              options: { ignoreImplicitStringDefaults: true },
            });

            expect(field.fieldGroup[0].defaultValue).toBe(value);
            expect(field.model).toEqual({ name: value });
            field.options.resetModel({});
            fixture.detectChanges();
            expect(field.model).toEqual({ name: value });
          },
        );

        it('should preserve required container defaults when implicit string defaults are ignored', () => {
          const object: JSONSchema7 = {
            type: 'object',
            required: ['name'],
            properties: { name: { type: 'string' } },
          };
          const { field } = renderComponent({
            schema: {
              type: 'object',
              required: ['address', 'rows', 'empty'],
              properties: {
                address: object,
                rows: { type: 'array', minItems: 2, items: object },
                empty: { type: 'array', items: { type: 'string' } },
                optional: { type: 'string' },
              },
            },
            options: { ignoreImplicitStringDefaults: true },
          });

          expect(field.model).toEqual({ address: {}, rows: [{}, {}], empty: [] });
          expect(field.form.get('address.name').hasError('required')).toBe(true);
          expect(field.form.get('rows.0.name').hasError('required')).toBe(true);
          expect(field.form.get('rows.1.name').hasError('required')).toBe(true);
        });

        it('should preserve implicit null defaults when implicit string defaults are ignored', () => {
          const field = formlyJsonschema.toFieldConfig(
            { type: 'object', required: ['nil'], properties: { nil: { type: 'null' } } },
            { ignoreImplicitStringDefaults: true },
          );

          expect(field.fieldGroup[0].defaultValue).toBeNull();
        });

        it.each([false, true])(
          'should propagate ignoreImplicitStringDefaults=%s to string array items',
          (ignoreImplicitStringDefaults) => {
            const { field } = renderComponent({
              schema: {
                type: 'object',
                required: ['rows'],
                properties: { rows: { type: 'array', minItems: 2, items: { type: 'string' } } },
              },
              options: { ignoreImplicitStringDefaults },
            });

            expect(field.model).toEqual({ rows: ignoreImplicitStringDefaults ? [undefined, undefined] : ['', ''] });
          },
        );

        it.each(['oneOf', 'anyOf'])('should ignore implicit string defaults in a required %s', (container) => {
          const { field } = renderComponent({
            schema: {
              type: 'object',
              required: ['choice'],
              properties: {
                choice: {
                  type: 'object',
                  [container]: [{ type: 'object', required: ['name'], properties: { name: { type: 'string' } } }],
                },
              },
            },
            options: { ignoreImplicitStringDefaults: true },
          });

          expect(field.model).toEqual({ choice: {} });
          expect(field.form.valid).toBe(false);
        });

        it.each(['object', 'array', 'oneOf', 'anyOf'])(
          'should validate required children of a present optional %s without inventing strings',
          (container) => {
            const object: JSONSchema7 = {
              type: 'object',
              required: ['name'],
              properties: { name: { type: 'string' }, other: { type: 'string' } },
            };
            const schema: JSONSchema7 = {
              type: 'object',
              properties: {
                optional:
                  container === 'array'
                    ? { type: 'array', items: object }
                    : container === 'object'
                      ? object
                      : { type: 'object', [container]: [object] },
              },
            };
            const model = { optional: container === 'array' ? [{ other: 'present' }] : { other: 'present' } };
            const { field, fixture } = renderComponent({
              schema,
              model,
              options: { ignoreImplicitStringDefaults: true },
            });

            expect(field.form.valid).toBe(false);
            expect(field.model.optional).toEqual(container === 'array' ? [{ other: 'present' }] : { other: 'present' });

            field.options.resetModel({});
            fixture.detectChanges();
            expect(field.model).toEqual({});
            expect(field.form.valid).toBe(true);
          },
        );

        it('root object with required property', () => {
          const { field } = renderComponent({
            schema: {
              type: 'object',
              required: ['name'],
              properties: {
                name: { type: 'string' },
              },
            },
          });

          const childField = field.fieldGroup[0];
          expect(childField.props.required).toBe(true);
        });

        it('nested required object with required property', () => {
          const { field } = renderComponent({
            schema: {
              type: 'object',
              required: ['address'],
              properties: {
                address: {
                  type: 'object',
                  required: ['city'],
                  properties: {
                    city: { type: 'string' },
                  },
                },
              },
            },
          });

          const childField = field.fieldGroup[0].fieldGroup[0];
          expect(childField.props.required).toBe(true);
        });

        it('nested optional object with required property', () => {
          const { field, fixture } = renderComponent({
            schema: {
              type: 'object',
              properties: {
                address: {
                  type: 'object',
                  required: ['city'],
                  properties: {
                    city: { type: 'string' },
                  },
                },
              },
            },
          });

          const childField = field.fieldGroup[0].fieldGroup[0];
          expect(childField.props.required).toBe(false);

          childField.formControl.setValue('***');
          fixture.detectChanges();
          expect(childField.props.required).toBe(true);
        });

        describe('strictRequired option', () => {
          it('should preserve required-ness for children of optional objects', () => {
            const { field, fixture } = renderComponent({
              schema: {
                type: 'object',
                properties: {
                  address: {
                    type: 'object',
                    required: ['location'],
                    properties: {
                      location: {
                        type: 'object',
                        required: ['city'],
                        properties: {
                          city: { type: 'string' },
                        },
                      },
                    },
                  },
                },
              },
              options: { strictRequired: true },
            });

            const locationField = field.fieldGroup[0].fieldGroup[0];
            const cityField = locationField.fieldGroup[0];

            expect(locationField.props.required).toBe(true);
            expect(cityField.props.required).toBe(true);
            expect(cityField.formControl.hasError('required')).toBe(true);
            expect(field.form.valid).toBe(false);

            cityField.formControl.setValue('Paris');
            fixture.detectChanges();
            expect(field.form.valid).toBe(true);
          });

          it.each(['oneOf', 'anyOf'])(
            'should preserve required-ness for children of optional %s multischemas',
            (container) => {
              const { field } = renderComponent({
                schema: {
                  type: 'object',
                  properties: {
                    choice: {
                      type: 'object',
                      [container]: [
                        {
                          title: 'Option 1',
                          required: ['count'],
                          properties: {
                            count: { type: 'number' },
                          },
                        },
                        {
                          title: 'Option 2',
                          required: ['label'],
                          properties: {
                            label: { type: 'string' },
                          },
                        },
                      ],
                    },
                  },
                },
                options: { strictRequired: true },
              });

              const countControl = field.form.get('choice.count');
              expect(countControl.hasError('required')).toBe(true);
              expect(field.form.valid).toBe(false);
            },
          );

          it('should preserve required-ness for children of optional arrays', () => {
            const { field, fixture } = renderComponent({
              schema: {
                type: 'object',
                properties: {
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['name'],
                      properties: {
                        name: { type: 'string' },
                      },
                    },
                  },
                },
              },
              options: { strictRequired: true },
            });

            expect(field.form.valid).toBe(true);

            field.options.resetModel({ items: [undefined] });
            fixture.detectChanges();

            const itemNameField = field.fieldGroup[0].fieldGroup[0].fieldGroup[0];
            expect(itemNameField.props.required).toBe(true);
            expect(itemNameField.formControl.hasError('required')).toBe(true);
            expect(field.form.valid).toBe(false);
          });

          it('should preserve required-ness for conditional if/then fields', () => {
            const { field } = renderComponent({
              model: { type: 'A' },
              schema: {
                type: 'object',
                properties: {
                  type: { type: 'string' },
                },
                if: {
                  properties: { type: { const: 'A' } },
                },
                then: {
                  required: ['detail'],
                  properties: {
                    detail: { type: 'string' },
                  },
                },
              },
              options: { strictRequired: true },
            });

            const detailField = field.fieldGroup[1].fieldGroup[0];
            expect(detailField.props.required).toBe(true);
            expect(detailField.formControl.hasError('required')).toBe(true);
            expect(field.form.valid).toBe(false);
          });
        });

        it('required with oneOf/anyOf', () => {
          const { field } = renderComponent({
            schema: {
              type: 'object',
              required: ['address'],
              properties: {
                address: {
                  type: 'object',
                  oneOf: [
                    {
                      required: ['city'],
                      properties: {
                        city: { type: 'string', title: 'foo' },
                      },
                    },
                  ],
                },
              },
            },
          });

          const cityField = field.form.get('address.city');
          expect(cityField.valid).toBeFalsy();
        });

        it('should not kill other expressions', () => {
          const { field } = renderComponent(
            JSON.parse(`{
            "schema": {
              "type": "object",
              "required": [
                "name"
              ],
              "properties": {
                "name": {
                  "type": "string",
                  "widget": {
                    "formlyConfig": {
                      "expressions": {
                        "props.readonly": "model.readonly"
                      }
                    }
                  }
                }
              }
            }
          }`),
          );

          const childField = field.fieldGroup[0];
          expect(childField.expressions['props.readonly']).toEqual('model.readonly');
        });
      });

      describe('dependencies', () => {
        describe('with property dependencies', () => {
          it('should add required properties', () => {
            const { field, fixture } = renderComponent({
              model: { credit_card: 121223233 },
              schema: {
                type: 'object',
                properties: {
                  credit_card: { type: 'string' },
                  billing_address: { type: 'string' },
                },
                dependencies: {
                  credit_card: ['billing_address'],
                },
              },
            });

            const [creditCardField, billingAddressField] = field.fieldGroup;
            expect(billingAddressField.props.required).toBe(true);

            creditCardField.formControl.setValue(null);
            fixture.detectChanges();
            expect(billingAddressField.props.required).toBe(false);
          });
        });

        describe('with schema dependencies', () => {
          it('should display extended schema', () => {
            const schema: JSONSchema7 = {
              type: 'object',
              properties: {
                credit_card: { type: 'number' },
              },
              dependencies: {
                credit_card: {
                  properties: {
                    billing_address: { type: 'string' },
                  },
                  required: ['billing_address'],
                },
              },
            };

            const config = formlyJsonschema.toFieldConfig(schema).fieldGroup;
            const hideExpr = config[1].expressions.hide as (field: FormlyFieldConfig) => boolean;
            expect(hideExpr({ model: { credit_card: null } })).toBe(true);
            expect(hideExpr({ model: { credit_card: 121223233 } })).toBe(false);
          });
          it('should display extended schema with oneOf', () => {
            const schema: JSONSchema7 = {
              type: 'object',
              properties: {
                state: { type: 'boolean' },
              },
              dependencies: {
                state: {
                  type: 'object',
                  oneOf: [
                    {
                      properties: {
                        state: { enum: [true] },
                        option1: { type: 'string' },
                      },
                    },
                    {
                      properties: {
                        state: { const: false },
                        option2: { type: 'string' },
                      },
                    },
                  ],
                },
              },
            };

            const [, opt1Field, opt2Field] = formlyJsonschema.toFieldConfig(schema).fieldGroup;
            const opt1HideExpr = opt1Field.expressions.hide as (field: FormlyFieldConfig) => boolean;
            expect(opt1HideExpr({ model: { state: true } })).toBe(false);
            expect(opt1HideExpr({ model: { state: false } })).toBe(true);

            const opt2HideExpr = opt2Field.expressions.hide as (field: FormlyFieldConfig) => boolean;
            expect(opt2HideExpr({ model: { state: true } })).toBe(true);
            expect(opt2HideExpr({ model: { state: false } })).toBe(false);
          });
        });
      });

      describe('if/then/else', () => {
        it('should display conditional fields based on if/then', () => {
          const schema: JSONSchema7 = {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['FLAG_CONTROLLED', 'ENABLED', 'DISABLED'] },
            },
            required: ['status'],
            if: { properties: { status: { const: 'FLAG_CONTROLLED' } } },
            then: {
              properties: {
                flags: { type: 'string' },
              },
              required: ['flags'],
            },
          };

          const config = formlyJsonschema.toFieldConfig(schema);
          expect(config.fieldGroup.length).toBe(2); // status field + conditional group

          const conditionalGroup = config.fieldGroup[1];
          expect(conditionalGroup.fieldGroup).toBeDefined();
          expect(conditionalGroup.fieldGroup.length).toBe(1);
          expect(conditionalGroup.fieldGroup[0].key).toBe('flags');
          expect(conditionalGroup.expressions.hide).toBeDefined();

          const hideExpr = conditionalGroup.expressions.hide as (field: FormlyFieldConfig) => boolean;
          expect(hideExpr({ model: { status: 'FLAG_CONTROLLED' } })).toBe(false);
          expect(hideExpr({ model: { status: 'ENABLED' } })).toBe(true);
          expect(hideExpr({ model: { status: 'DISABLED' } })).toBe(true);
        });

        it('should display conditional fields based on if/else', () => {
          const schema: JSONSchema7 = {
            type: 'object',
            properties: {
              type: { type: 'string', enum: ['A', 'B'] },
            },
            required: ['type'],
            if: { properties: { type: { const: 'A' } } },
            else: {
              properties: {
                optionB: { type: 'string' },
              },
            },
          };

          const config = formlyJsonschema.toFieldConfig(schema);
          expect(config.fieldGroup.length).toBe(2); // type field + conditional group

          const conditionalGroup = config.fieldGroup[1];
          expect(conditionalGroup.fieldGroup).toBeDefined();
          expect(conditionalGroup.fieldGroup.length).toBe(1);
          expect(conditionalGroup.fieldGroup[0].key).toBe('optionB');

          const hideExpr = conditionalGroup.expressions.hide as (field: FormlyFieldConfig) => boolean;
          expect(hideExpr({ model: { type: 'A' } })).toBe(true); // else is hidden when if is true
          expect(hideExpr({ model: { type: 'B' } })).toBe(false); // else is shown when if is false
        });

        it('should handle multiple conditional properties in then', () => {
          const schema: JSONSchema7 = {
            type: 'object',
            properties: {
              enabled: { type: 'boolean' },
            },
            if: { properties: { enabled: { const: true } } },
            then: {
              properties: {
                option1: { type: 'string' },
                option2: { type: 'number' },
              },
              required: ['option1'],
            },
          };

          const config = formlyJsonschema.toFieldConfig(schema);
          const conditionalGroup = config.fieldGroup[1];
          expect(conditionalGroup.fieldGroup.length).toBe(2);
          expect(conditionalGroup.fieldGroup[0].key).toBe('option1');
          expect(conditionalGroup.fieldGroup[1].key).toBe('option2');
        });

        it('should handle if/then/else together (different fields for each branch)', () => {
          const schema: JSONSchema7 = {
            type: 'object',
            properties: {
              street_address: { type: 'string' },
              country: {
                type: 'string',
                default: 'United States of America',
                enum: ['United States of America', 'Canada', 'Other'],
              },
            },
            if: { properties: { country: { const: 'United States of America' } } },
            then: {
              properties: {
                zipcode: { type: 'string', pattern: '[0-9]{5}(-[0-9]{4})?' },
              },
            },
            else: {
              properties: {
                postal_code: { type: 'string', pattern: '[A-Z][0-9][A-Z] [0-9][A-Z][0-9]' },
              },
            },
          };

          const config = formlyJsonschema.toFieldConfig(schema);
          // Should have: street_address, country, then-group, else-group
          expect(config.fieldGroup.length).toBe(4);

          const thenGroup = config.fieldGroup[2];
          expect(thenGroup.fieldGroup).toBeDefined();
          expect(thenGroup.fieldGroup.length).toBe(1);
          expect(thenGroup.fieldGroup[0].key).toBe('zipcode');

          const elseGroup = config.fieldGroup[3];
          expect(elseGroup.fieldGroup).toBeDefined();
          expect(elseGroup.fieldGroup.length).toBe(1);
          expect(elseGroup.fieldGroup[0].key).toBe('postal_code');

          // Test then condition (zipcode shown when USA, hidden otherwise)
          const thenHideExpr = thenGroup.expressions.hide as (field: FormlyFieldConfig) => boolean;
          expect(thenHideExpr({ model: { country: 'United States of America' } })).toBe(false);
          expect(thenHideExpr({ model: { country: 'Canada' } })).toBe(true);
          expect(thenHideExpr({ model: { country: 'Other' } })).toBe(true);

          // Test else condition (postal_code hidden when USA, shown otherwise)
          const elseHideExpr = elseGroup.expressions.hide as (field: FormlyFieldConfig) => boolean;
          expect(elseHideExpr({ model: { country: 'United States of America' } })).toBe(true);
          expect(elseHideExpr({ model: { country: 'Canada' } })).toBe(false);
          expect(elseHideExpr({ model: { country: 'Other' } })).toBe(false);
        });
      });
    });

    // https://json-schema.org/latest/json-schema-validation.html#general
    describe('any instance type validation keywords', () => {
      it('should support type', () => {
        const schema: JSONSchema7 = {
          type: 'string',
        };

        const config = formlyJsonschema.toFieldConfig(schema);
        expect(config.type).toBe(schema.type);
      });

      describe('should support enum type', () => {
        it('should support enum as strig array values', () => {
          const schemaStringEnum: JSONSchema7 = {
            type: 'string',
            enum: ['The', 'Best', 'Forms'],
          };

          const schemaNumberEnum: JSONSchema7 = {
            type: 'number',
            enum: [1, 1.233333, 42, 1234163],
          };

          const schemaIntegerEnum: JSONSchema7 = {
            type: 'integer',
            enum: [1, 2, 3, 4, 5],
          };

          const enumOptions = (schemaEnum: typeof schemaStringEnum.enum) =>
            schemaEnum.map((value) => ({ value, label: value }));

          // labelProp and valueProp should be a function that returns what it is given
          const config = formlyJsonschema.toFieldConfig(schemaStringEnum);
          expect(config.type).toBe('enum');
          expect(config.props.options).toEqual(enumOptions(schemaStringEnum.enum));

          const config2 = formlyJsonschema.toFieldConfig(schemaNumberEnum);
          expect(config2.parsers).toEqual([expect.any(Function)]);
          expect(config2.type).toBe('enum');
          expect(config2.props.options).toEqual(enumOptions(schemaNumberEnum.enum));

          const config3 = formlyJsonschema.toFieldConfig(schemaIntegerEnum);
          expect(config3.parsers).toEqual([expect.any(Function)]);
          expect(config3.type).toBe('enum');
          expect(config3.props.options).toEqual(enumOptions(schemaIntegerEnum.enum));
        });

        // https://github.com/json-schema-org/json-schema-spec/issues/57#issuecomment-247861695
        describe('enum as oneOf/anyOf structure', () => {
          it('should support enum as oneOf/const structure', () => {
            const schema: JSONSchema7 = {
              type: 'number',
              oneOf: [
                { title: '1', const: 1 },
                { title: '2', const: 2, readOnly: true },
              ],
            };

            const {
              type,
              props: { options },
            } = formlyJsonschema.toFieldConfig(schema);

            expect(type).toEqual('enum');

            expect(options).toEqual([
              { label: '1', value: 1 },
              { label: '2', value: 2, disabled: true },
            ]);
          });

          it('should support enum as oneOf/enum structure', () => {
            const schema: JSONSchema7 = {
              type: 'number',
              oneOf: [
                { title: '1', enum: [1] },
                { title: '2', enum: [2] },
              ],
            };

            const {
              type,
              props: { options },
            } = formlyJsonschema.toFieldConfig(schema);

            expect(type).toEqual('enum');
            expect(options).toEqual([
              { label: '1', value: 1 },
              { label: '2', value: 2 },
            ]);
          });

          it('should support enum as anyOf structure', () => {
            const schema: JSONSchema7 = {
              type: 'number',
              anyOf: [
                { title: '1', enum: [1] },
                { title: '2', enum: [2] },
              ],
            };

            const {
              type,
              props: { options },
            } = formlyJsonschema.toFieldConfig(schema);

            expect(type).toEqual('enum');
            expect(options).toEqual([
              { label: '1', value: 1 },
              { label: '2', value: 2 },
            ]);
          });
        });

        describe('enum as uniqueItems & array structure', () => {
          it('with simple enum item schema definition', () => {
            const numSchema: JSONSchema7 = {
              type: 'array',
              uniqueItems: true,
              items: {
                type: 'string',
                enum: ['The', 'Best', 'Forms'],
              },
            };
            const { type, validators, props } = formlyJsonschema.toFieldConfig(numSchema);

            expect(type).toEqual('enum');
            expect(props.multiple).toBe(true);
            expect(validators.uniqueItems).toBeDefined();
          });

          it('with nested item schema definition', () => {
            const numSchema: JSONSchema7 = {
              definitions: {
                foo: {
                  type: 'string',
                  oneOf: [
                    { title: '1', const: 1 },
                    { title: '2', const: 2 },
                  ],
                },
              },
              type: 'array',
              uniqueItems: true,
              items: { $ref: '#/definitions/foo' },
            };

            const { type, props } = formlyJsonschema.toFieldConfig(numSchema);
            expect(type).toEqual('enum');
            expect(props.multiple).toBe(true);
          });
        });

        it('should add enum validator', () => {
          const schema: JSONSchema7 = {
            type: 'integer',
            enum: [1, 2, 3],
          };
          const config = formlyJsonschema.toFieldConfig(schema);

          const enumValidators = config.validators.enum;
          expect(enumValidators).toBeDefined();
          expect(enumValidators(new FormControl(4))).toBe(false);
          expect(enumValidators(new FormControl(5))).toBe(false);
          expect(enumValidators(new FormControl(1))).toBe(true);
        });
      });

      it('should support const as hidden', () => {
        const schema: JSONSchema7 = { const: 'const' };
        const { type, defaultValue, validators } = formlyJsonschema.toFieldConfig(schema);
        expect(type).toBeUndefined();
        expect(defaultValue).toEqual('const');
        expect(validators).toBeDefined();
      });

      it('should support const as type', () => {
        const schema: JSONSchema7 = {
          type: 'string',
          const: 'const',
        };
        const {
          type,
          defaultValue,
          validators: { const: constValidator },
        } = formlyJsonschema.toFieldConfig(schema);

        expect(type).toEqual('string');
        expect(defaultValue).toBeUndefined();

        expect(constValidator).toBeDefined();
        expect(constValidator(new FormControl(null))).toBe(false);
        expect(constValidator(new FormControl(4))).toBe(false);
        expect(constValidator(new FormControl('const'))).toBe(true);
      });
    });

    // https://json-schema.org/latest/json-schema-validation.html#rfc.section.9
    describe('Schema Re-Use With "definitions"', () => {
      it('should resolve a schema definition', () => {
        const schema: JSONSchema7 = {
          definitions: {
            address: { type: 'string' },
          },
          type: 'object',
          properties: {
            billing_address: { $ref: '#/definitions/address' },
          },
        };

        const config = formlyJsonschema.toFieldConfig(schema);
        expect(config.fieldGroup[0]).toEqual({
          key: 'billing_address',
          type: 'string',
          defaultValue: undefined,
          props: emmptyFieldProps,
          templateOptions: emmptyFieldProps,
          parsers: [expect.any(Function)],
          validators: expectTypeValidator(['string']),
        });
      });

      it('should use the locally defined annotations', () => {
        const schema: JSONSchema7 = {
          definitions: {
            address: {
              type: 'string',
              title: 'Address',
              description: 'default address',
              default: 'Foo',
            },
          },
          type: 'object',
          properties: {
            billing_address: {
              $ref: '#/definitions/address',
              title: 'Billing address',
              description: 'default billing address',
              default: 'bar',
            },
          },
        };

        const config = formlyJsonschema.toFieldConfig(schema);
        const addressField = config.fieldGroup[0];
        expect(addressField.props.label).toEqual('Billing address');
        expect(addressField.props.description).toEqual('default billing address');
        expect(addressField.defaultValue).toEqual('bar');
      });

      it('should use the locally widget keyword', () => {
        const schema: JSONSchema7 = {
          definitions: {
            address: {
              type: 'string',
              title: 'Address',
            },
          },
          type: 'object',
          properties: {
            billing_address: {
              $ref: '#/definitions/address',
              widget: {
                formlyConfig: {
                  props: {
                    label: 'Billing address',
                  },
                },
              },
            },
          },
        } as JSONSchema7;

        const config = formlyJsonschema.toFieldConfig(schema);
        const addressField = config.fieldGroup[0];
        expect(addressField.props.label).toEqual('Billing address');
      });

      it('should resolve a nested schema definition', () => {
        const schema: JSONSchema7 = {
          definitions: {
            address1: { $ref: '#/definitions/address2', title: 'address1' },
            address2: { type: 'string', title: 'address2' },
          },
          type: 'object',
          properties: {
            address: { $ref: '#/definitions/address1' },
          },
        };

        const config = formlyJsonschema.toFieldConfig(schema);
        expect(config.fieldGroup[0]).toEqual({
          key: 'address',
          type: 'string',
          defaultValue: undefined,
          parsers: [expect.any(Function)],
          validators: expectTypeValidator(['string']),
          props: {
            ...emmptyFieldProps,
            label: 'address1',
          },
          templateOptions: {
            ...emmptyFieldProps,
            label: 'address1',
          },
        });
      });

      it('should resolve a recusive schema definition', () => {
        const schema: JSONSchema7 = {
          definitions: {
            person: {
              type: 'array',
              items: { $ref: '#/definitions/person' },
            },
          },

          type: 'object',

          properties: {
            person: { $ref: '#/definitions/person' },
          },
        };

        const config = formlyJsonschema.toFieldConfig(schema).fieldGroup[0];

        const expectedConfig: FormlyFieldConfig = {
          type: 'array',
          defaultValue: [],
          props: { ...emmptyFieldProps },
          templateOptions: { ...emmptyFieldProps },
          fieldArray: expect.any(Function),
          validators: expectTypeValidator(['array']),
        };

        const childLevel1 = getFieldArrayChild(config);
        expect(childLevel1).toEqual(expectedConfig);

        const childLevel2 = getFieldArrayChild(childLevel1);
        expect(childLevel2).toEqual(expectedConfig);

        const childLevel3 = getFieldArrayChild(childLevel2);
        expect(childLevel3).toEqual(expectedConfig);
      });
    });

    // https://json-schema.org/latest/json-schema-validation.html#rfc.section.6.7
    describe('Schema allOf support', () => {
      it('should merge allOf array into single object', () => {
        const { field } = renderComponent({
          schema: {
            definitions: {
              address: {
                type: 'object',
                properties: {
                  street_address: { type: 'string' },
                  city: { type: 'string' },
                  state: { type: 'string' },
                },
                required: ['street_address', 'city', 'state'],
              },
            },
            type: 'object',
            required: ['billing_address'],
            properties: {
              billing_address: {
                allOf: [
                  { $ref: '#/definitions/address' },
                  {
                    properties: {
                      type: { enum: ['residential', 'business'] },
                    },
                  },
                ],
              },
            },
          },
        });
        const expected = field.fieldGroup[0].fieldGroup.map(({ key, type, props: { required } }) => ({
          key,
          type,
          required,
        }));
        expect(expected).toEqual([
          { key: 'street_address', type: 'string', required: true },
          { key: 'city', type: 'string', required: true },
          { key: 'state', type: 'string', required: true },
          { key: 'type', type: 'enum', required: undefined },
        ]);
      });

      it('should handle nested allOf', () => {
        const { field } = renderComponent({
          schema: {
            definitions: {
              baseAddress: {
                type: 'object',
                properties: {
                  street_address: { type: 'string' },
                  city: { type: 'string' },
                  state: { type: 'string' },
                },
                required: ['street_address', 'city', 'state'],
              },
              mailingAddress: {
                allOf: [
                  { $ref: '#/definitions/baseAddress' },
                  {
                    properties: {
                      country: { type: 'string' },
                    },
                  },
                ],
              },
            },
            type: 'object',
            required: ['billing_address'],
            properties: {
              billing_address: {
                allOf: [
                  { $ref: '#/definitions/mailingAddress' },
                  {
                    properties: {
                      type: { enum: ['residential', 'business'] },
                    },
                  },
                ],
              },
            },
          },
        });
        const expected = field.fieldGroup[0].fieldGroup.map(({ key, type, props: { required } }) => ({
          key,
          type,
          required,
        }));
        expect(expected).toEqual([
          { key: 'street_address', type: 'string', required: true },
          { key: 'city', type: 'string', required: true },
          { key: 'state', type: 'string', required: true },
          { key: 'country', type: 'string', required: undefined },
          { key: 'type', type: 'enum', required: undefined },
        ]);
      });

      it('should merge required fields', () => {
        const schema: JSONSchema7 = {
          allOf: [
            {
              properties: { firstname: { type: 'string' } },
              required: ['firstname'],
            },
            {
              properties: { lastname: { type: 'string' } },
              required: ['lastname'],
            },
          ],
        };
        const { fieldGroup } = formlyJsonschema.toFieldConfig(schema);
        const expected = fieldGroup.map(({ key, expressions }) => ({
          key,
          required: !!expressions['props.required'],
        }));
        expect(expected).toEqual([
          { key: 'firstname', required: true },
          { key: 'lastname', required: true },
        ]);
      });

      it('should merge allOf with base schema', () => {
        const { field } = renderComponent({
          schema: {
            properties: { firstname: { type: 'string' } },
            required: ['firstname'],
            allOf: [
              {
                properties: { familyname: { type: 'string' } },
                required: ['familyname'],
              },
              {
                properties: { lastname: { type: 'string' } },
                required: ['lastname'],
              },
            ],
          },
        });
        const expected = field.fieldGroup.map(({ key, props: { required } }) => ({ key, required }));
        expect(expected).toEqual([
          { key: 'firstname', required: true },
          { key: 'familyname', required: true },
          { key: 'lastname', required: true },
        ]);
      });

      describe('merges conflict', () => {
        it('uniqueItems', () => {
          const schema: JSONSchema7 = {
            type: 'array',
            allOf: [{ uniqueItems: false }, { uniqueItems: true }],
          };
          const { props } = formlyJsonschema.toFieldConfig(schema);
          expect(props.uniqueItems).toBe(true);
        });

        it('minLength', () => {
          const schema: JSONSchema7 = {
            type: 'string',
            allOf: [{ minLength: 10 }, { minLength: 100 }],
          };
          const { props } = formlyJsonschema.toFieldConfig(schema);
          expect(props.minLength).toEqual(100);
        });

        it('maxLength', () => {
          const schema: JSONSchema7 = {
            type: 'string',
            allOf: [{ maxLength: 10 }, { maxLength: 100 }],
          };
          const { props } = formlyJsonschema.toFieldConfig(schema);
          expect(props.maxLength).toEqual(10);
        });
      });
    });

    describe('Multi-Schema (oneOf, anyOf) support', () => {
      let schema: JSONSchema7;

      it.each(['oneOf', 'anyOf'])('should mark the form dirty when the user switches %s branches', (mode) => {
        TestBed.overrideTemplate(
          FormlyFieldInput,
          `
            @if (props.options) {
              <select [formControl]="formControl" [formlyAttributes]="field" ${mode === 'anyOf' ? 'multiple' : ''}>
                @for (option of props.options; track option.value) {
                  <option [ngValue]="option.value">{{ option.label }}</option>
                }
              </select>
            } @else {
              <input [formControl]="formControl" [formlyAttributes]="field" />
            }
          `,
        );
        const { field, query, detectChanges } = renderComponent({
          schema: {
            type: 'object',
            properties: {
              output: {
                [mode]: [
                  {
                    title: 'HTTP',
                    type: 'object',
                    properties: { url: { type: 'string', default: 'https://example.test' } },
                  },
                  {
                    title: 'File',
                    type: 'object',
                    properties: { path: { type: 'string', default: '/var/log/job.log' } },
                  },
                ],
              },
            },
          },
        });
        const output = field.fieldGroup[0];
        const selector = output.fieldGroup[0].fieldGroup[0];
        const form = field.formControl;
        const select = query<HTMLSelectElement>('select').nativeElement;

        expect(field.model).toEqual({ output: { url: 'https://example.test' } });
        expect(form.pristine).toBe(true);

        select.options[0].selected = false;
        select.options[1].selected = true;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        detectChanges();

        expect(field.model).toEqual({ output: { path: '/var/log/job.log' } });
        expect(selector.formControl.dirty).toBe(true);
        expect(output.formControl.dirty).toBe(true);
        expect(form.dirty).toBe(true);

        field.options.resetModel();
        detectChanges();

        expect(field.model).toEqual({ output: { url: 'https://example.test' } });
        expect(output.formControl.pristine).toBe(true);
        expect(form.pristine).toBe(true);

        selector.formControl.setValue(mode === 'oneOf' ? 1 : [1]);
        detectChanges();

        expect(field.model).toEqual({ output: { path: '/var/log/job.log' } });
        expect(form.pristine).toBe(true);

        select.options[1].selected = false;
        select.options[0].selected = true;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        detectChanges();

        expect(field.model).toEqual({ output: { url: 'https://example.test' } });
        expect(output.formControl.dirty).toBe(true);
        expect(form.dirty).toBe(true);
      });

      describe('oneOf', () => {
        beforeEach(() => {
          schema = {
            type: 'object',
            oneOf: [
              {
                properties: { foo: { type: 'string' } },
                required: ['foo'],
              },
              { properties: { bar: { type: 'string' } } },
            ],
          };
        });

        it('should render multischema type when oneOf is present', () => {
          const {
            fieldGroup: [{ type: oneOfType }],
          } = formlyJsonschema.toFieldConfig(schema);
          expect(oneOfType).toEqual('multischema');
        });

        it('should render the valid oneOf field on first render', () => {
          const { field } = renderComponent({ schema });
          const [
            ,
            {
              fieldGroup: [fooField, barField],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(fooField.hide).toBe(true);
          expect(barField.hide).toBe(false);
        });

        it('should render the valid oneOf field when properties have the same name', () => {
          const { field } = renderComponent({
            model: { foo: 2 },
            schema: {
              type: 'object',
              oneOf: [
                { properties: { foo: { const: 1 } }, title: 'foo1' },
                { properties: { foo: { const: 2 } }, title: 'foo2' },
              ],
            },
          });
          const [
            ,
            {
              fieldGroup: [foo1Field, foo2Field],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(foo1Field.hide).toBe(true);
          expect(foo2Field.hide).toBe(false);
        });

        it('should not share the same formControl when a prop is duplicated in oneOf', () => {
          const { field } = renderComponent({
            model: { foo: 2 },
            schema: {
              type: 'object',
              oneOf: [{ properties: { foo: { const: 1 } } }, { properties: { foo: { type: 'object' } } }],
            },
          });

          const [
            ,
            {
              fieldGroup: [foo1Field, foo2Field],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(foo1Field.fieldGroup[0].formControl).not.toEqual(foo2Field.fieldGroup[0].formControl);
          expect(field.model).toEqual({ foo: 2 });
        });

        it('should render the selected oneOf field', () => {
          const { field, detectChanges } = renderComponent({
            model: { foo: 'test' },
            schema,
          });

          const [
            enumField,
            {
              fieldGroup: [fooField, barField],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(fooField.hide).toBe(false);
          expect(barField.hide).toBe(true);

          enumField.formControl.setValue(1);
          detectChanges();

          expect(field.model).toEqual({});
          expect(fooField.hide).toBe(true);
          expect(barField.hide).toBe(false);
        });

        it('should support oneOf within array', () => {
          const { field } = renderComponent({
            model: [{ foo: 2 }],
            schema: {
              type: 'array',
              items: {
                type: 'object',
                oneOf: [{ properties: { foo: { const: 1 } } }, { properties: { foo: { const: 2 } } }],
              },
            },
          });

          const [
            ,
            {
              fieldGroup: [foo1Field, foo2Field],
            },
          ] = field.fieldGroup[0].fieldGroup[0].fieldGroup;

          expect(foo1Field.hide).toBe(true);
          expect(foo2Field.hide).toBe(false);
        });

        // https://github.com/ngx-formly/ngx-formly/issues/3805
        it('should support oneOf within array (validate the second item)', () => {
          const { field } = renderComponent({
            model: ['n', 'Heading 2'],
            schema: {
              type: 'array',
              items: {
                oneOf: [{ enum: ['Heading 1', 'Heading 2'] }, { type: 'string' }],
              },
            },
          });

          const [
            ,
            {
              fieldGroup: [field1, field2],
            },
          ] = field.fieldGroup[1].fieldGroup[0].fieldGroup;

          expect(field1.hide).toBe(false);
          expect(field2.hide).toBe(true);
        });

        it('should support oneOf with array mixed type', () => {
          const { field } = renderComponent({
            model: [{ foo: [2] }],
            schema: {
              type: 'array',
              items: {
                oneOf: [
                  { type: 'string' },
                  {
                    type: 'array',
                    items: { type: 'string' },
                  },
                ],
              },
            },
          });

          const [
            ,
            {
              fieldGroup: [foo1Field, foo2Field],
            },
          ] = field.fieldGroup[0].fieldGroup[0].fieldGroup;

          expect(foo1Field.hide).toBe(true);
          expect(foo2Field.hide).toBe(false);
        });

        it('should support oneOf for a non-object type', () => {
          const { field } = renderComponent({
            model: { foo: 2 },
            schema: {
              type: 'object',
              properties: {
                foo: {
                  oneOf: [{ type: 'string' }, { type: 'integer' }],
                },
              },
            },
          });

          const [
            ,
            {
              fieldGroup: [foo1Field, foo2Field],
            },
          ] = field.fieldGroup[0].fieldGroup[0].fieldGroup;
          expect(foo1Field.hide).toBe(true);
          expect(foo2Field.hide).toBe(false);
        });

        it('should support oneOf using mixed type', () => {
          const { field } = renderComponent({
            model: { foo: [] },
            schema: {
              type: 'object',
              oneOf: [{ properties: { foo: { type: 'object' } } }, { properties: { foo: { type: 'array' } } }],
            },
          });

          const [
            ,
            {
              fieldGroup: [foo1Field, foo2Field],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(foo1Field.hide).toBeTruthy();
          expect(foo2Field.hide).toBeFalsy();
        });

        it('should support oneOf for a non-object type', () => {
          const { field } = renderComponent({
            model: { foo: 2 },
            schema: {
              type: 'object',
              properties: {
                foo: {
                  oneOf: [{ type: 'string' }, { type: 'integer' }],
                },
              },
            },
          });

          const [
            ,
            {
              fieldGroup: [foo1Field, foo2Field],
            },
          ] = field.fieldGroup[0].fieldGroup[0].fieldGroup;
          expect(foo1Field.hide).toBeTruthy();
          expect(foo2Field.hide).toBeFalsy();
        });

        it('should support nested oneOf', () => {
          const { field } = renderComponent({
            model: { foo: 2 },
            schema: {
              type: 'object',
              oneOf: [
                {
                  type: 'object',
                  oneOf: [{ properties: { foo: { const: 1 } } }, { properties: { foo: { const: 2 } } }],
                },
                { properties: { foo: { const: 3 } } },
              ],
            },
          });

          const [
            ,
            {
              fieldGroup: [foo1Field, foo2Field],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(foo1Field.hide).toBe(false);
          expect(foo2Field.hide).toBe(true);
          expect(field.model).toEqual({ foo: 2 });
        });

        it('should support recursive oneOf schema branches', () => {
          const { field, detectChanges } = renderComponent({
            schema: {
              definitions: {
                predicate: {
                  oneOf: [
                    {
                      title: 'Equals',
                      type: 'object',
                      properties: {
                        value: { type: 'string' },
                      },
                    },
                    {
                      title: 'Not',
                      type: 'object',
                      properties: {
                        predicate: { $ref: '#/definitions/predicate' },
                      },
                    },
                  ],
                },
              },
              type: 'object',
              properties: {
                condition: { $ref: '#/definitions/predicate' },
              },
            },
          });

          const [
            conditionSelector,
            {
              fieldGroup: [, notField],
            },
          ] = field.fieldGroup[0].fieldGroup[0].fieldGroup;

          conditionSelector.formControl.setValue(1);
          detectChanges();

          expect(notField.hide).toBe(false);
          expect(notField.fieldGroup[0].fieldGroup[0].type).toBe('multischema');
        });

        it('should not take account of default value for the selected oneOf', () => {
          const { field } = renderComponent({
            schema: {
              type: 'object',
              oneOf: [
                { properties: { foo: { type: 'string' } }, required: ['foo'] },
                { properties: { bar: { type: 'string', default: 'bar' } }, required: ['bar'] },
              ],
            },
          });

          const [
            ,
            {
              fieldGroup: [fooField, barField],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(fooField.hide).toBe(false);
          expect(barField.hide).toBe(true);
        });

        it('should take account of default value', () => {
          const { field, fixture, detectChanges } = renderComponent({
            schema: {
              type: 'object',
              oneOf: [
                { properties: { foo: { type: 'string', default: 'foo' } } },
                { properties: { bar: { type: 'string', default: 'bar' } } },
              ],
            },
          });
          const [
            enumField,
            {
              fieldGroup: [fooField, barField],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(fooField.hide).toBe(false);
          expect(barField.hide).toBe(true);
          expect(field.model).toEqual({ foo: 'foo' });

          fixture.componentInstance.model = {};
          detectChanges();

          expect(enumField.formControl.value).toBe(0);
          expect(field.model).toEqual({ foo: 'foo' });
          expect(field.formControl.value).toEqual({ foo: 'foo' });
          expect(field.formControl.get('bar')).toBeNull();

          enumField.formControl.setValue(1);
          detectChanges();

          expect(fooField.hide).toBe(true);
          expect(barField.hide).toBe(false);
          expect(field.model).toEqual({ bar: 'bar' });
        });

        it('should set default value on change', () => {
          const { field, detectChanges } = renderComponent({
            model: { bar: 'test' },
            schema: {
              type: 'object',
              oneOf: [
                { properties: { foo: { type: 'string', default: 'foo' } } },
                { properties: { bar: { type: 'string', default: 'bar' } } },
              ],
            },
          });
          const [
            enumField,
            {
              fieldGroup: [fooField, barField],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(fooField.hide).toBe(true);
          expect(barField.hide).toBe(false);
          expect(field.model).toEqual({ bar: 'test' });

          enumField.formControl.setValue(0);
          detectChanges();
          expect(field.model).toEqual({ foo: 'foo' });

          enumField.formControl.setValue(1);
          detectChanges();
          expect(field.model).toEqual({ bar: 'bar' });
        });

        it('should render the selected oneOf field (with more matched fields)', () => {
          const { field } = renderComponent({
            model: { foo1: 'test', bar: 'test' },
            schema: {
              type: 'object',
              oneOf: [
                { properties: { foo1: { type: 'string' } } },
                {
                  properties: {
                    foo1: { type: 'string' },
                    bar: { type: 'string' },
                  },
                },
              ],
            },
          });
          const [
            ,
            {
              fieldGroup: [f1, f2],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(f1.hide).toBe(true);
          expect(f2.hide).toBe(false);
        });

        it('should render the selected oneOf field (empty array object)', () => {
          const { field } = renderComponent({
            model: { bar: [] },
            schema: {
              type: 'object',
              oneOf: [
                { properties: { foo1: { type: 'string' } } },
                {
                  properties: {
                    bar: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                  },
                },
              ],
            },
          });
          const [
            ,
            {
              fieldGroup: [f1, f2],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(f1.hide).toBeTruthy();
          expect(f2.hide).toBeFalsy();
        });

        it('should not select oneOf readOnly option', () => {
          const { field } = renderComponent({
            schema: {
              type: 'object',
              anyOf: [
                {
                  properties: { foo: { type: 'string' } },
                  readOnly: true,
                },
                { properties: { bar: { type: 'string' } } },
              ],
            },
          });

          const [
            ,
            {
              fieldGroup: [f1, f2],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(f1.props.disabled).toBe(true);
          expect(f1.hide).toBe(true);
          expect(f2.hide).toBe(false);
        });

        it('should select oneOf readOnly option when model is set', () => {
          const { field } = renderComponent({
            model: { foo: 'test' },
            schema: {
              type: 'object',
              anyOf: [
                {
                  properties: { foo: { type: 'string' } },
                  readOnly: true,
                },
                { properties: { bar: { type: 'string' } } },
              ],
            },
          });

          const [
            ,
            {
              fieldGroup: [f1, f2],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(f1.props.disabled).toBe(true);
          expect(f1.hide).toBe(false);
          expect(f2.hide).toBe(true);
        });

        it('should take account of model change after build', () => {
          const { field, fixture } = renderComponent({
            model: { bar: 'test' },
            schema,
          });

          const [
            ,
            {
              fieldGroup: [fooField, barField],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(fooField.hide).toBeTruthy();
          expect(barField.hide).toBeFalsy();

          fixture.componentInstance['model'] = { foo: 'test' };
          fixture.detectChanges();

          expect(fooField.hide).toBeFalsy();
          expect(barField.hide).toBeTruthy();
        });
      });

      describe('anyOf', () => {
        beforeEach(() => {
          schema = {
            type: 'object',
            anyOf: [
              {
                properties: { foo: { type: 'string' } },
                required: ['foo'],
              },
              { properties: { bar: { type: 'string' } } },
            ],
          };
        });

        it('should render multischema type when anyOf is present', () => {
          const {
            fieldGroup: [{ type: anyOfType }],
          } = formlyJsonschema.toFieldConfig(schema);
          expect(anyOfType).toEqual('multischema');
        });

        it('should render the valid anyOf field on first render', () => {
          const { field } = renderComponent({ schema });
          const [
            ,
            {
              fieldGroup: [fooField, barField],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(fooField.hide).toBe(true);
          expect(barField.hide).toBe(false);
        });

        it('should render the filled anyOf field on first render (matched one anyOf schema)', () => {
          const { field } = renderComponent({
            model: { bar: 'bar' },
            schema: {
              type: 'object',
              anyOf: [
                { properties: { foo: { type: 'string', default: 'foo' } } },
                { properties: { bar: { type: 'string' } } },
              ],
            },
          });

          const [
            ,
            {
              fieldGroup: [fooField, barField],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(fooField.hide).toBe(true);
          expect(barField.hide).toBe(false);
        });

        it('should render the filled anyOf field on first render (matched multi anyOf schema)', () => {
          const { field } = renderComponent({
            model: { bar: 'bar', foo: 'test' },
            schema: {
              type: 'object',
              anyOf: [
                { properties: { foo: { type: 'string', default: 'foo' } } },
                { properties: { bar: { type: 'string' } } },
              ],
            },
          });

          const [
            ,
            {
              fieldGroup: [fooField, barField],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(fooField.hide).toBe(false);
          expect(barField.hide).toBe(false);
        });

        it('should render the selected anyOf field', () => {
          const { field, detectChanges } = renderComponent({ schema, model: { foo: 'test' } });
          const [
            enumField,
            {
              fieldGroup: [fooField, barField],
            },
          ] = field.fieldGroup[0].fieldGroup;

          expect(fooField.hide).toBe(false);
          expect(barField.hide).toBe(true);

          enumField.formControl.setValue([1]);
          detectChanges();

          expect(field.model).toEqual({});
          expect(fooField.hide).toBe(true);
          expect(barField.hide).toBe(false);
        });

        it('should reset the unselected anyOf field with default value', () => {
          const { field, detectChanges } = renderComponent({
            schema: {
              type: 'object',
              anyOf: [
                { properties: { foo: { type: 'string', default: 'foo' } } },
                { properties: { bar: { type: 'string', default: 'bar' } } },
              ],
            },
          });

          expect(field.model).toEqual({ foo: 'foo' });

          const [enumField] = field.fieldGroup[0].fieldGroup;
          enumField.formControl.setValue([1]);
          detectChanges();

          expect(field.model).toEqual({ bar: 'bar' });
        });

        it('should reset the unselected anyOf field (same key)', () => {
          const { field, detectChanges } = renderComponent({
            schema: {
              type: 'object',
              anyOf: [
                { properties: { foo: { type: 'string', default: 'foo' } } },
                { properties: { foo: { type: 'string', default: 'bar' } } },
              ],
            },
          });

          expect(field.model).toEqual({ foo: 'foo' });

          const [enumField] = field.fieldGroup[0].fieldGroup;
          enumField.formControl.setValue([1]);
          detectChanges();

          expect(field.model).toEqual({ foo: 'bar' });
        });

        it('should support anyOf using mixed type', () => {
          const { field } = renderComponent({
            model: { foo: [] },
            schema: {
              type: 'object',
              properties: {
                foo: {
                  anyOf: [{ type: 'object' }, { type: 'array' }],
                },
              },
            },
          });

          const [
            ,
            {
              fieldGroup: [foo1Field, foo2Field],
            },
          ] = field.fieldGroup[0].fieldGroup[0].fieldGroup;

          expect(foo1Field.hide).toBeTruthy();
          expect(foo2Field.hide).toBeFalsy();
        });
      });
    });

    // TODO: discuss support of writeOnly. Note: this may not be needed.
    // TODO: discuss support of examples. By spec, default can be used in its place.
    // https://json-schema.org/latest/json-schema-validation.html#rfc.section.10
    describe('schema annotations', () => {
      it('should support schema annotations', () => {
        const schema: JSONSchema7 = {
          title: 'Test title',
          description: 'Test description',
          readOnly: true,
          default: 'Super Heroic Forms Generator',
          type: 'string',
        };
        const { defaultValue, props } = formlyJsonschema.toFieldConfig(schema);
        expect(props.label).toBe(schema.title);
        expect(defaultValue).toBe(schema.default);
        expect(props.description).toBe(schema.description);
        expect(props.readonly).toBe(schema.readOnly);
        expect(props.disabled).toBe(schema.readOnly);
      });
    });
  });

  describe('widget formlyConfig options merging', () => {
    it('should merge a formlyConfig object specified in the widget property into the formly config', () => {
      const schema: JSONSchema7 = JSON.parse(`{
        "type": "integer",
        "widget": {
          "formlyConfig": {
            "props": {
              "label": "Age"
            }
          }
        }
      }`);

      const { props } = formlyJsonschema.toFieldConfig(schema);
      expect(props.label).toBe('Age');
    });

    it('should handle legacy templateOptions on merge', () => {
      const schema: JSONSchema7 = JSON.parse(`{
        "type": "integer",
        "widget": {
          "formlyConfig": {
            "templateOptions": {
              "label": "Age"
            }
          }
        }
      }`);

      const { props } = formlyJsonschema.toFieldConfig(schema);
      expect(props.label).toBe('Age');
    });

    it('should override properties that have already been set', () => {
      const schema: JSONSchema7 = JSON.parse(`{
        "type": "integer",
        "title": "Person Age",
        "widget": {
          "formlyConfig": {
            "props": {
              "label": "Age"
            }
          }
        }
      }`);

      const { props } = formlyJsonschema.toFieldConfig(schema);

      expect(props.label).toBe('Age');
    });
    it('should be possible to set the key via formlyConfig', () => {
      const schema: JSONSchema7 = JSON.parse(`{
        "title": "Custom model Key",
        "type": "object",
        "properties": {
          "withkey": {
            "type": "string",
            "title": "With Key",
            "widget": {
              "formlyConfig": {
                "key": "custom.key.path"
              }
            }
          },
          "withNumericKey": {
            "type": "string",
            "title": "With Key",
            "widget": {
              "formlyConfig": {
                "key": 0
              }
            }
          },
          "withArrayKey": {
            "type": "string",
            "title": "With Key",
            "widget": {
              "formlyConfig": {
                "key": []
              }
            }
          },
          "withoutKey": {
            "type": "string",
            "title": "Without key"
          },
          "alsoWithoutKey": {
            "type": "string",
            "title": "Also without key",
            "widget": {
              "formlyConfig": {
                "props": {
                  "type": "date"
                }
              }
            }
          }
        }
      }`);
      const fields = formlyJsonschema.toFieldConfig(schema);
      expect(fields.fieldGroup).toBeDefined();
      const fg = fields.fieldGroup;
      expect(fg.length).toEqual(5);
      expect(fg[0].key).toEqual('custom.key.path');
      expect(fg[1].key).toEqual(0);
      expect(fg[2].key).toEqual([]);
      // Check the falsy path also
      expect(fg[3].key).toEqual('withoutKey');
      expect(fg[4].key).toEqual('alsoWithoutKey');
    });
  });

  describe('FormlyJsonSchemaOptions map function', () => {
    it('should allow to pass in a "map" function to further customize the mapping', () => {
      const schema: JSONSchema7 = JSON.parse(`{
        "type": "integer",
        "title": "Person Age",
        "widget": {
          "formlyConfig": {
            "props": {
              "label": "Age"
            }
          }
        }
      }`);

      const { props } = formlyJsonschema.toFieldConfig(schema, {
        map: (field: FormlyFieldConfig) => {
          // not a very real-world mapping scenario 😊
          if (field.type === 'integer') {
            field.props.label = 'my custom label';
          }

          return field;
        },
      });

      expect(props.label).toBe('my custom label');
    });

    it('should not crash when props are not defined', () => {
      const schema: JSONSchema7 = JSON.parse(`{
        "title": "Oggetto P1",
        "type": "object",
        "properties": {
          "space1": {
            "type": "string",
            "title": "space1",
            "widget": {
                "formlyConfig": {
                    "type": "__space__",
                    "className": "flex-6-3"
                }
            }
          }
        }
      }`);

      const field = formlyJsonschema.toFieldConfig(schema, {
        map: (field: FormlyFieldConfig) => {
          if (field.type === '__space__') {
            // redefine the field
            field = {
              template: `<div class="space"></div>`,
            };
          }

          return field;
        },
      });

      expect(field).toBeDefined();
    });
  });

  describe('FormlyJsonSchemaOptions map data', () => {
    it.each([
      { type: 'number', nullable: true },
      { type: 'integer', nullable: true },
      { type: 'number', nullable: false },
      { type: 'integer', nullable: false },
    ] as const)('should clear a native $type input with nullable=$nullable', ({ type, nullable }) => {
      TestBed.overrideTemplate(
        FormlyFieldInput,
        '<input type="number" [formControl]="formControl" [formlyAttributes]="field" />',
      );
      const { field, query } = renderComponent({
        schema: { type: 'object', properties: { value: { type: nullable ? [type, 'null'] : type } } },
        model: { value: 12 },
      });
      const input = query<HTMLInputElement>('input[type="number"]').nativeElement;
      const numericField = field.fieldGroup[0];

      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));

      expect(field.model).toStrictEqual(nullable ? { value: null } : {});
      expect(numericField.formControl.value).toBe(nullable ? null : undefined);
      expect(numericField.formControl.valid).toBe(true);

      input.value = '0';
      input.dispatchEvent(new Event('input', { bubbles: true }));

      expect(field.model).toStrictEqual({ value: 0 });
      expect(numericField.formControl.value).toBe(0);
    });

    it.each(['number', 'integer'] as const)('should preserve null when clearing a nullable %s field', (type) => {
      const { field, query } = renderComponent({
        schema: { type: 'object', properties: { value: { type: [type, 'null'] } } },
        model: { value: 12 },
      });
      const input = query<HTMLInputElement>('input').nativeElement;
      const numericField = field.fieldGroup[0];
      const parser = numericField.parsers[0] as (value: string | number | null, f: FormlyFieldConfig) => unknown;

      query('input').triggerEventHandler('input', ɵCustomEvent({ value: '' }));
      expect(field.model).toEqual({ value: null });
      expect(numericField.formControl.value).toBeNull();
      expect(numericField.formControl.valid).toBe(true);
      expect(parser(0, numericField)).toBe(0);
      expect(parser(undefined, numericField)).toBeUndefined();

      const lookup = vi.spyOn(document, 'querySelector').mockReturnValue(input);
      expect(parser(null, numericField)).toBeNull();
      lookup.mockRestore();
    });

    it('should preserve invalid numeric input and clear non-nullable native inputs', () => {
      const { field, query } = renderComponent({ schema: { type: 'number' } });
      const input = query<HTMLInputElement>('input').nativeElement;
      const parser = field.parsers[0] as (value: string | number | null, f: FormlyFieldConfig) => unknown;
      const lookup = vi.spyOn(document, 'querySelector').mockReturnValue(input);

      expect(parser(null, field)).toBeUndefined();
      expect(parser('invalid', field)).toBe('invalid');
      lookup.mockRestore();
    });

    it('should set undefined when number type input is empty', () => {
      const { field, query } = renderComponent({
        schema: { type: 'integer' },
      });

      query('input').triggerEventHandler('input', ɵCustomEvent({ value: 'eeee' }));
      expect(field.formControl.value).toEqual('eeee');

      query('input').triggerEventHandler('input', ɵCustomEvent({ value: '' }));
      expect(field.formControl.value).toEqual(undefined);

      query('input').triggerEventHandler('input', ɵCustomEvent({ value: '2e3' }));
      expect(field.formControl.value).toEqual(2000);
    });

    it('should set non required string to undefined when is empty', () => {
      const { field } = renderComponent({
        schema: { type: 'string' },
      });

      const parser = field.parsers[0] as (value: unknown, field: FormlyFieldConfig) => unknown;

      expect(parser('', field)).toEqual(undefined);
      field.props.required = true;
      expect(parser('', field)).toEqual('');
    });

    it('should set default value for array type items', () => {
      const { field } = renderComponent({
        model: [undefined],
        schema: {
          type: 'array',
          items: { type: 'object' },
        },
      });

      expect(field.fieldGroup[0].defaultValue).toEqual({});
    });
  });
});

@Component({
  selector: 'formly-array-type',
  template: `
    @for (field of field.fieldGroup; track field; let i = $index) {
      <div>
        <formly-group [field]="field"></formly-group>
        <button [id]="'remove-' + i" type="button" (click)="remove(i)">Remove</button>
      </div>
    }
    <button id="add" type="button" (click)="add()">Add</button>
  `,
  standalone: false,
})
class ArrayTypeComponent extends FieldArrayType {}

function getFieldArrayChild(config: FormlyFieldConfig) {
  return (config.fieldArray as (f: FormlyFieldConfig) => FormlyFieldConfig)(config);
}

function expectTypeValidator(schemaType: string[]) {
  return {
    type: {
      schemaType,
      expression: expect.any(Function),
    },
  };
}

function validateType({ validators }: FormlyFieldConfig, value: unknown) {
  return validators.type.expression(new FormControl({ value, disabled: false }));
}
