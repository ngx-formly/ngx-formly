import { createFormlyExpressionParser } from './compile-expression';

const evalStringExpression = createFormlyExpressionParser();

describe('evalStringExpression', () => {
  describe('property access', () => {
    it.each([undefined, null, {}, { foo: null }, { foo: { name: 'Test' } }])(
      'should support optional property chains for %p',
      (model) => {
        const expr = evalStringExpression('model?.foo?.name', ['model']);
        expect(expr(model)).toBe((model as { foo?: { name: string } })?.foo?.name);
      },
    );

    it.each([0, false, ''])('should preserve falsey optional property values %p', (value) => {
      const expr = evalStringExpression('model?.value', ['model']);
      expect(expr({ value })).toBe(value);
    });

    it('should support optional bracket access without evaluating a key after a null value', () => {
      const expr = evalStringExpression('model?.items?.[model.index]?.name', ['model']);
      expect(expr({ items: [{ name: 'First' }], index: 0 })).toBe('First');
      expect(
        expr({
          items: null,
          get index() {
            throw new Error('A short-circuited key must not be evaluated');
          },
        }),
      ).toBeUndefined();
    });

    it('should preserve ternary parsing after optional property access', () => {
      const expr = evalStringExpression('model?.enabled ? model?.value : "fallback"', ['model']);
      expect(expr({ enabled: true, value: 0 })).toBe(0);
      expect(expr(null)).toBe('fallback');
    });

    it('should reject malformed optional access and unsupported calls', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      for (const expression of ['model?.', 'model?.?.name', 'model?.()', 'model?.foo()']) {
        expect(evalStringExpression(expression, ['model'])).toBeUndefined();
      }
      error.mockRestore();
    });

    it('should access model properties', () => {
      const expr = evalStringExpression('model.name', ['model']);
      expect(expr({ name: 'Marisol' })).toBe('Marisol');
    });

    it('should access nested properties', () => {
      const expr = evalStringExpression('model.user.name', ['model']);
      expect(expr({ user: { name: 'Asif' } })).toBe('Asif');
    });

    it('should access formState properties', () => {
      const expr = evalStringExpression('formState.disabled', ['model', 'formState']);
      expect(expr({}, { disabled: true })).toBe(true);
    });

    it('should access field properties', () => {
      const expr = evalStringExpression('field.key', ['model', 'formState', 'field']);
      expect(expr({}, {}, { key: 'email' })).toBe('email');
    });

    it('should handle bracket notation with strings', () => {
      const expr = evalStringExpression('model["name"]', ['model']);
      expect(expr({ name: 'Test' })).toBe('Test');
    });

    it('should handle bracket notation with numbers', () => {
      const expr = evalStringExpression('model[0]', ['model']);
      expect(expr(['first', 'second'])).toBe('first');
    });

    it('should return undefined for null/undefined properties', () => {
      const expr = evalStringExpression('model.missing.nested', ['model']);
      expect(expr({ missing: null })).toBeUndefined();
    });
  });

  describe('method calls', () => {
    it('supports positions, nested arguments and property access on results', () => {
      const expr = evalStringExpression(
        "model.code.toUpperCase().startsWith(model.prefix.trim(), 1) && model.code.includes('a', 2)",
        ['model'],
      );
      expect(expr({ code: '_ada', prefix: ' A ' })).toBe(true);
      expect(expr({ code: '_amy', prefix: ' A ' })).toBe(false);
      expect(expr({ code: '_ada', prefix: ' D ' })).toBe(false);
      expect(evalStringExpression("(' abc ').trim()[1]", [])()).toBe('b');
    });

    it('uses array membership semantics including NaN and negative start positions', () => {
      const expr = evalStringExpression('model.items.includes(model.value, -1)', ['model']);
      expect(expr({ items: [0, NaN], value: NaN })).toBe(true);
      expect(expr({ items: [0, NaN], value: 0 })).toBe(false);
    });

    it('skips arguments across an optional chain and re-evaluates them when the receiver exists', () => {
      const expr = evalStringExpression('model.code?.trim().startsWith(model.prefix)', ['model']);
      expect(
        expr({
          code: null,
          get prefix() {
            throw new Error('Should not read the argument');
          },
        }),
      ).toBeUndefined();
      expect(expr({ code: ' ABC', prefix: 'A' })).toBe(true);
    });

    it('rejects incompatible receivers and overridden methods without reading them', () => {
      const includes = vi.fn();
      const roles = Object.defineProperty(['admin'], 'includes', { get: includes });
      const expr = evalStringExpression("model.roles?.includes('admin')", ['model']);
      expect(() => expr({ roles })).toThrow(TypeError);
      expect(() => expr({ roles: { includes } })).toThrow(TypeError);
      expect(includes).not.toHaveBeenCalled();
      expect(() => evalStringExpression('model.roles.trim()', ['model'])({ roles: [] })).toThrow(TypeError);
    });
  });

  describe('built-in functions', () => {
    it('counts own enumerable keys with an empty object as a nullish fallback', () => {
      const expr = evalStringExpression('Object.keys(model.address ?? {}).length', ['model']);
      const address = Object.create({ country: 'CH' });
      address.city = 'Sion';
      expect(expr({ address })).toBe(1);
      expect(expr({})).toBe(0);
    });

    it.each([
      ['Math.round(Number(model.price))', -2],
      ['Number(model.price) + 1', -1.5],
      ['Math.floor(model.price)', -3],
      ['Math.ceil(model.price)', -2],
      ['String(model.id).startsWith("4")', true],
      ['Boolean(model.enabled)', true],
      ['Boolean(model.id - 42)', false],
      ['Array.isArray(model.items)', true],
      ['Array.isArray(model.price)', false],
      ['Object.keys(model).length', 4],
    ] as const)('evaluates %s', (expression, expected) => {
      const expr = evalStringExpression(expression, ['model']);
      expect(expr({ price: '-2.5', id: 42, enabled: 'false', items: [] })).toBe(expected);
    });

    it('does not expose constructors through the context or built-in results', () => {
      expect(evalStringExpression('constructor', [])()).toBeUndefined();
      expect(evalStringExpression('Number(1).constructor', [])()).toBeUndefined();
      expect(evalStringExpression('Object.keys({})[model.key]', ['model'])({ key: 'constructor' })).toBeUndefined();
      expect(evalStringExpression('model.__proto__', ['model'])({})).toBeUndefined();
      expect(evalStringExpression('model.constructor', ['model'])({ constructor: 'Builder' })).toBe('Builder');
    });

    it('skips calls in unselected branches', () => {
      const expr = evalStringExpression('model.ready && Object.keys(model.address).length > 0', ['model']);
      expect(expr({ ready: false, address: null })).toBe(false);
      expect(expr({ ready: true, address: { city: 'Sion' } })).toBe(true);
    });
  });

  describe('template literals', () => {
    it('formats labels using the same expressions and current model in every interpolation', () => {
      const expr = evalStringExpression(
        '`Hello ${model.name?.trim() ?? "guest"}! Total: ${Math.round(Number(model.price) * model.qty)}`',
        ['model'],
      );
      expect(expr({ name: ' Ada ', price: '2.7', qty: 3 })).toBe('Hello Ada! Total: 8');
      expect(expr({ price: '5', qty: 0 })).toBe('Hello guest! Total: 0');
    });

    it('escapes backticks, interpolation markers and backslashes', () => {
      const expr = evalStringExpression('`\\` \\${model.name} \\\\${model.name}\\n`', ['model']);
      expect(expr({ name: 'Ada' })).toBe('` ${model.name} \\Ada\n');
    });

    it('decodes hexadecimal and Unicode escapes before and after interpolation', () => {
      const expr = evalStringExpression('`\\x24${model.price}\\u00a0USD \\u{1f4b5}`', ['model']);
      expect(expr({ price: 42 })).toBe(`\x24${42}\u00a0USD \u{1f4b5}`);
    });

    it.each([
      ['`\\\\u00a0`', '\\u00a0'],
      ['`\\u0024{model.name}`', '${model.name}'],
      ['`a\\\r\nb`', 'ab'],
      ['`\\b\\f\\v\\0`', '\b\f\v\0'],
    ])('decodes escapes in %s exactly once', (expression, expected) => {
      expect(evalStringExpression(expression, ['model'])({ name: 'Ada' })).toBe(expected);
    });

    it('handles nested templates, quoted braces and adjacent interpolations', () => {
      const expr = evalStringExpression(
        '`${model.ready ? `${Object.keys(model.address ?? {}).length}${"}"}` : null}${model.suffix}`',
        ['model'],
      );
      expect(expr({ ready: true, suffix: '!' })).toBe('0}!');
      expect(expr({ ready: false })).toBe('nullundefined');
    });
  });

  describe('comparison operators', () => {
    it('should evaluate === operator', () => {
      const expr = evalStringExpression('model.age === 25', ['model']);
      expect(expr({ age: 25 })).toBe(true);
      expect(expr({ age: 26 })).toBe(false);
    });

    it('should evaluate !== operator', () => {
      const expr = evalStringExpression('model.status !== "active"', ['model']);
      expect(expr({ status: 'inactive' })).toBe(true);
      expect(expr({ status: 'active' })).toBe(false);
    });

    it('should evaluate < operator', () => {
      const expr = evalStringExpression('model.count < 10', ['model']);
      expect(expr({ count: 5 })).toBe(true);
      expect(expr({ count: 15 })).toBe(false);
    });

    it('should evaluate <= operator', () => {
      const expr = evalStringExpression('model.count <= 10', ['model']);
      expect(expr({ count: 10 })).toBe(true);
      expect(expr({ count: 11 })).toBe(false);
    });

    it('should evaluate > operator', () => {
      const expr = evalStringExpression('model.count > 10', ['model']);
      expect(expr({ count: 15 })).toBe(true);
      expect(expr({ count: 5 })).toBe(false);
    });

    it('should evaluate >= operator', () => {
      const expr = evalStringExpression('model.count >= 10', ['model']);
      expect(expr({ count: 10 })).toBe(true);
      expect(expr({ count: 9 })).toBe(false);
    });
  });

  describe('logical operators', () => {
    it('applies comparisons before ?? and ternaries after it', () => {
      const expr = evalStringExpression("model.enabled ?? model.quantity > 0 ? 'yes' : 'no'", ['model']);
      expect(expr({ quantity: 1 })).toBe('yes');
      expect(expr({ enabled: false, quantity: 1 })).toBe('no');
      expect(evalStringExpression('(false || null) ?? (true && 2)', [])()).toBe(2);
    });

    it('uses a nullish default only for null and undefined', () => {
      const expr = evalStringExpression('model.value ?? model.fallback ?? 1', ['model']);
      expect(expr({ value: null, fallback: 0 })).toBe(0);
      expect(expr({})).toBe(1);
      for (const value of [0, false, '']) {
        expect(
          expr({
            value,
            get fallback() {
              throw new Error('Should not read the fallback');
            },
          }),
        ).toBe(value);
      }
    });

    it('should evaluate && operator', () => {
      const expr = evalStringExpression('model.a && model.b', ['model']);
      expect(expr({ a: true, b: true })).toBe(true);
      expect(expr({ a: true, b: false })).toBe(false);
      expect(expr({ a: false, b: true })).toBe(false);
    });

    it('should evaluate || operator', () => {
      const expr = evalStringExpression('model.a || model.b', ['model']);
      expect(expr({ a: false, b: false })).toBe(false);
      expect(expr({ a: true, b: false })).toBe(true);
      expect(expr({ a: false, b: true })).toBe(true);
    });

    it('should evaluate ! operator', () => {
      const expr = evalStringExpression('!model.disabled', ['model']);
      expect(expr({ disabled: false })).toBe(true);
      expect(expr({ disabled: true })).toBe(false);
    });

    it('should evaluate complex logical expressions', () => {
      const expr = evalStringExpression('model.a && model.b || model.c', ['model']);
      expect(expr({ a: true, b: true, c: false })).toBe(true);
      expect(expr({ a: false, b: true, c: true })).toBe(true);
      expect(expr({ a: false, b: false, c: false })).toBe(false);
    });
  });

  describe('arithmetic operators', () => {
    it('applies typeof and numeric signs before comparisons and addition', () => {
      const expr = evalStringExpression("typeof model.qty === 'string' ? +model.qty + 1 : -model.qty", ['model']);
      expect(expr({ qty: '3' })).toBe(4);
      expect(expr({ qty: 3 })).toBe(-3);
    });

    it('should evaluate addition', () => {
      const expr = evalStringExpression('model.a + model.b', ['model']);
      expect(expr({ a: 5, b: 3 })).toBe(8);
    });

    it('should evaluate subtraction', () => {
      const expr = evalStringExpression('model.a - model.b', ['model']);
      expect(expr({ a: 10, b: 4 })).toBe(6);
    });

    it('should evaluate multiplication', () => {
      const expr = evalStringExpression('model.a * model.b', ['model']);
      expect(expr({ a: 6, b: 7 })).toBe(42);
    });

    it('should evaluate division', () => {
      const expr = evalStringExpression('model.a / model.b', ['model']);
      expect(expr({ a: 20, b: 4 })).toBe(5);
    });

    it('should evaluate modulo', () => {
      const expr = evalStringExpression('model.a % model.b', ['model']);
      expect(expr({ a: 10, b: 3 })).toBe(1);
    });

    it('should handle negative numbers', () => {
      const expr = evalStringExpression('-5 + model.a', ['model']);
      expect(expr({ a: 10 })).toBe(5);
    });

    it('should handle negative number literals', () => {
      const expr = evalStringExpression('model.a + -3', ['model']);
      expect(expr({ a: 10 })).toBe(7);
      expect(evalStringExpression('model.qty - (-1)', ['model'])({ qty: 2 })).toBe(3);
    });

    it('should respect operator precedence (multiplication before addition)', () => {
      const expr = evalStringExpression('model.a + model.b * model.c', ['model']);
      expect(expr({ a: 2, b: 3, c: 4 })).toBe(14); // 2 + (3 * 4) = 14, not (2 + 3) * 4 = 20
    });

    it('should respect operator precedence (division before subtraction)', () => {
      const expr = evalStringExpression('model.a - model.b / model.c', ['model']);
      expect(expr({ a: 10, b: 8, c: 2 })).toBe(6); // 10 - (8 / 2) = 6, not (10 - 8) / 2 = 1
    });

    it('should handle parentheses to override precedence', () => {
      const expr = evalStringExpression('(model.a + model.b) * model.c', ['model']);
      expect(expr({ a: 2, b: 3, c: 4 })).toBe(20); // (2 + 3) * 4 = 20
    });

    it('should handle complex arithmetic expressions', () => {
      const expr = evalStringExpression('model.a * 2 + model.b / 2 - model.c', ['model']);
      expect(expr({ a: 5, b: 10, c: 3 })).toBe(12); // 5*2 + 10/2 - 3 = 10 + 5 - 3 = 12
    });
  });

  describe('ternary operator', () => {
    it('evaluates a nested true branch only when its condition is selected', () => {
      const expr = evalStringExpression("model.member ? model.premium ? 'Gold' : 'Standard' : 'Guest'", ['model']);
      expect(expr({ member: true, premium: true })).toBe('Gold');
      expect(expr({ member: true, premium: false })).toBe('Standard');
      expect(
        expr({
          member: false,
          get premium() {
            throw new Error('Should not read the nested condition');
          },
        }),
      ).toBe('Guest');
    });

    it('should evaluate ternary expressions', () => {
      const expr = evalStringExpression('model.age >= 18 ? "adult" : "minor"', ['model']);
      expect(expr({ age: 20 })).toBe('adult');
      expect(expr({ age: 15 })).toBe('minor');
    });

    it('should handle nested ternary expressions', () => {
      const expr = evalStringExpression('model.score >= 90 ? "A" : model.score >= 80 ? "B" : "C"', ['model']);
      expect(expr({ score: 95 })).toBe('A');
      expect(expr({ score: 85 })).toBe('B');
      expect(expr({ score: 75 })).toBe('C');
    });

    it('should evaluate ternary with arithmetic', () => {
      const expr = evalStringExpression('model.value > 0 ? model.value * 2 : model.value * -1', ['model']);
      expect(expr({ value: 5 })).toBe(10);
      expect(expr({ value: -5 })).toBe(5);
    });
  });

  describe('literals', () => {
    it('evaluates array elements against the current model', () => {
      const expr = evalStringExpression("[model.status ?? 'draft', -1, [], model.active ? 1 : 0]", ['model']);
      expect(expr({})).toEqual(['draft', -1, [], 0]);
      expect(expr({ status: 'sent', active: true })).toEqual(['sent', -1, [], 1]);
    });

    it('should handle string literals', () => {
      const expr = evalStringExpression('"hello"', ['model']);
      expect(expr({})).toBe('hello');
    });

    it('should handle number literals', () => {
      const expr = evalStringExpression('42', ['model']);
      expect(expr({})).toBe(42);
    });

    it('should handle decimal numbers', () => {
      const expr = evalStringExpression('3.14', ['model']);
      expect(expr({})).toBe(3.14);
    });

    it('should handle boolean literals', () => {
      const expr1 = evalStringExpression('true', ['model']);
      expect(expr1({})).toBe(true);

      const expr2 = evalStringExpression('false', ['model']);
      expect(expr2({})).toBe(false);
    });

    it('should handle null literal', () => {
      const expr = evalStringExpression('null', ['model']);
      expect(expr({})).toBe(null);
    });

    it('should handle undefined literal', () => {
      const expr = evalStringExpression('undefined', ['model']);
      expect(expr({})).toBeUndefined();
    });
  });

  describe('mixed expressions', () => {
    it('should handle comparison with arithmetic', () => {
      const expr = evalStringExpression('model.price * 1.1 > 100', ['model']);
      expect(expr({ price: 95 })).toBe(true); // 95 * 1.1 = 104.5 > 100
      expect(expr({ price: 85 })).toBe(false); // 85 * 1.1 = 93.5 < 100
    });

    it('should handle logical operators with comparisons and arithmetic', () => {
      const expr = evalStringExpression('model.age >= 18 && model.balance + model.deposit > 1000', ['model']);
      expect(expr({ age: 20, balance: 800, deposit: 300 })).toBe(true);
      expect(expr({ age: 16, balance: 800, deposit: 300 })).toBe(false);
      expect(expr({ age: 20, balance: 500, deposit: 300 })).toBe(false);
    });
  });

  describe('error handling', () => {
    it.each([
      'Math',
      'Math.round',
      'Math.random()',
      'Math["ceil"](1)',
      'Number',
      'new String(1)',
      'Object.constructor()',
      'Object.keys({ a: 1 })',
      'model.Math.floor(1)',
      'constructor()',
      '`unterminated',
      '`\\x2`',
      '`${model.name}\\u00ZZ`',
      '`\\u{}`',
      '`\\u{110000}`',
      '`\\01`',
      '`\\8`',
      '`${}`',
      '`${model.name`',
      '`${model.name}',
      '`${model.name = "changed"}`',
      'false && `${model.fn()}`',
      '`${globalThis.Number(1)}`',
      'model.a ?? model.b || model.c',
      'model.a && model.b ?? model.c',
      'model.value ??',
      "model.value ?? 'unfinished",
      '[1,,2]',
      '[1, 2',
      'model.roles.includes(,)',
      'model.roles.includes(',
      "model.roles['includes']('admin')",
      'model.roles[model.method]()',
      'model.roles.push(1)',
      'model.roles.constructor()',
      'model.roles.toString()',
      'model.fn()',
      'fn()',
      'model.roles?.includes(model.value = 1)',
      '++model.value',
      'model.value--',
      'model.qty--1',
    ])('rejects %s at parse time', (expression) => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(evalStringExpression(expression, ['model'])).toBeUndefined();
      error.mockRestore();
    });

    it('should return undefined for invalid expressions', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const expr = evalStringExpression('invalid expression @#$', ['model']);
      expect(expr).toBeUndefined();
      expect(error).toHaveBeenCalledExactlyOnceWith(
        'Expression parse error:',
        new Error('Unexpected character: @ at position 19'),
      );
      error.mockRestore();
    });

    it('should reject invalid number formats', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const expr = evalStringExpression('1.2.3', ['model']);
      expect(expr).toBeUndefined();
      expect(error).toHaveBeenCalledExactlyOnceWith(
        'Expression parse error:',
        new Error('Invalid number format: multiple decimal points at position 3'),
      );
      error.mockRestore();
    });

    it('should handle expressions that result in runtime errors gracefully', () => {
      const expr = evalStringExpression('model.a / 0', ['model']);
      expect(expr({ a: 10 })).toBe(Infinity);
    });
  });

  describe('whitespace handling', () => {
    it('should handle expressions with various whitespace', () => {
      const expr = evalStringExpression('  model.a   +   model.b  ', ['model']);
      expect(expr({ a: 5, b: 3 })).toBe(8);
    });

    it('should handle expressions with no whitespace', () => {
      const expr = evalStringExpression('model.a+model.b', ['model']);
      expect(expr({ a: 5, b: 3 })).toBe(8);
    });
  });
});
