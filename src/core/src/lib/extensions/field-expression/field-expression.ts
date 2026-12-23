import { FormlyFieldExpressionOptions } from '../../models';
import { FieldExpressionExtension as FieldExpressionLegacyExtension } from '../field-expression-legacy/field-expression';
import { parseExpression, registerFunctions } from './utils';

export class FieldExpressionExtension extends FieldExpressionLegacyExtension {
  readonly #functions;

  constructor(options: FormlyFieldExpressionOptions = {}) {
    super();
    if (Object.hasOwn(options, 'functions') && options.functions) {
      this.#functions = registerFunctions(options.functions);
    }
  }

  protected override _evalStringExpression(expression: string, argNames: string[]) {
    return parseExpression(expression, argNames, this.#functions);
  }
}
