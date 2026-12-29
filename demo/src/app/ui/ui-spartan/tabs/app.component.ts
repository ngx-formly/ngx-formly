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
    {
      type: 'tabs',
      fieldGroup: [
        {
          props: { label: 'Personal data' },
          fieldGroup: [
            { key: 'firstname', type: 'input', props: { label: 'First name', required: true } },
            { key: 'age', type: 'number', props: { label: 'Age', required: true } },
          ],
        },
        {
          props: { label: 'Destination' },
          fieldGroup: [{ key: 'country', type: 'input', props: { label: 'Country', required: true } }],
        },
        {
          props: { label: 'Day of the trip' },
          fieldGroup: [{ key: 'day', type: 'datepicker', props: { label: 'Day of the trip', required: true } }],
        },
      ],
    },
    { type: 'button', props: { text: 'Submit', type: 'submit' } },
  ];

  submit() {
    if (this.form.valid) {
      alert(JSON.stringify(this.model));
    }
  }
}
