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
      type: 'accordion',
      fieldGroup: [
        {
          props: { label: 'Contact', expanded: true },
          fieldGroup: [
            { key: 'email', type: 'input', props: { label: 'Email', required: true } },
            { key: 'newsletter', type: 'checkbox', props: { label: 'Send me the newsletter' } },
          ],
        },
        {
          props: { label: 'Delivery' },
          fieldGroup: [
            { key: 'street', type: 'input', props: { label: 'Street', required: true } },
            { key: 'town', type: 'input', props: { label: 'Town', required: true } },
          ],
        },
        {
          props: { label: 'Newsletter topics' },
          expressions: { hide: '!model?.newsletter' },
          fieldGroup: [
            {
              key: 'topics',
              type: 'multicheckbox',
              props: {
                label: 'Topics',
                type: 'array',
                options: [
                  { value: 'news', label: 'News' },
                  { value: 'offers', label: 'Offers' },
                ],
              },
            },
          ],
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
