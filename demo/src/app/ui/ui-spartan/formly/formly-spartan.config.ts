import { ConfigOption } from '@ngx-formly/core';
import { FormlySpartanCheckbox } from './checkbox.type';
import { FormlySpartanFormField } from './form-field.wrapper';
import { FormlySpartanGroup } from './group.type';
import { FormlySpartanInput } from './input.type';
import { FormlySpartanMulticheckbox } from './multicheckbox.type';
import { FormlySpartanRadio } from './radio.type';
import { FormlySpartanSelect } from './select.type';
import { FormlySpartanTextarea } from './textarea.type';
import { FormlySpartanSwitch } from './switch.type';
import { FormlySpartanSlider } from './slider.type';
import { FormlySpartanNativeSelect } from './native-select.type';
import { FormlySpartanAutocomplete } from './autocomplete.type';
import { FormlySpartanCombobox } from './combobox.type';
import { FormlySpartanInputOtp } from './input-otp.type';
import { FormlySpartanToggleGroup } from './toggle-group.type';
import { FormlySpartanDatePicker } from './date-picker.type';
import { FormlySpartanFieldset } from './fieldset.wrapper';
import { FormlySpartanCard } from './card.wrapper';
import { FormlySpartanCollapsible } from './collapsible.wrapper';
import { FormlySpartanTabs } from './tabs.type';
import { FormlySpartanAccordion } from './accordion.type';
import { FormlySpartanSeparator } from './separator.type';
import { FormlySpartanButton } from './button.type';
import { inheritDisabled } from './formly-spartan-disabled';

export function withFormlySpartan(): ConfigOption[] {
  return [
    {
      extensions: [{ name: 'spartan-disabled', extension: inheritDisabled }],
      wrappers: [
        { name: 'form-field', component: FormlySpartanFormField },
        { name: 'fieldset', component: FormlySpartanFieldset },
        { name: 'card', component: FormlySpartanCard },
        { name: 'collapsible', component: FormlySpartanCollapsible },
      ],
      types: [
        { name: 'formly-group', component: FormlySpartanGroup },
        { name: 'input', component: FormlySpartanInput, wrappers: ['form-field'] },
        { name: 'string', extends: 'input' },
        { name: 'number', extends: 'input', defaultOptions: { props: { type: 'number' } } },
        { name: 'integer', extends: 'input', defaultOptions: { props: { type: 'number' } } },
        { name: 'textarea', component: FormlySpartanTextarea, wrappers: ['form-field'] },
        { name: 'checkbox', component: FormlySpartanCheckbox, wrappers: ['form-field'] },
        { name: 'boolean', extends: 'checkbox' },
        { name: 'radio', component: FormlySpartanRadio, wrappers: ['form-field'] },
        { name: 'select', component: FormlySpartanSelect, wrappers: ['form-field'] },
        { name: 'enum', extends: 'select' },
        { name: 'multicheckbox', component: FormlySpartanMulticheckbox, wrappers: ['form-field'] },
        { name: 'toggle', component: FormlySpartanSwitch, wrappers: ['form-field'] },
        { name: 'slider', component: FormlySpartanSlider, wrappers: ['form-field'] },
        { name: 'native-select', component: FormlySpartanNativeSelect, wrappers: ['form-field'] },
        { name: 'autocomplete', component: FormlySpartanAutocomplete, wrappers: ['form-field'] },
        { name: 'combobox', component: FormlySpartanCombobox, wrappers: ['form-field'] },
        { name: 'input-otp', component: FormlySpartanInputOtp, wrappers: ['form-field'] },
        { name: 'toggle-group', component: FormlySpartanToggleGroup, wrappers: ['form-field'] },
        { name: 'datepicker', component: FormlySpartanDatePicker, wrappers: ['form-field'] },
        { name: 'tabs', component: FormlySpartanTabs },
        { name: 'accordion', component: FormlySpartanAccordion },
        { name: 'separator', component: FormlySpartanSeparator },
        { name: 'button', component: FormlySpartanButton, wrappers: ['form-field'] },
      ],
    },
  ];
}
