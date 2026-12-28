import { Component } from '@angular/core';
import { UntypedFormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormlyFieldConfig } from '@ngx-formly/core';
import { FormlyForm } from '@ngx-formly/core';

@Component({
  selector: 'formly-app-example',
  templateUrl: './app.component.html',
  imports: [ReactiveFormsModule, FormlyForm],
})
export class AppComponent {
  form = new UntypedFormGroup({});
  model = {};
  fields: FormlyFieldConfig[] = [
    {
      key: 'text',
      type: 'input',
      props: {
        label: 'Text',
        placeholder: 'Type here to see the other field become enabled...',
      },
    },
    {
      key: 'text2',
      type: 'input',
      props: {
        label: 'Hey!',
        placeholder: 'This one is disabled if there is no text in the other input',
      },
      expressions: {
        'props.disabled': '!model?.text',
      },
    },
    {
      key: 'protected',
      expressions: { 'props.disabled': (field) => !field.parent.model.text },
      fieldGroup: [
        {
          key: 'value',
          type: 'input',
          props: { label: 'Always disabled', placeholder: 'Stays disabled when its parent becomes enabled' },
          expressions: { 'props.disabled': () => true },
        },
        {
          key: 'nested',
          expressions: { 'props.disabled': () => true },
          fieldGroup: [
            {
              key: 'value',
              type: 'input',
              props: {
                label: 'Disabled by its group',
                placeholder: 'Stays disabled when the outer group becomes enabled',
              },
            },
          ],
        },
      ],
    },
    {
      key: 'address',
      fieldGroup: [
        {
          key: 'location',
          fieldGroup: [
            {
              key: 'city',
              type: 'input',
              props: {
                label: 'Nested field reading the main model',
                placeholder: 'This one is disabled if there is no text in the first input',
              },
              expressions: { 'props.disabled': '!field.root.model.text' },
            },
          ],
        },
      ],
    },
    {
      props: { label: 'Container group (cascadeDisabled: false)' },
      cascadeDisabled: false,
      expressions: { 'props.disabled': '!model?.text' },
      fieldGroup: [
        {
          key: 'independent',
          type: 'input',
          props: {
            label: 'Independent child',
            placeholder: 'Stays enabled even when container group disabled is true',
          },
        },
      ],
    },
  ];

  submit() {
    alert(JSON.stringify(this.model));
  }
}
