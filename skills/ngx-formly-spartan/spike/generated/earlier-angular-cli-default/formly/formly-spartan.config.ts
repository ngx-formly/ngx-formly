import { ConfigOption } from '@ngx-formly/core';
import { FormlySpartanCheckbox } from './checkbox.type';
import { FormlySpartanFormField } from './form-field.wrapper';
import { FormlySpartanInput } from './input.type';
import { FormlySpartanMultiCheckbox } from './multicheckbox.type';
import { FormlySpartanRadio } from './radio.type';
import { FormlySpartanSelect } from './select.type';
import { FormlySpartanTextarea } from './textarea.type';

/** Registers the spartan/ui field types and the `form-field` wrapper with Formly. */
export function withFormlySpartan(): ConfigOption[] {
  return [
    {
      wrappers: [{ name: 'form-field', component: FormlySpartanFormField }],
      types: [
        { name: 'input', component: FormlySpartanInput, wrappers: ['form-field'] },
        { name: 'textarea', component: FormlySpartanTextarea, wrappers: ['form-field'] },
        { name: 'checkbox', component: FormlySpartanCheckbox, wrappers: ['form-field'] },
        { name: 'multicheckbox', component: FormlySpartanMultiCheckbox, wrappers: ['form-field'] },
        { name: 'radio', component: FormlySpartanRadio, wrappers: ['form-field'] },
        { name: 'select', component: FormlySpartanSelect, wrappers: ['form-field'] },
        { name: 'string', extends: 'input' },
        { name: 'number', extends: 'input', defaultOptions: { props: { type: 'number' } } },
        { name: 'integer', extends: 'input', defaultOptions: { props: { type: 'number' } } },
        { name: 'boolean', extends: 'checkbox' },
        { name: 'enum', extends: 'select' },
      ],
    },
  ];
}
