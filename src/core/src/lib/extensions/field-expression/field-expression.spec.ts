import { Injector } from '@angular/core';
import { FormGroup } from '@angular/forms';
import {
  ConfigOption,
  FormlyFieldConfig,
  FormlyFormBuilder,
  FormlyFormOptions,
  provideFormlyCore,
  withFormlyFieldExpression,
} from '@ngx-formly/core';
import { compileExpression } from '@ngx-formly/core/expressions';
import { createFieldComponent } from '@ngx-formly/core/testing';
import { of } from 'rxjs';
import { onTestFinished } from 'vitest';

function createExpressionBuilder(config: ConfigOption) {
  const injector = Injector.create({ providers: [provideFormlyCore(config), FormlyFormBuilder] });
  onTestFinished(() => injector.destroy());
  return injector.get(FormlyFormBuilder);
}

describe('registered field expression functions', () => {
  afterEach(() => vi.restoreAllMocks());

  it('returns the same label for a standalone rule and a CSP field as the model changes', () => {
    const rule = '`${formState.currency} ${total(Number(model.price), model.quantity ?? 1)}`';
    const functions = { total: (price: number, quantity: number) => price * quantity };
    const label = compileExpression(rule, { functions });
    const model = { price: '5', quantity: 2 };
    const formState = { currency: 'CHF' };
    const field: FormlyFieldConfig = { key: 'amount', expressions: { 'props.label': rule } };
    const builder = createExpressionBuilder(withFormlyFieldExpression({ functions }));
    builder.build({ model, options: { formState }, fieldGroup: [field] });

    expect(label({ model, formState })).toBe('CHF 10');
    expect(field.props.label).toBe(label({ model, formState }));
    model.quantity = 0;
    field.options.checkExpressions(field);
    expect(label({ model, formState })).toBe('CHF 0');
    expect(field.props.label).toBe(label({ model, formState }));
  });

  it('resets the active form with its own functions when two forms share options', () => {
    const first = createExpressionBuilder(withFormlyFieldExpression({ functions: { label: () => 'City' } }));
    const second = createExpressionBuilder(withFormlyFieldExpression({ functions: { label: (id) => 'Town ' + id } }));
    const options: FormlyFormOptions = {};
    const firstRoot = { options, fieldGroup: [] };
    const field: FormlyFieldConfig = { key: 'city', expressions: { 'props.label': 'label(model.id)' } };

    first.build(firstRoot);
    second.build({ options, fieldGroup: [field], model: { id: 1 } });
    expect(field.props.label).toBe('Town 1');
    options.resetModel({ id: 2 });
    expect(field.props.label).toBe('Town 2');
    expect(options.build()).toBe(firstRoot);
  });

  it.each(['root', 'child'])('keeps CSP parsing after shared options rebuild a %s', (target) => {
    const legacy = createExpressionBuilder({});
    const csp = createExpressionBuilder(withFormlyFieldExpression());
    const options: FormlyFormOptions = {};
    const field: FormlyFieldConfig = { key: 'city', expressions: { 'props.label': 'model.name.trim()' } };
    const root = { options, fieldGroup: [field], model: { name: ' Ada ' } };

    legacy.build({ options, fieldGroup: [] });
    csp.build(root);
    expect(field.props.label).toBe('Ada');
    options.build(target === 'root' ? root : field);

    vi.spyOn(console, 'error').mockImplementation(() => {});
    field.expressions['props.label'] = 'model.name.slice(1, 4)';
    expect(() => options.checkExpressions(field)).toThrow('Invalid expression: model.name.slice(1, 4)');
  });

  it('evaluates arguments on demand and updates the JSON field when the model changes', () => {
    const canEdit = vi.fn(
      (role: string, key: string, level: number) => role === 'admin' && key === 'city' && level > 1,
    );
    const { field } = createFieldComponent(
      JSON.parse(`{
        "key": "city",
        "model": { "level": "1" },
        "options": { "formState": { "role": "admin" } },
        "expressions": {
          "props.disabled": "!model.ready || !canEdit(formState.role, field.key, Number(model.level))"
        }
      }`),
      { config: withFormlyFieldExpression({ functions: { canEdit } }) },
    );

    expect(field.props.disabled).toBe(true);
    expect(canEdit).not.toHaveBeenCalled();
    field.model.ready = true;
    field.options.checkExpressions(field);
    expect(canEdit).toHaveBeenCalledWith('admin', 'city', 1);
    expect(field.props.disabled).toBe(true);
    field.model.level = '2';
    field.options.checkExpressions(field);
    expect(field.props.disabled).toBe(false);
  });

  it('keeps the functions configured for each builder, even if the application reuses the options', () => {
    const functions = { label: () => 'City' };
    const first = createExpressionBuilder(withFormlyFieldExpression({ functions }));
    functions.label = () => 'Town';
    const second = createExpressionBuilder(withFormlyFieldExpression({ functions }));

    const label = (builder: FormlyFormBuilder) => {
      const field: FormlyFieldConfig = { key: 'city', expressions: { 'props.label': 'label()' } };
      builder.build({ model: {}, fieldGroup: [field] });
      return field.props.label;
    };
    expect(label(first)).toBe('City');
    expect(label(second)).toBe('Town');
  });

  it('uses the current configuration for a reused field and later expression edits', () => {
    const first = createExpressionBuilder(withFormlyFieldExpression({ functions: { label: () => 'City' } }));
    const second = createExpressionBuilder(withFormlyFieldExpression({ functions: { label: () => 'Town' } }));
    const unregistered = createExpressionBuilder(withFormlyFieldExpression());
    const field: FormlyFieldConfig = { key: 'city', expressions: { 'props.label': 'label()' } };

    first.build({ fieldGroup: [field] });
    expect(field.props.label).toBe('City');
    second.build({ fieldGroup: [field] });
    expect(field.props.label).toBe('Town');

    field.expressions['props.label'] = "label() + ' name'";
    field.options.checkExpressions(field);
    expect(field.props.label).toBe('Town name');

    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => unregistered.build({ fieldGroup: [field] })).toThrow('Invalid expression: label()');
    first.build({ fieldGroup: [field] });
    expect(field.props.label).toBe('City name');
  });

  it.each(['build', 'buildForm'])('keeps the current configuration on options.build() after %s', (method) => {
    const first = createExpressionBuilder(withFormlyFieldExpression({ functions: { label: () => 'City' } }));
    const second = createExpressionBuilder(withFormlyFieldExpression({ functions: { label: () => 'Town' } }));
    const field: FormlyFieldConfig = { key: 'city', expressions: { 'props.label': 'label()' } };
    const root: FormlyFieldConfig = { form: new FormGroup({}), fieldGroup: [field], model: {}, options: {} };

    for (const builder of [first, second]) {
      if (method === 'build') {
        builder.build(root);
      } else {
        builder.buildForm(root.form, root.fieldGroup, root.model, root.options);
      }
    }
    expect(field.props.label).toBe('Town');
    root.options.build();
    expect(field.props.label).toBe('Town');
  });

  it('checks only the current fields when two configurations reuse form options', () => {
    const label = vi.fn(() => 'City');
    const first = createExpressionBuilder(withFormlyFieldExpression({ functions: { label } }));
    const second = createExpressionBuilder(withFormlyFieldExpression());
    const form = new FormGroup({});
    const options = {};

    first.buildForm(form, [{ key: 'city', expressions: { 'props.label': 'label()' } }], {}, options);
    label.mockClear();
    second.buildForm(form, [{ key: 'city', expressions: { 'props.label': "'Town'" } }], {}, options);
    expect(label).not.toHaveBeenCalled();
  });

  it.each(['{}', '{"props.label":false}'])('drops stale callbacks when a new configuration uses %s', (json) => {
    const label = vi.fn((id: number) => `City ${id}`);
    const first = createExpressionBuilder(withFormlyFieldExpression({ functions: { label } }));
    const second = createExpressionBuilder(withFormlyFieldExpression());
    const field: FormlyFieldConfig = { key: 'city', expressions: { 'props.label': 'label(model.id)' } };

    first.build({ model: { id: 1 }, fieldGroup: [field] });
    expect(field.props.label).toBe('City 1');
    label.mockClear();
    field.expressions = JSON.parse(json);
    second.build({ model: { id: 2 }, fieldGroup: [field] });
    expect(label).not.toHaveBeenCalled();
  });

  it.each(['missing()', 'inherited()', 'constructor()', 'model.check()', "model['check']()", 'check', 'check.call()'])(
    'rejects %s without invoking any function',
    (expression) => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const check = vi.fn();
      const functions = Object.assign(Object.create({ inherited: check }), { check });
      const config = withFormlyFieldExpression({ functions });
      const field = { key: 'city', model: { check, missing: check }, expressions: { hide: expression } };
      expect(() => createFieldComponent(field, { config })).toThrow(
        `[Formly Error] [Expression "hide"] Invalid expression: ${expression}`,
      );
      expect(check).not.toHaveBeenCalled();
    },
  );

  it('keeps registered functions out of string validators', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const config = withFormlyFieldExpression({ functions: { available: () => true } });
    const field = { key: 'city', validators: { custom: { expression: 'available(control.value)' } } };
    expect(() => createFieldComponent(field, { config })).toThrow(
      'Invalid validation expression for "custom": available(control.value)',
    );
  });

  it.each([
    'model',
    'field',
    'formState',
    'control',
    'Number',
    'Math',
    'Object',
    'Array',
    'true',
    'undefined',
    'this',
    'return',
    'eval',
    'Function',
    'globalThis',
    'constructor',
    '__proto__',
    'prototype',
    'toString',
    'Math.custom',
    'format[name]',
    'bad name',
    '1st',
  ])('rejects the reserved or invalid name "%s" at registration', (name) => {
    expect(() => withFormlyFieldExpression({ functions: { [name]: () => true } })).toThrow(
      `Invalid field expression function name "${name}"`,
    );
  });

  it('requires a function value without invoking accessors', () => {
    const read = vi.fn(() => () => true);
    const functions = Object.defineProperty({}, 'check', { enumerable: true, get: read });
    expect(() => withFormlyFieldExpression({ functions })).toThrow('Expected a function for "check"');
    expect(read).not.toHaveBeenCalled();
    expect(() => withFormlyFieldExpression({ functions: JSON.parse('{"check":"true"}') })).toThrow(
      'Expected a function for "check"',
    );
  });

  it('reports the field expression and failing function without changing the original error', () => {
    const cause = new Error('invalid date');
    const isWeekend = () => {
      throw cause;
    };
    const config = withFormlyFieldExpression({ functions: { isWeekend } });
    expect(() =>
      createFieldComponent({ key: 'approval', expressions: { hide: 'isWeekend(model.date)' } }, { config }),
    ).toThrow('[Formly Error] [Expression "hide"] isWeekend(): invalid date');
    expect(cause.message).toBe('invalid date');
  });

  it.each([
    ['Promise', () => Promise.reject(new Error('late failure'))],
    [
      'async function',
      async () => {
        throw new Error('late failure');
      },
    ],
    ['Observable', () => of(false)],
  ] as const)('rejects asynchronous results before coercion (%s)', (_, check) => {
    const config = withFormlyFieldExpression({ functions: { check } });
    expect(() => createFieldComponent({ key: 'city', expressions: { hide: '!check()' } }, { config })).toThrow(
      '[Formly Error] [Expression "hide"] check() must return a synchronous value',
    );
  });

  it('ignores a functions option inherited from the prototype', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const config = withFormlyFieldExpression(Object.create({ functions: { check: () => true } }));
    expect(() => createFieldComponent({ key: 'city', expressions: { hide: 'check()' } }, { config })).toThrow(
      'Invalid expression: check()',
    );
  });
});
