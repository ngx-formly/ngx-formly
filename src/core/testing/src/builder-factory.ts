import { Injector } from '@angular/core';
import { FormlyConfig, FormlyFormBuilder } from '@ngx-formly/core';
import { CoreExtension } from '../../src/lib/extensions/core/core';
import { FieldValidationExtension } from '../../src/lib/extensions/field-validation/field-validation';
import { FieldFormExtension } from '../../src/lib/extensions/field-form/field-form';
import { FieldExpressionExtension } from '../../src/lib/extensions/field-expression/field-expression';
import { mockComponent } from './utils';

interface IBuilderOption {
  onInit?: (c: FormlyConfig) => void;
  extensions?: string[];
  injector?: Injector;
}

export function createBuilder({ extensions, onInit, injector = null }: IBuilderOption = {}) {
  const config = new FormlyConfig();
  config.addConfig({
    types: [
      { name: 'formly-group', component: mockComponent({ selector: 'formly-group' }) },
      { name: 'formly-template', component: mockComponent({ selector: 'formly-template' }) },
    ],
    extensions: [
      { name: 'core', extension: new CoreExtension(config) },
      { name: 'validation', extension: new FieldValidationExtension(config) },
      { name: 'form', extension: new FieldFormExtension() },
      { name: 'expression', extension: new FieldExpressionExtension() },
    ].filter(({ name }) => !extensions || extensions.includes(name)),
  });
  if (onInit) {
    onInit(config);
  }

  return new FormlyFormBuilder(config, injector, null, null);
}
