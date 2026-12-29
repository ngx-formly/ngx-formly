import { Component } from '@angular/core';
import { UntypedFormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormlyFormOptions, FormlyFieldConfig } from '@ngx-formly/core';
import { FormlyForm } from '@ngx-formly/core';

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
      key: 'Align',
      type: 'toggle-group',
      props: {
        label: 'Alignment',
        variant: 'outline',
        required: true,
        options: [
          { label: 'Left', value: 'left' },
          { label: 'Center', value: 'center' },
          { label: 'Right', value: 'right' },
        ],
      },
    },
    {
      key: 'Style',
      type: 'toggle-group',
      props: {
        label: 'Style',
        description: 'Pick any',
        multiple: true,
        variant: 'outline',
        options: [
          { label: 'Bold', value: 'bold' },
          { label: 'Italic', value: 'italic' },
          { label: 'Underline', value: 'underline' },
        ],
      },
    },
  ];
}
