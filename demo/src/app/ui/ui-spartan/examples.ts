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
import { CommonExampleConfigs } from '../common';
import { DatepickerExampleConfig } from '../common/datepicker';
import { NativeSelectExampleConfig } from '../common/native-select';
import { SliderExampleConfig } from '../common/slider';
import { ToggleExampleConfig } from '../common/toggle';
import { AutocompleteExampleConfig } from './autocomplete/example';

/** The created field type behind each example. */
const typeFiles: Record<string, { file: string; filecontent: string }> = {
  'Input type': { file: 'input.type.ts', filecontent: inputTypeSource },
  'Number type': { file: 'input.type.ts', filecontent: inputTypeSource },
  'Textarea type': { file: 'textarea.type.ts', filecontent: textareaTypeSource },
  'Checkbox type': { file: 'checkbox.type.ts', filecontent: checkboxTypeSource },
  'Radio type': { file: 'radio.type.ts', filecontent: radioTypeSource },
  'Select type': { file: 'select.type.ts', filecontent: selectTypeSource },
  'NativeSelect type': { file: 'native-select.type.ts', filecontent: nativeSelectTypeSource },
  'Datepicker type': { file: 'date-picker.type.ts', filecontent: datePickerTypeSource },
  'Toggle type': { file: 'switch.type.ts', filecontent: switchTypeSource },
  'Slider type': { file: 'slider.type.ts', filecontent: sliderTypeSource },
  'Autocomplete type': { file: 'autocomplete.type.ts', filecontent: autocompleteTypeSource },
};

export const examples = [
  ...CommonExampleConfigs,
  NativeSelectExampleConfig,
  DatepickerExampleConfig,
  ToggleExampleConfig,
  SliderExampleConfig,
  AutocompleteExampleConfig,
].map((example) => ({
  ...example,
  // The examples need the project's own helm components, which StackBlitz doesn't have.
  stackblitz: false,
  files: [
    ...example.files.filter(({ file }) => file !== 'app.config.ts'),
    typeFiles[example.title],
    { file: 'form-field.wrapper.ts', filecontent: formFieldWrapperSource },
    { file: 'formly-spartan.config.ts', filecontent: formlySpartanConfigSource },
    { file: 'app.config.ts', filecontent: appConfigSource },
  ],
}));
