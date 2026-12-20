import { ConfigOption } from '@ngx-formly/core';
import { FormlySpartanFormField } from './form-field.wrapper';
import { FormlySpartanGroup } from './group.type';
import { FormlySpartanInput } from './input.type';
import { FormlySpartanTextarea } from './textarea.type';
import { FormlySpartanCheckbox } from './checkbox.type';
import { FormlySpartanMulticheckbox } from './multicheckbox.type';
import { FormlySpartanRadio } from './radio.type';
import { FormlySpartanSelect } from './select.type';

/** Registers the spartan field types and the `form-field` wrapper. Use with `provideFormlyCore`. */
export function withFormlySpartan(): ConfigOption[] {
  const wrappers = ['form-field'];
  const number = { props: { type: 'number' } };

  return [
    {
      wrappers: [{ name: 'form-field', component: FormlySpartanFormField }],
      types: [
        { name: 'formly-group', component: FormlySpartanGroup },
        { name: 'input', component: FormlySpartanInput, wrappers },
        { name: 'string', extends: 'input' },
        { name: 'number', extends: 'input', defaultOptions: number },
        { name: 'integer', extends: 'input', defaultOptions: number },
        { name: 'textarea', component: FormlySpartanTextarea, wrappers },
        { name: 'checkbox', component: FormlySpartanCheckbox, wrappers },
        { name: 'boolean', extends: 'checkbox' },
        { name: 'multicheckbox', component: FormlySpartanMulticheckbox, wrappers },
        { name: 'radio', component: FormlySpartanRadio, wrappers },
        { name: 'select', component: FormlySpartanSelect, wrappers },
        { name: 'enum', extends: 'select' },
      ],
    },
  ];
}
