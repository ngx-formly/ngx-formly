/**
 * Behaviour checks for the Formly spartan field types the skill creates.
 * Copy this file next to the created code and run it with the workspace's test runner.
 * Only formatting and the adaptations the skill lists may change: it checks behaviour, not markup details.
 */
import { Component, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormlyFieldConfig, FormlyForm, FormlyFormOptions, provideFormlyCore } from '@ngx-formly/core';
import { provideFormlySignals } from '@ngx-formly/core/signals';
import { of, Subject } from 'rxjs';
import { withFormlySpartan } from './formly-spartan.config';

// DOM APIs the helm overlay and select need, which jsdom and happy-dom may lack.
globalThis.ResizeObserver ??= class {
  observe() {
    // not needed in tests
  }
  unobserve() {
    // not needed in tests
  }
  disconnect() {
    // not needed in tests
  }
} as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= function () {
  // not needed in tests
};

@Component({
  selector: 'formly-spartan-behaviour-host',
  imports: [ReactiveFormsModule, FormlyForm],
  template: `
    <form [formGroup]="form">
      <formly-form [form]="form" [fields]="fields" [model]="model" [options]="options" />
    </form>
  `,
})
class Host {
  form = new FormGroup({});
  fields: FormlyFieldConfig[] = [];
  model: Record<string, unknown> = {};
  options: FormlyFormOptions = {};
}

const modes: [string, Provider[]][] = [
  ['Reactive Forms', []],
  ['Signal Forms', [provideFormlySignals()]],
];

const plans = [
  { label: 'Free', value: 'free' },
  { label: 'Pro', value: 'pro' },
];

type PickOption = (
  index: number,
  field: FormlyFieldConfig,
  el: HTMLElement,
  settle: () => Promise<void>,
) => Promise<void>;

describe.each(modes)('Formly spartan field types (%s)', (_mode, extraProviders) => {
  async function render(fields: FormlyFieldConfig[], model: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({
      imports: [Host],
      providers: [
        ...extraProviders,
        provideFormlyCore([
          ...withFormlySpartan(),
          { validationMessages: [{ name: 'required', message: 'This field is required' }] },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.fields = fields;
    fixture.componentInstance.model = model;
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const host = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, host, el, settle };
  }

  const errorOf = (el: HTMLElement, field: FormlyFieldConfig) =>
    el.querySelector<HTMLElement>(`#${field.id}-formly-validation-error`);
  const fieldOf = (el: HTMLElement, field: FormlyFieldConfig) =>
    document.getElementById(field.id!)!.closest<HTMLElement>('[data-slot=field]');
  const labelOf = (el: HTMLElement, field: FormlyFieldConfig) =>
    el.querySelector<HTMLLabelElement>(`label[for="${field.id}"]`);
  const submit = async (el: HTMLElement, settle: () => Promise<void>) => {
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
  };

  // Checks that several types share. When you remove a type's block, keep the ones the other blocks still use.

  /** Checkbox, radio and select: going back to the committed value is a change, even before the control is updated. */
  async function expectRevertReported(type: string, first: unknown, second: unknown, pick: PickOption) {
    const change = vi.fn();
    const props = { label: 'Plan', options: plans, change };
    const f: FormlyFieldConfig = { key: 'plan', type, modelOptions: { updateOn: 'submit' }, props };
    const { el, settle } = await render([f], { plan: first });
    await pick(1, f, el, settle);
    await pick(0, f, el, settle);
    expect(change.mock.calls.map(([, value]) => value)).toEqual([second, first]);
  }

  /** The checks from here on are for multicheckbox and radio. */
  async function expectGroupLabelled(type: string) {
    const f: FormlyFieldConfig = { key: 'plan', type, props: { label: 'Plan', options: plans } };
    const { el } = await render([f]);
    const group = el.querySelector('input, button')!.closest('[role=group][id], [role=radiogroup]')!;
    expect(group.id).toBe(f.id);
    expect(group.getAttribute('aria-labelledby')).toBe(`${f.id}-label`);
    expect(document.getElementById(`${f.id}-label`)?.textContent).toContain('Plan');
  }

  /** Leaving a required field empty shows its error. */
  async function expectTouchedOnLeave(type: string) {
    const props = { label: 'Plan', options: plans, required: true };
    const f: FormlyFieldConfig = { key: 'plan', type, props };
    const { el, settle } = await render([f]);
    const [first, second] = Array.from(el.querySelectorAll<HTMLElement>('input, button'));
    first.focus();
    second.focus();
    second.blur();
    await settle();
    expect(f.formControl!.touched).toBe(true);
    expect(errorOf(el, f)).not.toBeNull();
  }

  async function expectDescriptionFirst(type: string) {
    const props = { label: 'Plan', description: 'Change it at any time', options: plans };
    const f: FormlyFieldConfig = { key: 'plan', type, props };
    const { el } = await render([f]);
    const description = document.getElementById(`${f.id}-description`)!;
    const option = el.querySelector('input, button')!;
    expect(description.compareDocumentPosition(option)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  }

  async function expectTabindexOnOptions(type: string) {
    const f: FormlyFieldConfig = { key: 'plan', type, props: { label: 'Plan', options: plans, tabindex: -1 } };
    const { el, settle } = await render([f]);
    await settle();
    const controls = Array.from(el.querySelectorAll('input, button'));
    expect(controls.map((control) => control.getAttribute('tabindex'))).toEqual(['-1', '-1']);
    expect(el.querySelectorAll('[tabindex]').length).toBe(2);
  }

  async function expectLateOptionsFocused(type: string) {
    const options = new Subject<typeof plans>();
    const f: FormlyFieldConfig = { key: 'plan', type, focus: true, props: { label: 'Plan', options } };
    const { el, settle } = await render([f]);
    options.next(plans);
    await settle();
    await settle();
    expect(document.activeElement).toBe(el.querySelector('input, button'));
  }

  describe('group', () => {
    // Needs no field type of its own, because the project may not have an input.
    const field = (): FormlyFieldConfig => ({ key: 'name', template: '<span class="content"></span>' });
    const groupOf = (el: HTMLElement) => el.querySelector('.content')!.closest<HTMLElement>('[data-slot=field-group]');

    it('spaces fields with the helm field group', async () => {
      const { el } = await render([field()]);
      expect(groupOf(el)).not.toBeNull();
    });

    it('applies fieldGroupClassName', async () => {
      const { el } = await render([{ fieldGroupClassName: 'grid grid-cols-2', fieldGroup: [field()] }]);
      expect(groupOf(el)?.classList).toContain('grid-cols-2');
      expect(groupOf(el)?.classList).not.toContain('flex');
    });
  });

  describe('input', () => {
    const field = (): FormlyFieldConfig => ({
      key: 'name',
      type: 'input',
      props: { label: 'Name', description: 'Your full name', required: true },
    });

    it('links the label and description to the input', async () => {
      const f = field();
      const { el } = await render([f]);
      const input = document.getElementById(f.id!) as HTMLInputElement;
      expect(input.tagName).toBe('INPUT');
      expect(labelOf(el, f)?.textContent).toContain('Name');
      expect(labelOf(el, f)?.id).toBe(`${f.id}-label`);
      expect(input.getAttribute('aria-describedby')).toContain(`${f.id}-description`);
      expect(document.querySelectorAll(`#${f.id}`).length).toBe(1);
    });

    it('shows Formly errors only after the field is touched', async () => {
      const f = field();
      const { el, settle } = await render([f]);
      const input = document.getElementById(f.id!) as HTMLInputElement;
      expect(errorOf(el, f)).toBeNull();
      expect(fieldOf(el, f)?.getAttribute('data-matches-spartan-invalid')).toBeNull();

      input.focus();
      input.blur();
      await settle();

      expect(f.formControl!.touched).toBe(true);
      expect(errorOf(el, f)?.textContent).toContain('This field is required');
      expect(fieldOf(el, f)?.getAttribute('data-matches-spartan-invalid')).toBe('true');
      expect(input.getAttribute('data-matches-spartan-invalid')).toBe('true');
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toContain(`${f.id}-formly-validation-error`);
    });

    it('shows errors when the form is submitted', async () => {
      const f = field();
      const { el, settle } = await render([f]);
      await submit(el, settle);
      expect(errorOf(el, f)?.textContent).toContain('This field is required');
      expect((document.getElementById(f.id!) as HTMLElement).getAttribute('aria-invalid')).toBe('true');
    });

    it('follows validation.show set after rendering', async () => {
      const f = field();
      const { el, host, settle } = await render([f]);
      f.validation = { show: true };
      host.options.detectChanges!(f);
      await settle();
      expect(errorOf(el, f)).not.toBeNull();
      expect(fieldOf(el, f)?.getAttribute('data-matches-spartan-invalid')).toBe('true');
    });

    it('follows a custom showValidation option', async () => {
      const f = field();
      const { el, host, settle } = await render([f]);
      host.options.showValidation = () => true;
      host.options.detectChanges!(f);
      await settle();
      expect(errorOf(el, f)).not.toBeNull();
    });

    it('applies disabled from an expression', async () => {
      const lock: FormlyFieldConfig = { key: 'locked', type: 'input', props: { label: 'Lock' } };
      const f: FormlyFieldConfig = {
        ...field(),
        expressions: { 'props.disabled': (fc: FormlyFieldConfig) => !!fc.model?.locked },
      };
      const { el, settle } = await render([lock, f]);
      const input = document.getElementById(f.id!) as HTMLInputElement;
      expect(input.disabled).toBe(false);
      const lockInput = document.getElementById(lock.id!) as HTMLInputElement;
      lockInput.value = 'yes';
      lockInput.dispatchEvent(new Event('input'));
      await settle();
      expect((document.getElementById(f.id!) as HTMLInputElement).disabled).toBe(true);
      expect(fieldOf(el, f)?.getAttribute('data-disabled')).toBe('true');
    });

    it('calls props.focus and sets field.focus', async () => {
      const onFocus = vi.fn();
      const f: FormlyFieldConfig = { ...field(), props: { ...field().props, focus: onFocus } };
      const { settle } = await render([f]);
      document.getElementById(f.id!)!.focus();
      await settle();
      expect(onFocus).toHaveBeenCalled();
      expect(f.focus).toBe(true);
    });

    it('writes typed values to the model', async () => {
      const f = field();
      const { host, settle } = await render([f]);
      const input = document.getElementById(f.id!) as HTMLInputElement;
      input.value = 'Ada';
      input.dispatchEvent(new Event('input'));
      await settle();
      expect(host.model['name']).toBe('Ada');
    });

    it.each(['number', 'integer'])('writes numbers to the model for the %s type', async (type) => {
      const f: FormlyFieldConfig = { key: 'age', type, props: { label: 'Age' } };
      const { host, settle } = await render([f]);
      const input = document.getElementById(f.id!) as HTMLInputElement;
      expect(input.type).toBe('number');
      input.value = '42';
      input.dispatchEvent(new Event('input'));
      await settle();
      expect(host.model['age']).toBe(42);
    });

    it('renders HTML in the label and description only with allowHtml', async () => {
      const props = { label: 'A <b class="html">label</b>', description: 'A <b class="html">description</b>' };
      const html: FormlyFieldConfig = { key: 'html', type: 'input', props: { ...props, allowHtml: true } };
      const text: FormlyFieldConfig = { key: 'text', type: 'input', props };
      const { el } = await render([html, text]);
      expect(el.querySelectorAll('b.html').length).toBe(2);
      expect(labelOf(el, text)?.textContent).toContain('<b class="html">');
    });
  });

  describe('textarea', () => {
    it('renders a textarea bound to the model', async () => {
      const f: FormlyFieldConfig = { key: 'about', type: 'textarea', props: { label: 'About', rows: 3 } };
      const { el, host, settle } = await render([f], { about: 'Hi' });
      const textarea = document.getElementById(f.id!) as HTMLTextAreaElement;
      expect(textarea.tagName).toBe('TEXTAREA');
      expect(textarea.value).toBe('Hi');
      expect(labelOf(el, f)).not.toBeNull();
      textarea.value = 'Hello';
      textarea.dispatchEvent(new Event('input'));
      await settle();
      expect(host.model['about']).toBe('Hello');
    });
  });

  describe('checkbox', () => {
    const field = (): FormlyFieldConfig => ({
      key: 'terms',
      type: 'checkbox',
      props: { label: 'Accept terms', required: true },
    });

    it('labels the focusable checkbox and keeps ids unique', async () => {
      const f = field();
      const { el } = await render([f]);
      const control = document.getElementById(f.id!)!;
      expect(control.getAttribute('role')).toBe('checkbox');
      expect(labelOf(el, f)?.textContent).toContain('Accept terms');
      expect(document.querySelectorAll(`#${f.id}`).length).toBe(1);
    });

    it('toggles the model value', async () => {
      const f = field();
      const { host, settle } = await render([f]);
      document.getElementById(f.id!)!.click();
      await settle();
      expect(host.model['terms']).toBe(true);
    });

    it('marks the field as touched on blur and shows the error', async () => {
      const f = field();
      const { el, settle } = await render([f]);
      const control = document.getElementById(f.id!)!;
      control.focus();
      control.blur();
      await settle();
      expect(f.formControl!.touched).toBe(true);
      expect(errorOf(el, f)).not.toBeNull();
      expect(control.getAttribute('aria-invalid')).toBe('true');
      expect(control.getAttribute('aria-describedby')).toContain(`${f.id}-formly-validation-error`);
    });

    it('calls props.focus when the checkbox receives focus', async () => {
      const onFocus = vi.fn();
      const f: FormlyFieldConfig = { ...field(), props: { ...field().props, focus: onFocus } };
      const { settle } = await render([f]);
      document.getElementById(f.id!)!.focus();
      await settle();
      expect(onFocus).toHaveBeenCalled();
      expect(f.focus).toBe(true);
    });

    it('follows disabled', async () => {
      const f: FormlyFieldConfig = { ...field(), props: { ...field().props, disabled: true } };
      await render([f]);
      expect((document.getElementById(f.id!) as HTMLButtonElement).disabled).toBe(true);
    });

    it('focuses the control when field.focus is set in code', async () => {
      const onFocus = vi.fn();
      const f: FormlyFieldConfig = { ...field(), focus: true, props: { ...field().props, focus: onFocus } };
      const { settle } = await render([f]);
      await settle();
      expect(document.activeElement?.id).toBe(f.id);
      expect(onFocus).toHaveBeenCalledTimes(1);
      f.focus = false;
      await settle();
      expect(document.activeElement).toBe(document.body);
    });

    it('puts aria attributes and tabindex on the button', async () => {
      const attributes = { 'aria-label': 'Named' };
      const f: FormlyFieldConfig = { key: 'plain', type: 'checkbox', props: { attributes, tabindex: -1 } };
      const { settle } = await render([f]);
      await settle();
      const control = document.getElementById(f.id!)!;
      expect(control.getAttribute('aria-label')).toBe('Named');
      expect(control.getAttribute('tabindex')).toBe('-1');
      expect(document.querySelectorAll('[tabindex="-1"]').length).toBe(1);
    });

    it('calls props.change after the model is updated', async () => {
      const seen: unknown[] = [];
      const change = (fc: FormlyFieldConfig) => seen.push(fc.formControl!.value);
      const f: FormlyFieldConfig = { ...field(), props: { ...field().props, change } };
      const { settle } = await render([f]);
      document.getElementById(f.id!)!.click();
      await settle();
      expect(seen).toEqual([true]);
    });

    it('renders HTML in the label with allowHtml', async () => {
      const f: FormlyFieldConfig = {
        key: 'terms',
        type: 'checkbox',
        props: { label: 'Accept <b class="html">terms</b>', allowHtml: true },
      };
      const { el } = await render([f]);
      expect(labelOf(el, f)?.querySelector('b.html')?.textContent).toBe('terms');
    });

    it('reports a change back to the committed value with updateOn submit', async () => {
      await expectRevertReported('checkbox', false, true, async (_index, f, _el, settle) => {
        document.getElementById(f.id!)!.click();
        await settle();
      });
    });
  });

  describe('multicheckbox', () => {
    const field = (): FormlyFieldConfig => ({
      key: 'topics',
      type: 'multicheckbox',
      props: {
        label: 'Topics',
        type: 'array',
        options: [
          { label: 'Angular', value: 'ng' },
          { label: 'Forms', value: 'forms' },
        ],
      },
    });

    it('writes selected option values as an array and calls props.change', async () => {
      const seen: unknown[] = [];
      const change = (fc: FormlyFieldConfig) => seen.push(fc.formControl!.value);
      const f: FormlyFieldConfig = { ...field(), props: { ...field().props, change } };
      const { host, settle } = await render([f]);
      document.getElementById(`${f.id}_1`)!.click();
      await settle();
      expect(host.model['topics']).toEqual(['forms']);
      expect(f.formControl!.touched).toBe(true);
      expect(seen).toEqual([['forms']]);
    });

    it('shows each option of a group', async () => {
      const options = [
        { label: 'Angular', value: 'ng', group: 'Tools' },
        { label: 'Forms', value: 'forms', group: 'Tools' },
      ];
      const f: FormlyFieldConfig = { ...field(), props: { ...field().props, options } };
      const { el, host, settle } = await render([f]);
      expect(el.querySelectorAll('[role=checkbox]').length).toBe(2);
      document.getElementById(`${f.id}_1`)!.click();
      await settle();
      expect(host.model['topics']).toEqual(['forms']);
    });

    it('focuses the control when field.focus is set in code', async () => {
      const onFocus = vi.fn();
      const f: FormlyFieldConfig = { ...field(), focus: true, props: { ...field().props, focus: onFocus } };
      const { settle } = await render([f]);
      await settle();
      expect(document.activeElement?.id).toBe(`${f.id}_0`);
      expect(onFocus).toHaveBeenCalledTimes(1);
      f.focus = false;
      await settle();
      expect(document.activeElement).toBe(document.body);
    });

    it('labels the group with the field label', () => expectGroupLabelled('multicheckbox'));

    it('shows the error when focus leaves the options', () => expectTouchedOnLeave('multicheckbox'));

    it('describes the group before its options', () => expectDescriptionFirst('multicheckbox'));

    it('puts tabindex on the options', () => expectTabindexOnOptions('multicheckbox'));

    it('focuses the first option when options load later', () => expectLateOptionsFocused('multicheckbox'));
  });

  describe('radio', () => {
    const field = (): FormlyFieldConfig => ({
      key: 'plan',
      type: 'radio',
      props: {
        label: 'Plan',
        required: true,
        options: [
          { label: 'Free', value: 'free' },
          { label: 'Pro', value: 'pro' },
        ],
      },
    });

    it('selects an option and writes it to the model', async () => {
      const f = field();
      const { el, host, settle } = await render([f]);
      expect(labelOf(el, f)).not.toBeNull();
      const second = el.querySelectorAll<HTMLInputElement>('input[type=radio]')[1];
      second.click();
      await settle();
      expect(host.model['plan']).toBe('pro');
    });

    it('shows the required error on submit and marks radios invalid', async () => {
      const f = field();
      const { el, settle } = await render([f]);
      await submit(el, settle);
      expect(errorOf(el, f)).not.toBeNull();
      const radio = el.querySelector('brn-radio')!;
      expect(radio.getAttribute('data-matches-spartan-invalid')).toBe('true');
      expect(el.querySelector('[role=radiogroup]')!.getAttribute('aria-describedby')).toContain(
        `${f.id}-formly-validation-error`,
      );
    });

    it('follows validation.show set after rendering', async () => {
      const f = field();
      const { el, host, settle } = await render([f]);
      f.validation = { show: true };
      host.options.detectChanges!(f);
      await settle();
      expect(errorOf(el, f)).not.toBeNull();
      expect(el.querySelector('brn-radio')!.getAttribute('data-matches-spartan-invalid')).toBe('true');
    });

    it('focuses the control when field.focus is set in code', async () => {
      const onFocus = vi.fn();
      const f: FormlyFieldConfig = { ...field(), focus: true, props: { ...field().props, focus: onFocus } };
      const { el, settle } = await render([f]);
      await settle();
      expect(document.activeElement).toBe(el.querySelector('input[type=radio]'));
      expect(onFocus).toHaveBeenCalledTimes(1);
      f.focus = false;
      await settle();
      expect(document.activeElement).toBe(document.body);
    });

    it('calls props.change after the model is updated', async () => {
      const seen: unknown[] = [];
      const change = (fc: FormlyFieldConfig) => seen.push(fc.formControl!.value);
      const f: FormlyFieldConfig = { ...field(), props: { ...field().props, change } };
      const { el, settle } = await render([f]);
      el.querySelectorAll<HTMLInputElement>('input[type=radio]')[1].click();
      await settle();
      expect(seen).toEqual(['pro']);
    });

    it('keeps the value when the field label is clicked', async () => {
      const f = field();
      const { el, host, settle } = await render([f], { plan: 'pro' });
      labelOf(el, f)!.click();
      await settle();
      expect(host.model['plan']).toBe('pro');
    });

    it('labels the group with the field label', () => expectGroupLabelled('radio'));

    it('shows the error when focus leaves the options', () => expectTouchedOnLeave('radio'));

    it('describes the group before its options', () => expectDescriptionFirst('radio'));

    it('puts tabindex on the options', () => expectTabindexOnOptions('radio'));

    it('focuses the first option when options load later', () => expectLateOptionsFocused('radio'));

    it('reports a change back to the committed value with updateOn submit', async () => {
      await expectRevertReported('radio', 'free', 'pro', async (index, _f, el, settle) => {
        el.querySelectorAll<HTMLInputElement>('input[type=radio]')[index].click();
        await settle();
      });
    });
  });

  describe('select', () => {
    const options = [
      { label: 'English', value: 'en' },
      { label: 'French', value: 'fr' },
    ];
    const field = (): FormlyFieldConfig => ({
      key: 'lang',
      type: 'select',
      props: { label: 'Language', options, required: true },
    });
    const items = () => Array.from(document.querySelectorAll<HTMLElement>('[role=option]'));
    const itemNamed = (label: string) => items().find((item) => item.textContent?.trim() === label)!;
    const selected = () =>
      items()
        .filter((item) => item.getAttribute('aria-selected') === 'true')
        .map((item) => item.textContent?.trim());

    it('labels the trigger and shows the selected option label', async () => {
      const f: FormlyFieldConfig = { key: 'lang', type: 'select', props: { label: 'Language', options } };
      const { el } = await render([f], { lang: 'fr' });
      const trigger = document.getElementById(f.id!)!;
      expect(trigger.tagName).toBe('BUTTON');
      expect(labelOf(el, f)).not.toBeNull();
      expect(trigger.textContent).toContain('French');
    });

    it('supports observable options', async () => {
      const f: FormlyFieldConfig = { key: 'lang', type: 'select', props: { label: 'Language', options: of(options) } };
      await render([f], { lang: 'en' });
      expect(document.getElementById(f.id!)!.textContent).toContain('English');
    });

    it('writes a picked option to the model', async () => {
      const f: FormlyFieldConfig = { key: 'lang', type: 'select', props: { label: 'Language', options } };
      const { host, settle } = await render([f]);
      document.getElementById(f.id!)!.click();
      await settle();
      const item = Array.from(document.querySelectorAll<HTMLElement>('[data-slot=select-item], hlm-select-item')).find(
        (o) => o.textContent?.includes('French'),
      );
      expect(item).toBeTruthy();
      item!.click();
      await settle();
      expect(host.model['lang']).toBe('fr');
    });

    it('marks the trigger invalid with the required error', async () => {
      const f: FormlyFieldConfig = {
        key: 'lang',
        type: 'select',
        props: { label: 'Language', options, required: true },
      };
      const { el, settle } = await render([f]);
      await submit(el, settle);
      expect(errorOf(el, f)).not.toBeNull();
      expect(document.getElementById(f.id!)!.getAttribute('data-matches-spartan-invalid')).toBe('true');
      expect(document.getElementById(f.id!)!.getAttribute('aria-describedby')).toContain(
        `${f.id}-formly-validation-error`,
      );
    });

    it('shows the error when focus leaves without opening the list', async () => {
      const f = field();
      const { el, settle } = await render([f]);
      const trigger = document.getElementById(f.id!)!;
      trigger.focus();
      expect(f.formControl!.touched).toBe(false);
      trigger.blur();
      await settle();
      expect(f.formControl!.touched).toBe(true);
      expect(errorOf(el, f)).not.toBeNull();
    });

    it('focuses the control when field.focus is set in code', async () => {
      const onFocus = vi.fn();
      const f: FormlyFieldConfig = { ...field(), focus: true, props: { ...field().props, focus: onFocus } };
      const { settle } = await render([f]);
      await settle();
      expect(document.activeElement?.id).toBe(f.id);
      expect(onFocus).toHaveBeenCalledTimes(1);
      f.focus = false;
      await settle();
      expect(document.activeElement).toBe(document.body);
    });

    it('puts aria attributes and tabindex on the button', async () => {
      const attributes = { 'aria-label': 'Named' };
      const f: FormlyFieldConfig = { key: 'plain', type: 'select', props: { attributes, tabindex: -1 } };
      const { settle } = await render([f]);
      await settle();
      const control = document.getElementById(f.id!)!;
      expect(control.getAttribute('aria-label')).toBe('Named');
      expect(control.getAttribute('tabindex')).toBe('-1');
      expect(document.querySelectorAll('[tabindex="-1"]').length).toBe(1);
    });

    it('calls props.change for picked options only, after the model is updated', async () => {
      const seen: unknown[] = [];
      const change = (fc: FormlyFieldConfig) => seen.push(fc.formControl!.value);
      const f: FormlyFieldConfig = { ...field(), props: { ...field().props, change } };
      const { settle } = await render([f], { lang: 'en' });
      f.formControl!.setValue('fr');
      await settle();
      expect(seen).toEqual([]);
      document.getElementById(f.id!)!.click();
      await settle();
      itemNamed('English').click();
      await settle();
      expect(seen).toEqual(['en']);
    });

    it.each([
      ['single', false, 'en', 'fr'],
      ['multiple', true, ['en'], ['fr']],
    ])('does not call props.change for a value set in code while the list is open (%s)', async (...args) => {
      const [, multiple, before, after] = args;
      const change = vi.fn();
      const f: FormlyFieldConfig = { ...field(), props: { ...field().props, multiple, change } };
      const { settle } = await render([f], { lang: before });
      document.getElementById(f.id!)!.click();
      await settle();
      f.formControl!.setValue(after, { emitEvent: false });
      await settle();
      expect(selected()).toEqual(['French']);
      expect(change).not.toHaveBeenCalled();
    });

    it('renders grouped and ungrouped options', async () => {
      const f: FormlyFieldConfig = {
        key: 'city',
        type: 'select',
        props: {
          label: 'City',
          options: [
            { label: 'Paris', value: 'p', group: 'France' },
            { label: 'Lyon', value: 'l', group: 'France' },
            { label: 'Rome', value: 'r' },
          ],
        },
      };
      const { host, settle } = await render([f], { city: 'l' });
      const trigger = document.getElementById(f.id!)!;
      expect(trigger.textContent).toContain('Lyon');
      trigger.click();
      await settle();
      expect(items().map((item) => item.textContent?.trim())).toEqual(['Paris', 'Lyon', 'Rome']);
      expect(items()[0].closest('[role=group]')?.textContent).toContain('France');
      itemNamed('Paris').click();
      await settle();
      expect(host.model['city']).toBe('p');
    });

    it('supports multiple', async () => {
      const f: FormlyFieldConfig = { ...field(), props: { ...field().props, multiple: true } };
      const { host, settle } = await render([f], { lang: ['en'] });
      const trigger = document.getElementById(f.id!)!;
      expect(trigger.textContent).toContain('English');
      trigger.click();
      await settle();
      expect(selected()).toEqual(['English']);
      itemNamed('French').click();
      await settle();
      expect(host.model['lang']).toEqual(['en', 'fr']);
      expect(trigger.textContent).toContain('English, French');
    });

    it('matches object values with compareWith', async () => {
      const compareWith = (a?: { id: number }, b?: { id: number }) => a?.id === b?.id;
      const objects = [
        { label: 'One', value: { id: 1 } },
        { label: 'Two', value: { id: 2 } },
      ];
      const f: FormlyFieldConfig = { key: 'item', type: 'select', props: { options: objects, compareWith } };
      const { settle } = await render([f], { item: { id: 2 } });
      const trigger = document.getElementById(f.id!)!;
      expect(trigger.textContent).toContain('Two');
      trigger.click();
      await settle();
      expect(selected()).toEqual(['Two']);
    });

    it.each([
      ['null', null],
      ['undefined', undefined],
      ['an empty string', ''],
    ])('picks an option whose value is %s by mouse and keyboard', async (_name, value) => {
      const f: FormlyFieldConfig = {
        key: 'lang',
        type: 'select',
        props: { label: 'Language', placeholder: 'Pick one', options: [{ label: 'None', value }, ...options] },
      };
      const { settle } = await render([f], { lang: 'en' });
      const trigger = document.getElementById(f.id!)!;
      const press = async (key: string, keyCode: number) => {
        trigger.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true }));
        await settle();
      };

      trigger.click();
      await settle();
      itemNamed('None').click();
      await settle();
      expect(f.formControl!.value).toBe(value);
      expect(trigger.textContent).toContain('None');

      f.formControl!.setValue('en');
      await settle();
      trigger.click();
      await settle();
      await press('ArrowUp', 38);
      await press('Enter', 13);
      expect(f.formControl!.value).toBe(value);
      expect(trigger.textContent).toContain('None');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
    });

    it('reports a change back to the committed value with updateOn submit', async () => {
      await expectRevertReported('select', 'free', 'pro', async (index, f, _el, settle) => {
        document.getElementById(f.id!)!.click();
        await settle();
        items()[index].click();
        await settle();
      });
    });

    it('does not call compareWith with an empty value', async () => {
      const compareWith = (a: { id: number }, b: { id: number }) => a.id === b.id;
      const objects = [{ label: 'One', value: { id: 1 } }];
      const f: FormlyFieldConfig = { key: 'item', type: 'select', props: { options: objects, compareWith } };
      const { settle } = await render([f]);
      document.getElementById(f.id!)!.click();
      await settle();
      expect(items().length).toBe(1);
      expect(selected()).toEqual([]);
    });

    it('does not show the raw value while options load', async () => {
      const value = { id: 2 };
      const objects = new Subject<{ label: string; value: unknown }[]>();
      const f: FormlyFieldConfig = { key: 'item', type: 'select', props: { options: objects } };
      const { settle } = await render([f], { item: value });
      const trigger = document.getElementById(f.id!)!;
      expect(trigger.textContent?.trim()).toBe('');
      objects.next([{ label: 'Two', value: f.formControl!.value }]);
      await settle();
      expect(trigger.textContent).toContain('Two');
    });

    it('treats a space as part of the search while the user types an option name', async () => {
      const cities = [
        { label: 'None', value: null },
        { label: 'New York', value: 'ny' },
      ];
      const f: FormlyFieldConfig = { key: 'city', type: 'select', props: { label: 'City', options: cities } };
      const { settle } = await render([f], { city: 'ny' });
      const trigger = document.getElementById(f.id!)!;
      const press = (key: string, keyCode: number) =>
        trigger.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true }));
      trigger.click();
      await settle();
      press('Home', 36);
      await settle();
      press('n', 78);
      press(' ', 32);
      await settle();
      expect(f.formControl!.value).toBe('ny');
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
    });
  });
});
