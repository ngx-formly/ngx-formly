import { FormlyFieldExpressionOptions, ɵcreateFormlyExpressionParser } from '@ngx-formly/core/expressions';
import { FieldExpressionExtension as FieldExpressionLegacyExtension } from '../field-expression-legacy/field-expression';

export class FieldExpressionExtension extends FieldExpressionLegacyExtension {
  readonly #parseExpression;

  constructor(options: FormlyFieldExpressionOptions = {}) {
    super();
    this.#parseExpression = ɵcreateFormlyExpressionParser(options);
  }

  protected override _evalStringExpression(expression: string, argNames: string[]) {
    return this.#parseExpression(expression, argNames);
  }
}
