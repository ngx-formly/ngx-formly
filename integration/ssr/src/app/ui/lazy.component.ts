import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { FormlyFieldConfig, FormlyForm } from '@ngx-formly/core';

@Component({
  selector: 'formly-app-lazy',
  imports: [FormlyForm, JsonPipe],
  template: `
    <p>{{ f.initializing() ? 'Form loading' : 'Form ready' }}</p>
    <formly-form #f [form]="form" [model]="model()" [fields]="fields" (modelChange)="model.set($event)" />
    <pre>{{ model() | json }}</pre>
  `,
})
export class LazyComponent {
  form = new FormGroup({});
  model = signal({});
  fields: FormlyFieldConfig[] = [
    { key: 'input', type: 'input', props: { label: 'input label' } },
    { key: 'lazy', type: 'lazy', wrappers: ['lazy'], props: { placeholder: 'lazy placeholder' } },
  ];
}
