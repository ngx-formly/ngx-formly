import { Component } from '@angular/core';
import { UntypedFormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormlyForm, FormlyFormOptions, FormlyFieldConfig } from '@ngx-formly/core';

@Component({
  selector: 'formly-app-example',
  templateUrl: './app.component.html',
  imports: [ReactiveFormsModule, FormlyForm],
})
export class AppComponent {
  form = new UntypedFormGroup({});
  model = {};
  options: FormlyFormOptions = {};
  fields: FormlyFieldConfig[] = [
    { key: 'price', type: 'number', props: { label: 'Price', addonLeft: { text: '€' }, addonRight: { text: 'EUR' } } },
    {
      key: 'postcode',
      type: 'input',
      props: {
        label: 'Postcode',
        required: true,
        addonLeft: { class: 'fa fa-home' },
        addonRight: { text: 'Clear', onClick: (field: FormlyFieldConfig) => field.formControl?.setValue('') },
      },
    },
    {
      type: 'button',
      props: {
        label: 'Address',
        text: 'Look up',
        variant: 'outline',
        description: 'Fills in the town for the postcode.',
        onClick: () => this.form.get('town')?.setValue('Springfield'),
      },
      expressions: { 'props.disabled': '!model?.postcode' },
    },
    { key: 'town', type: 'input', props: { label: 'Town' } },
  ];

  submit() {
    if (this.form.valid) {
      alert(JSON.stringify(this.model));
    }
  }
}
