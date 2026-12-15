import { Provider } from '@angular/core';
import { metadata, REQUIRED } from '@angular/forms/signals';
import { ɵFORMLY_SIGNAL_FORMS, ɵFormlyFieldConfigCache, ɵgetFieldValue } from '@ngx-formly/core';
import { FormlySignalFormControl } from './signal-form-control';

function createSignalControl(field: ɵFormlyFieldConfigCache): FormlySignalFormControl {
  // Validation runs through Formly's validators; this only exposes `required()` on the field tree,
  // merged over the visible fields that share the control.
  const control: FormlySignalFormControl & ɵFormlyFieldConfigCache['formControl'] = new FormlySignalFormControl(
    ɵgetFieldValue(field),
    !!field.props.disabled,
    (p, validated) =>
      metadata(p, REQUIRED, () => {
        validated();
        return !!control._fields?.some((f) => !f._hide && f.props?.required);
      }),
    field.options._injector,
    field.modelOptions.updateOn,
  );

  return control;
}

/**
 * Creates signal form controls for the keyed leaf fields of the forms in this injector.
 * Set `options.signalForms` to `false` to keep `FormControl` in a single form.
 * @experimental
 */
export function provideFormlySignals(): Provider {
  return { provide: ɵFORMLY_SIGNAL_FORMS, useValue: createSignalControl };
}
