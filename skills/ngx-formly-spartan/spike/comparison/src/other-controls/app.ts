import { Component } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { FormlyFieldConfig, FormlyForm } from '@ngx-formly/core';
import { langs, RawForm, rawForm } from './raw-form';
const q = location.search;
if (q.includes('dark')) document.documentElement.classList.add('dark');
const options = langs.map((l) => ({ label: l, value: l.slice(0, 2).toLowerCase() }));
const p = (label: string, x = {}) => ({ label, required: true, ...x });
const d = (n: number) => new Date(2026, 5, n);
@Component({
  imports: [FormlyForm, RawForm],
  selector: 'app-root',
  template: `<main class="mx-auto grid max-w-4xl grid-cols-2 items-start gap-8 p-8">
    <section>
      <h2 class="text-muted-foreground mb-3 text-sm">Raw spartan</h2>
      <div id="raw" class="rounded-xl border p-6"><app-raw-form [form]="raw" /></div>
    </section>
    <section>
      <h2 class="text-muted-foreground mb-3 text-sm">Formly, from the agent's components</h2>
      <div id="formly" class="rounded-xl border p-6">
        <form><formly-form [form]="form" [fields]="fields" [model]="model" /></form>
      </div>
    </section>
  </main>`,
})
export class App {
  raw = rawForm();
  form = new FormGroup({});
  model: any = { slider: 40 };
  fields: FormlyFieldConfig[] = [
    { key: 'sw', type: 'switch', props: p('Notifications') },
    { key: 'slider', type: 'slider', props: { label: 'Volume' } },
    { key: 'native', type: 'native-select', props: p('Native select', { options, placeholder: 'Pick one' }) },
    { key: 'toggle', type: 'toggle-group', props: p('Toggle group', { options }) },
    { key: 'otp', type: 'input-otp', props: p('Code') },
    { key: 'combo', type: 'combobox', props: p('Combobox', { options, placeholder: 'Pick one' }) },
    { key: 'auto', type: 'autocomplete', props: p('Autocomplete', { options, placeholder: 'Type here' }) },
    { key: 'date', type: 'date-picker', props: p('Date', { placeholder: 'Pick a date' }) },
    { key: 'range', type: 'date-range-picker', props: p('Date range', { placeholder: 'Pick dates' }) },
  ];
  constructor() {
    (window as any).app = this;
    if (q.includes('errors')) {
      this.raw.markAllAsTouched();
      setTimeout(() => this.form.markAllAsTouched());
    }
    if (q.includes('filled')) {
      const v = {
        sw: true,
        native: 'French',
        toggle: 'French',
        otp: '123456',
        combo: 'French',
        auto: 'French',
        date: d(10),
        range: [d(10), d(12)],
      };
      this.raw.patchValue(v);
      this.model = { slider: 40, ...v, native: 'fr', toggle: 'fr', combo: 'fr', auto: 'fr' };
    }
  }
}
