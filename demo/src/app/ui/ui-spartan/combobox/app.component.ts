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
      key: 'Combobox',
      type: 'combobox',
      props: {
        label: 'Combobox',
        placeholder: 'Search a city',
        description: 'Accepts only the listed options',
        required: true,
        showClear: true,
        options: [
          { label: 'Paris', value: 'paris', group: 'France' },
          { label: 'Lyon', value: 'lyon', group: 'France' },
          { label: 'Oslo', value: 'oslo', group: 'Norway' },
          { label: 'Bergen', value: 'bergen', group: 'Norway' },
        ],
      },
    },
  ];
}
