import appConfigSource from './app.config.ts?raw' with { loader: 'text' };
import formlySpartanConfigSource from './formly/formly-spartan.config.ts?raw' with { loader: 'text' };
import formFieldWrapperSource from './formly/form-field.wrapper.ts?raw' with { loader: 'text' };
import inputTypeSource from './formly/input.type.ts?raw' with { loader: 'text' };
import textareaTypeSource from './formly/textarea.type.ts?raw' with { loader: 'text' };
import checkboxTypeSource from './formly/checkbox.type.ts?raw' with { loader: 'text' };
import radioTypeSource from './formly/radio.type.ts?raw' with { loader: 'text' };
import selectTypeSource from './formly/select.type.ts?raw' with { loader: 'text' };
import nativeSelectTypeSource from './formly/native-select.type.ts?raw' with { loader: 'text' };
import datePickerTypeSource from './formly/date-picker.type.ts?raw' with { loader: 'text' };
import switchTypeSource from './formly/switch.type.ts?raw' with { loader: 'text' };
import sliderTypeSource from './formly/slider.type.ts?raw' with { loader: 'text' };
import autocompleteTypeSource from './formly/autocomplete.type.ts?raw' with { loader: 'text' };
import comboboxTypeSource from './formly/combobox.type.ts?raw' with { loader: 'text' };
import inputOtpTypeSource from './formly/input-otp.type.ts?raw' with { loader: 'text' };
import toggleGroupTypeSource from './formly/toggle-group.type.ts?raw' with { loader: 'text' };
import sectionSource from './formly/formly-spartan-section.ts?raw' with { loader: 'text' };
import tabsTypeSource from './formly/tabs.type.ts?raw' with { loader: 'text' };
import accordionTypeSource from './formly/accordion.type.ts?raw' with { loader: 'text' };
import cardWrapperSource from './formly/card.wrapper.ts?raw' with { loader: 'text' };
import fieldsetWrapperSource from './formly/fieldset.wrapper.ts?raw' with { loader: 'text' };
import collapsibleWrapperSource from './formly/collapsible.wrapper.ts?raw' with { loader: 'text' };
import separatorTypeSource from './formly/separator.type.ts?raw' with { loader: 'text' };
import buttonTypeSource from './formly/button.type.ts?raw' with { loader: 'text' };
import { CommonExampleConfigs } from '../common';
import { DatepickerExampleConfig } from '../common/datepicker';
import { NativeSelectExampleConfig } from '../common/native-select';
import { SliderExampleConfig } from '../common/slider';
import { ToggleExampleConfig } from '../common/toggle';
import { AccordionExampleConfig } from './accordion/example';
import { AutocompleteExampleConfig } from './autocomplete/example';
import { ButtonExampleConfig } from './button/example';
import { CardExampleConfig } from './card/example';
import { ComboboxExampleConfig } from './combobox/example';
import { InputOtpExampleConfig } from './input-otp/example';
import { TabsExampleConfig } from './tabs/example';
import { ToggleGroupExampleConfig } from './toggle-group/example';

/** The created field types and wrappers behind each example. */
const typeFiles: Record<string, { file: string; filecontent: string }[]> = {
  'Input type': [{ file: 'input.type.ts', filecontent: inputTypeSource }],
  'Number type': [{ file: 'input.type.ts', filecontent: inputTypeSource }],
  'Textarea type': [{ file: 'textarea.type.ts', filecontent: textareaTypeSource }],
  'Checkbox type': [{ file: 'checkbox.type.ts', filecontent: checkboxTypeSource }],
  'Radio type': [{ file: 'radio.type.ts', filecontent: radioTypeSource }],
  'Select type': [{ file: 'select.type.ts', filecontent: selectTypeSource }],
  'NativeSelect type': [{ file: 'native-select.type.ts', filecontent: nativeSelectTypeSource }],
  'Datepicker type': [{ file: 'date-picker.type.ts', filecontent: datePickerTypeSource }],
  'Toggle type': [{ file: 'switch.type.ts', filecontent: switchTypeSource }],
  'Slider type': [{ file: 'slider.type.ts', filecontent: sliderTypeSource }],
  'Autocomplete type': [{ file: 'autocomplete.type.ts', filecontent: autocompleteTypeSource }],
  'Combobox type': [{ file: 'combobox.type.ts', filecontent: comboboxTypeSource }],
  'Input OTP type': [{ file: 'input-otp.type.ts', filecontent: inputOtpTypeSource }],
  'Toggle group type': [{ file: 'toggle-group.type.ts', filecontent: toggleGroupTypeSource }],
  'Tabs type': [
    { file: 'tabs.type.ts', filecontent: tabsTypeSource },
    { file: 'formly-spartan-section.ts', filecontent: sectionSource },
  ],
  'Accordion type': [
    { file: 'accordion.type.ts', filecontent: accordionTypeSource },
    { file: 'formly-spartan-section.ts', filecontent: sectionSource },
  ],
  'Card, fieldset and collapsible wrappers': [
    { file: 'card.wrapper.ts', filecontent: cardWrapperSource },
    { file: 'fieldset.wrapper.ts', filecontent: fieldsetWrapperSource },
    { file: 'collapsible.wrapper.ts', filecontent: collapsibleWrapperSource },
    { file: 'separator.type.ts', filecontent: separatorTypeSource },
    { file: 'formly-spartan-section.ts', filecontent: sectionSource },
  ],
  'Button type and input add-ons': [
    { file: 'button.type.ts', filecontent: buttonTypeSource },
    { file: 'input.type.ts', filecontent: inputTypeSource },
  ],
};

export const examples = [
  ...CommonExampleConfigs,
  NativeSelectExampleConfig,
  DatepickerExampleConfig,
  ToggleExampleConfig,
  SliderExampleConfig,
  AutocompleteExampleConfig,
  ComboboxExampleConfig,
  InputOtpExampleConfig,
  ToggleGroupExampleConfig,
  ButtonExampleConfig,
  CardExampleConfig,
  TabsExampleConfig,
  AccordionExampleConfig,
].map((example) => ({
  ...example,
  // The examples need the project's own helm components, which StackBlitz doesn't have.
  stackblitz: false,
  files: [
    ...example.files.filter(({ file }) => file !== 'app.config.ts'),
    ...typeFiles[example.title],
    { file: 'form-field.wrapper.ts', filecontent: formFieldWrapperSource },
    { file: 'formly-spartan.config.ts', filecontent: formlySpartanConfigSource },
    { file: 'app.config.ts', filecontent: appConfigSource },
  ],
}));
