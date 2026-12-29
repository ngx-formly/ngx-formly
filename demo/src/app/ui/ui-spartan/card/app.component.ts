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
      key: 'address',
      wrappers: ['card'],
      props: { label: 'Address', description: 'Where we send your order.' },
      fieldGroup: [
        { key: 'town', type: 'input', props: { label: 'Town', required: true } },
        { type: 'separator' },
        {
          key: 'contact',
          wrappers: ['fieldset'],
          props: { label: 'Contact', description: 'Used for questions about the delivery.' },
          fieldGroup: [{ key: 'phone', type: 'input', props: { label: 'Phone' } }],
        },
        {
          wrappers: ['collapsible'],
          props: { label: 'Delivery notes', description: 'Anything the driver should know.' },
          fieldGroup: [{ key: 'notes', type: 'textarea', props: { label: 'Notes', rows: 3, required: true } }],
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
