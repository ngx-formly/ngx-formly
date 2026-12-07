/* eslint-disable @typescript-eslint/no-explicit-any -- Expression evaluation preserves JavaScript coercion of user-defined values. */
/**
 * Legacy implementation
 */
export function evalStringExpressionLegacy(expression: string, argNames: string[]): any {
  try {
    return Function(...argNames, `return ${expression};`) as any;
  } catch (error) {
    console.error(error);
  }
}
