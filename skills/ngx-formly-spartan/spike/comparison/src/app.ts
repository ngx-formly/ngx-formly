import { Component } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { FormlyFieldConfig, FormlyForm } from '@ngx-formly/core';
import { filled, languages, plans, topics } from './data';
import { RawForm, rawForm } from './raw-form';

const state = new URLSearchParams(location.search).get('state') ?? 'empty';
if (location.search.includes('dark')) document.documentElement.classList.add('dark');

@Component({
  imports: [FormlyForm, RawForm],
  selector: 'app-root',
  template: `
    <main class="mx-auto grid max-w-4xl grid-cols-2 items-start gap-8 p-8">
      <section>
        <h2 class="text-muted-foreground mb-3 text-sm">Raw spartan</h2>
        <div id="raw" class="rounded-xl border p-6"><app-raw-form [form]="raw" /></div>
      </section>
      <section>
        <h2 class="text-muted-foreground mb-3 text-sm">{{ title }}</h2>
        <div id="formly" class="rounded-xl border p-6">
          <form><formly-form [form]="form" [fields]="fields" [model]="model" /></form>
        </div>
      </section>
    </main>
  `,
})
export class App {
  title = location.search.includes('after') ? "Formly, from the agent's components" : 'Formly, before the look rules';
  raw = rawForm();
  form = new FormGroup({});
  model: any = state === 'filled' ? structuredClone(filled) : {};
  fields: FormlyFieldConfig[] = [
    {
      key: 'name',
      type: 'input',
      props: {
        label: 'Name',
        placeholder: 'Ada Lovelace',
        description: 'This is your public display name.',
        required: true,
      },
    },
    { key: 'about', type: 'textarea', props: { label: 'About you', placeholder: "I'm a software engineer..." } },
    {
      key: 'language',
      type: 'select',
      props: { label: 'Language', placeholder: 'Select a language', options: languages, required: true },
    },
    {
      key: 'plan',
      type: 'radio',
      props: { label: 'Plan', description: 'You can change your plan at any time.', options: plans, required: true },
    },
    {
      key: 'topics',
      type: 'multicheckbox',
      props: { type: 'array', label: 'Email me about', required: true, options: topics },
    },
    { key: 'terms', type: 'checkbox', props: { label: 'I accept the terms', required: true } },
  ];
  constructor() {
    if (state === 'grid')
      this.fields = [
        {
          fieldGroupClassName: 'grid grid-cols-2 gap-4',
          fieldGroup: [
            { key: 'first', type: 'input', props: { label: 'First name' } },
            { key: 'last', type: 'input', props: { label: 'Last name' } },
          ],
        },
        { key: 'hidden', type: 'input', hide: true, props: { label: 'Hidden' } },
        { key: 'email', type: 'input', props: { label: 'Email' } },
      ];
    if (state === 'filled') this.raw.patchValue(filled);
    if (state === 'errors') {
      this.raw.markAllAsTouched();
      setTimeout(() => this.form.markAllAsTouched());
    }
  }
}
