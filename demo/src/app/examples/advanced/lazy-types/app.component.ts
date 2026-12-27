import { Component, signal } from '@angular/core';
import { ReactiveFormsModule, UntypedFormGroup } from '@angular/forms';
import { FormlyFieldConfig, FormlyForm, FormlyFormOptions } from '@ngx-formly/core';

@Component({
  selector: 'formly-app-example',
  templateUrl: './app.component.html',
  imports: [ReactiveFormsModule, FormlyForm],
})
export class AppComponent {
  readonly opened = signal(false);
  form = new UntypedFormGroup({});
  model = {};
  options: FormlyFormOptions = {};

  fields: FormlyFieldConfig[] = [
    {
      wrappers: ['panel'],
      props: { label: 'Review' },
      fieldGroup: [
        {
          key: 'title',
          type: 'input',
          props: { label: 'Title', required: true },
        },
        {
          key: 'rating',
          type: 'rating',
          props: { label: 'Rating' },
        },
      ],
    },
  ];

  submit() {
    if (this.form.valid) {
      alert(JSON.stringify(this.model));
    }
  }
}
