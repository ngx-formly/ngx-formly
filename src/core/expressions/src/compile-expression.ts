import { parseExpression, registerFunctions } from './parser';

/** Options for the CSP-safe expression parser. */
export interface FormlyFieldExpressionOptions {
  /** Synchronous functions callable by name in expressions. Validate arguments and avoid side effects. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Applications define the arguments for each function.
  functions?: Record<string, (...args: any[]) => unknown>;
}

function getFunctions(options: FormlyFieldExpressionOptions) {
  return Object.hasOwn(options, 'functions') && options.functions ? registerFunctions(options.functions) : undefined;
}

/**
 * Compile a CSP-safe expression once. Call the returned function with `{ model, formState }` to get
 * the expression's value without building a form. As in Formly, a missing or falsy form state defaults to `{}`.
 * Invalid syntax, unknown functions and unsupported references such as `field` throw during compilation.
 *
 * ```ts
 * const total = compileExpression('model.price * (model.quantity ?? 1)');
 * total({ model: { price: 5, quantity: 2 } }); // 10
 * ```
 */
export function compileExpression(
  expression: string,
  options: FormlyFieldExpressionOptions = {},
): (context: { model: unknown; formState?: unknown }) => unknown {
  const evaluate = parseExpression(expression, getFunctions(options), ['model', 'formState']);
  return ({ model, formState }) => evaluate({ model, formState: formState || {} });
}

/** @internal Formly supplies positional arguments for field expressions and string validators. */
export function createFormlyExpressionParser(options: FormlyFieldExpressionOptions = {}) {
  const functions = getFunctions(options);
  return (expression: string, argNames: string[]) => {
    try {
      const evaluate = parseExpression(expression, functions);
      return (...args: unknown[]) => {
        const context = Object.create(null);
        argNames.forEach((name, i) => (context[name] = args[i]));
        return evaluate(context);
      };
    } catch (error) {
      console.error('Expression parse error:', error);
      return undefined;
    }
  };
}
