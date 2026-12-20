import { ConfigOption } from '@ngx-formly/core';
import { FormlySpartanCheckbox } from './checkbox.type';
import { FormlySpartanFormField } from './form-field.wrapper';
import { FormlySpartanGroup } from './group.type';
import { FormlySpartanInput } from './input.type';
import { FormlySpartanMultiCheckbox } from './multicheckbox.type';
import { FormlySpartanRadio } from './radio.type';
import { FormlySpartanSelect } from './select.type';
import { FormlySpartanTextarea } from './textarea.type';

const wrappers = ['form-field'];
const numberOptions = { props: { type: 'number' } };

/** Registers the spartan/ui field types and form-field wrapper. */
export function withFormlySpartan(): ConfigOption[] {
  return [
    {
      wrappers: [{ name: 'form-field', component: FormlySpartanFormField }],
      types: [
        { name: 'formly-group', component: FormlySpartanGroup },
        { name: 'input', component: FormlySpartanInput, wrappers },
        { name: 'string', extends: 'input' },
        { name: 'number', extends: 'input', defaultOptions: numberOptions },
        { name: 'integer', extends: 'input', defaultOptions: numberOptions },
        { name: 'textarea', component: FormlySpartanTextarea, wrappers },
        { name: 'checkbox', component: FormlySpartanCheckbox, wrappers },
        { name: 'boolean', extends: 'checkbox' },
        {
          name: 'multicheckbox',
          component: FormlySpartanMultiCheckbox,
          wrappers,
        },
        { name: 'radio', component: FormlySpartanRadio, wrappers },
        { name: 'select', component: FormlySpartanSelect, wrappers },
        { name: 'enum', extends: 'select' },
      ],
    },
  ];
}
