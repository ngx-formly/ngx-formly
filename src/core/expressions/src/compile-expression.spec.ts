import { compileExpression } from '@ngx-formly/core/expressions';

describe('compileExpression', () => {
  it('evaluates a compiled rule with the current model and form state', () => {
    const skipAddress = compileExpression('isPickup(model.delivery) || !formState.requiresShipping', {
      functions: { isPickup: (delivery: unknown) => delivery === 'pickup' },
    });

    const model = { delivery: 'shipping' };
    const formState = { requiresShipping: true };
    expect(skipAddress({ model, formState })).toBe(false);
    model.delivery = 'pickup';
    expect(skipAddress({ model, formState })).toBe(true);
    expect(skipAddress({ model: { delivery: 'shipping' }, formState: { requiresShipping: false } })).toBe(true);
  });

  it.each([
    ['model.age >', 'Unexpected token'],
    ['true || missing(model)', 'Unsupported function: missing'],
    ['field.hide', 'Unsupported identifier: field'],
    ['model[control.value]', 'Unsupported identifier: control'],
    ['false && `${field.key}`', 'Unsupported identifier: field'],
    ['other', 'Unsupported identifier: other'],
  ])('reports %s at compile time, even in branches that would be skipped', (rule, message) => {
    expect(() => compileExpression(rule)).toThrow(message);
  });

  it('allows field as a property name and as text', () => {
    const label = compileExpression('`field: ${model.field ?? formState["field"]}`');
    expect(label({ model: { field: 'city' } })).toBe('field: city');
    expect(label({ model: {}, formState: { field: 'country' } })).toBe('field: country');
  });

  it('defaults to an empty form state and preserves the expression result', () => {
    const evaluate = compileExpression('model.value ?? Object.keys(formState).length');
    expect(evaluate({ model: {} })).toBe(0);
    expect(evaluate({ model: {}, formState: null })).toBe(0);
    const value = { enabled: false };
    expect(evaluate({ model: { value } })).toBe(value);
  });

  it('captures only the functions registered for each compilation', () => {
    const functions = { label: () => 'City' };
    const first = compileExpression('label()', { functions });
    functions.label = () => 'Town';
    const second = compileExpression('label()', { functions });

    expect(first({ model: {} })).toBe('City');
    expect(second({ model: {} })).toBe('Town');
    expect(() => compileExpression('label()')).toThrow('Unsupported function: label');
    expect(() => compileExpression('label()', Object.create({ functions }))).toThrow('Unsupported function: label');
    expect(() => compileExpression('true', { functions: { model: functions.label } })).toThrow(
      'Invalid field expression function name',
    );
  });

  it('only calls registered functions when selected and requires synchronous results', () => {
    const check = vi.fn(() => Promise.resolve(false));
    const evaluate = compileExpression('model.skip || check()', { functions: { check } });
    expect(evaluate({ model: { skip: true } })).toBe(true);
    expect(check).not.toHaveBeenCalled();
    expect(() => evaluate({ model: {} })).toThrow('check() must return a synchronous value');
  });
});
