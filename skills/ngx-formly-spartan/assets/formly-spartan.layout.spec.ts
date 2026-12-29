/**
 * Behaviour checks for the Formly spartan layout types and wrappers the skill creates.
 * Copy this file next to the created code and run it with the workspace's test runner.
 * Only formatting and the adaptations the skill lists may change: it checks behaviour, not markup details.
 */
import { Component, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  FieldType,
  FieldTypeConfig,
  FormlyAttributes,
  FormlyFieldConfig,
  FormlyForm,
  FormlyFormOptions,
  provideFormlyCore,
} from '@ngx-formly/core';
import { provideFormlySignals } from '@ngx-formly/core/signals';
import { BehaviorSubject } from 'rxjs';
import { withFormlySpartan } from './formly-spartan.config';

// A DOM API that spartan's tabs, accordion and collapsible need, which jsdom and happy-dom may lack.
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

/** A plain control, because the project may not have an input. */
@Component({
  selector: 'formly-spartan-layout-control',
  imports: [ReactiveFormsModule, FormlyAttributes],
  template: `<input [formControl]="formControl" [formlyAttributes]="field" />`,
})
class PlainControl extends FieldType<FieldTypeConfig> {}

/** A control whose element is a button, such as spartan's checkbox. */
@Component({
  selector: 'formly-spartan-layout-toggle',
  template: `<button type="button" class="toggle">Toggle</button>`,
})
class PlainToggle extends FieldType {}

@Component({
  selector: 'formly-spartan-layout-host',
  imports: [ReactiveFormsModule, FormlyForm],
  template: `
    <form [formGroup]="form" (ngSubmit)="submitted()">
      <formly-form [form]="form" [fields]="fields" [model]="model" [options]="options" />
    </form>
  `,
})
class Host {
  form = new FormGroup({});
  fields: FormlyFieldConfig[] = [];
  model: Record<string, unknown> = {};
  options: FormlyFormOptions = {};
  submitted = vi.fn();
}

const modes: [string, Provider[]][] = [
  ['Reactive Forms', []],
  ['Signal Forms', [provideFormlySignals()]],
];

const control = (key: string, props = {}): FormlyFieldConfig => ({ key, type: 'plain-control', props });

/** Two entries for tabs or an accordion. The control in the second one is required. */
const entries = (): FormlyFieldConfig[] => [
  { props: { label: 'Account' }, fieldGroup: [control('name')] },
  { props: { label: 'Address' }, fieldGroup: [control('city', { required: true })] },
];

describe.each(modes)('Formly spartan layout (%s)', (_mode, extraProviders) => {
  async function render(fields: FormlyFieldConfig[], model: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({
      imports: [Host],
      providers: [
        ...extraProviders,
        provideFormlyCore([
          ...withFormlySpartan(),
          {
            types: [
              { name: 'plain-control', component: PlainControl },
              { name: 'plain-toggle', component: PlainToggle },
              { name: 'custom-tabs', extends: 'tabs' },
              { name: 'custom-accordion', extends: 'accordion' },
              { name: 'custom-button', extends: 'button' },
            ],
          },
        ]),
      ],
    });
    const fixture = TestBed.createComponent(Host);
    // Attached to the page, so that elements can take focus.
    document.body.appendChild(fixture.nativeElement);
    const host = fixture.componentInstance;
    host.fields = fields;
    host.model = model;
    fixture.autoDetectChanges();
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await settle();
    return { host, el: fixture.nativeElement as HTMLElement, settle };
  }

  type Settle = () => Promise<void>;
  const inputOf = (field: FormlyFieldConfig) => document.getElementById(field.id!) as HTMLInputElement;
  const type = async (field: FormlyFieldConfig, value: string, settle: Settle) => {
    inputOf(field).value = value;
    inputOf(field).dispatchEvent(new Event('input'));
    await settle();
  };
  const submit = async (el: HTMLElement, settle: Settle) => {
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();
  };
  const keyCodes: Record<string, number> = { Enter: 13, ' ': 32, Home: 36, ArrowRight: 39, ArrowDown: 40 };
  const press = (element: HTMLElement, key: string) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    // spartan reads the deprecated keyCode, which not every test DOM sets.
    Object.defineProperty(event, 'keyCode', { value: keyCodes[key] });
    element.dispatchEvent(event);
    return event;
  };
  /** The test DOM has no layout, so look for what hides an element or the ones around it. */
  const isReachable = (element: Element) =>
    !element.closest(
      '[hidden], [inert], .hidden, [style*="display: none"], [data-slot=collapsible-content][data-state=closed]',
    );

  /** The checks that are the same for tabs and accordion. Both show each entry of `fieldGroup` behind a trigger. */
  function describeSections(name: 'tabs' | 'accordion', triggerSelector: string) {
    const triggers = (el: HTMLElement) =>
      Array.from(el.querySelectorAll<HTMLButtonElement>(triggerSelector)).filter(isReachable);
    const trigger = (el: HTMLElement, label: string) =>
      triggers(el).find((button) => button.textContent!.includes(label))!;
    const open = async (el: HTMLElement, label: string, settle: Settle) => {
      trigger(el, label).click();
      await settle();
    };

    it('shows the fields of the entry the user opens', async () => {
      const fieldGroup = entries();
      const { el, settle } = await render([{ type: name, fieldGroup }]);
      expect(triggers(el).length).toBe(2);
      const [account, address] = fieldGroup.map((entry) => entry.fieldGroup![0]);
      expect(isReachable(inputOf(address))).toBe(false);
      await open(el, 'Address', settle);
      expect(isReachable(inputOf(address))).toBe(true);
      expect(isReachable(inputOf(account))).toBe(false);
    });

    it('links each trigger to its own content', async () => {
      const { el } = await render([
        { type: name, fieldGroup: entries() },
        { type: name, fieldGroup: entries() },
      ]);
      const ids = triggers(el).map((button) => button.getAttribute('aria-controls')!);
      expect(new Set(ids).size).toBe(4);
      for (const button of triggers(el)) {
        const content = el.querySelector(`[id="${button.getAttribute('aria-controls')}"]`)!;
        expect(content.getAttribute('aria-labelledby')).toBe(button.id);
      }
    });

    it('marks the closed entry that has an error after a failed submit', async () => {
      const fieldGroup = entries();
      const { el, settle } = await render([{ type: name, props: { errorText: 'contains errors' }, fieldGroup }]);
      expect(trigger(el, 'Address').textContent).not.toContain('contains errors');
      await submit(el, settle);
      expect(trigger(el, 'Address').textContent).toContain('contains errors');
      expect(trigger(el, 'Account').textContent).not.toContain('contains errors');

      await type(fieldGroup[1].fieldGroup![0], 'Paris', settle);
      expect(trigger(el, 'Address').textContent).not.toContain('contains errors');
    });

    it('marks an entry only when Formly shows the error', async () => {
      const fieldGroup = entries();
      const { el, host, settle } = await render([{ type: name, props: { errorText: 'contains errors' }, fieldGroup }]);
      host.options.showError = () => false;
      await submit(el, settle);
      expect(trigger(el, 'Address').textContent).not.toContain('contains errors');
    });

    it('does not mark the entries for an error of the group around them', async () => {
      const validators = { never: { expression: () => false, message: 'Invalid' } };
      const props = { errorText: 'contains errors' };
      const fieldGroup = [{ props: { label: 'Account' }, fieldGroup: [control('name')] }];
      const { el, host, settle } = await render([{ key: 'person', type: name, props, validators, fieldGroup }]);
      await submit(el, settle);
      expect(host.form.valid).toBe(false);
      expect(trigger(el, 'Account').textContent).not.toContain('contains errors');
    });

    it('does not mark an entry with a key while no field in it shows an error', async () => {
      const first = control('name');
      const entry = {
        key: 'person',
        props: { label: 'Account' },
        fieldGroup: [first, control('city', { required: true })],
      };
      const { el, settle } = await render([
        { type: name, props: { errorText: 'contains errors' }, fieldGroup: [entry] },
      ]);
      await open(el, 'Account', settle);
      inputOf(first).focus();
      inputOf(first).blur();
      await settle();
      expect(first.formControl!.touched).toBe(true);
      expect(trigger(el, 'Account').textContent).not.toContain('contains errors');
    });

    it('marks an entry when a field in it is left with an error', async () => {
      const fieldGroup = entries();
      const { el, settle } = await render([{ type: name, props: { errorText: 'contains errors' }, fieldGroup }]);
      await open(el, 'Address', settle);
      const input = inputOf(fieldGroup[1].fieldGroup![0]);
      input.focus();
      input.blur();
      await settle();
      expect(trigger(el, 'Address').textContent).toContain('contains errors');
      expect(trigger(el, 'Account').textContent).not.toContain('contains errors');
    });

    it('keeps the values when the user opens another entry', async () => {
      const fieldGroup = entries();
      const { el, host, settle } = await render([{ type: name, fieldGroup }]);
      await open(el, 'Address', settle);
      await type(fieldGroup[1].fieldGroup![0], 'Paris', settle);
      await open(el, 'Account', settle);
      expect(host.model['city']).toBe('Paris');
      await open(el, 'Address', settle);
      expect(inputOf(fieldGroup[1].fieldGroup![0]).value).toBe('Paris');
    });

    it('connects the fields of an entry that was never opened', async () => {
      const fieldGroup = entries();
      const { host, settle } = await render([{ type: name, fieldGroup }]);
      expect(host.form.valid).toBe(false);
      fieldGroup[1].fieldGroup![0].formControl!.setValue('Paris');
      await settle();
      expect(host.form.valid).toBe(true);
      expect(host.model['city']).toBe('Paris');
    });

    it('hides an entry through an expression, and shows it again in its place', async () => {
      const [account, address] = entries();
      account.expressions = { hide: (field: FormlyFieldConfig) => field.model?.city === 'none' };
      const { el, settle } = await render([{ type: name, fieldGroup: [account, address] }]);
      await type(address.fieldGroup![0], 'none', settle);
      expect(triggers(el).map((button) => button.textContent!.trim())).toEqual(['Address']);
      await type(address.fieldGroup![0], 'Paris', settle);
      expect(triggers(el).map((button) => button.textContent!.trim())).toEqual(['Account', 'Address']);
    });

    it('hides an entry through an observable, and shows it again', async () => {
      const [account, address] = entries();
      const hide = new BehaviorSubject(true);
      address.expressions = { hide };
      const { el, settle } = await render([{ type: name, fieldGroup: [account, address] }]);
      expect(triggers(el).length).toBe(1);
      hide.next(false);
      await settle();
      expect(triggers(el).length).toBe(2);
    });

    it('disables an entry through an expression', async () => {
      const [account, address] = entries();
      address.expressions = { 'props.disabled': (field: FormlyFieldConfig) => field.model?.name === 'locked' };
      const { el, settle } = await render([{ type: name, fieldGroup: [account, address] }]);
      expect(trigger(el, 'Address').disabled).toBe(false);
      await type(account.fieldGroup![0], 'locked', settle);
      expect(trigger(el, 'Address').disabled).toBe(true);
    });

    it.each(['a static value', 'an expression'])('disables the fields of an entry disabled by %s', async (source) => {
      const [account, address] = entries();
      if (source === 'an expression') {
        address.expressions = { 'props.disabled': () => true };
      } else {
        address.props!.disabled = true;
      }
      const { el, host } = await render([{ type: name, fieldGroup: [account, address] }]);
      // The user can't open the entry, so the required field in it must not keep the form invalid.
      expect(trigger(el, 'Address').disabled).toBe(true);
      expect(address.fieldGroup![0].formControl!.disabled).toBe(true);
      expect(host.form.valid).toBe(true);
    });

    it('gives the fields their own state back when the entry is enabled again', async () => {
      const lock = control('lock');
      const [city, code, street] = [control('city'), control('code', { disabled: true }), control('street')];
      const address: FormlyFieldConfig = {
        props: { label: 'Address' },
        expressions: { 'props.disabled': (field: FormlyFieldConfig) => field.model?.lock === 'yes' },
        fieldGroup: [{ fieldGroup: [city, code] }, { key: 'nested', fieldGroup: [street] }],
      };
      const { settle } = await render([{ type: name, fieldGroup: [entries()[0], address] }, lock], { lock: 'yes' });
      const states = () => [city, code, street].map((field) => field.formControl!.disabled);
      expect(states()).toEqual([true, true, true]);
      await type(lock, 'no', settle);
      expect(states()).toEqual([false, true, false]);

      // The app can still disable a field itself, also across a time when the entry is disabled.
      city.props!.disabled = true;
      await settle();
      await type(lock, 'yes', settle);
      await type(lock, 'no', settle);
      expect(states()).toEqual([true, true, false]);
    });

    it('disables the fields of an entry in a type that extends it', async () => {
      const [account, address] = entries();
      address.props!.disabled = true;
      const { host } = await render([{ type: `custom-${name}`, fieldGroup: [account, address] }]);
      expect(address.fieldGroup![0].formControl!.disabled).toBe(true);
      expect(host.form.valid).toBe(true);
    });

    it('disables the fields of an entry when the type is the component itself', async () => {
      const component = withFormlySpartan()
        .flatMap(({ types }) => types ?? [])
        .find((type) => type.name === name)!.component;
      const [account, address] = entries();
      address.props!.disabled = true;
      const { host } = await render([{ type: component, fieldGroup: [account, address] }]);
      expect(address.fieldGroup![0].formControl!.disabled).toBe(true);
      expect(host.form.valid).toBe(true);
    });

    it('keeps the state of each field in a group with a key', async () => {
      const street = control('street', { required: true, disabled: true });
      const city = control('city');
      const lock = control('lock');
      const entry: FormlyFieldConfig = {
        props: { label: 'Address' },
        expressions: { 'props.disabled': (field: FormlyFieldConfig) => field.model?.lock === 'yes' },
        fieldGroup: [{ key: 'address', fieldGroup: [street, city] }],
      };
      const { host, settle } = await render([lock, { type: name, fieldGroup: [entry] }]);
      const disabled = () => [street, city].map((field) => field.formControl!.disabled);
      expect(disabled()).toEqual([true, false]);
      expect(host.form.valid).toBe(true);
      await type(lock, 'yes', settle);
      expect(disabled()).toEqual([true, true]);
      await type(lock, 'no', settle);
      expect(disabled()).toEqual([true, false]);
    });

    it.each(['hide', 'props.disabled'])('keeps the open entry open when %s changes for another one', async (target) => {
      const [account, address] = entries();
      account.props!['expanded'] = true;
      const isAway = (field: FormlyFieldConfig) => field.model?.city === 'away';
      account.expressions = { [target]: isAway };
      const { el, settle } = await render([{ type: name, fieldGroup: [account, address] }]);
      const city = address.fieldGroup![0];
      await open(el, 'Address', settle);
      for (const value of ['away', 'back']) {
        await type(city, value, settle);
        expect(isReachable(inputOf(city))).toBe(true);
      }
    });

    it('follows an entry that an observable disables', async () => {
      const [account, address] = entries();
      const disabled = new BehaviorSubject(false);
      address.expressions = { 'props.disabled': disabled };
      const { host, settle } = await render([{ type: name, fieldGroup: [account, address] }]);
      const city = address.fieldGroup![0];
      expect(city.formControl!.disabled).toBe(false);
      disabled.next(true);
      await settle();
      expect(city.formControl!.disabled).toBe(true);
      expect(host.form.valid).toBe(true);
      disabled.next(false);
      await settle();
      expect(city.formControl!.disabled).toBe(false);
    });

    it('leaves the fields of a disabled entry with cascadeDisabled: false enabled', async () => {
      const [account, address] = entries();
      Object.assign(address, { cascadeDisabled: false, props: { label: 'Address', disabled: true } });
      await render([{ type: name, fieldGroup: [account, address] }]);
      expect(address.fieldGroup![0].formControl!.disabled).toBe(false);
    });

    it('moves between the triggers with the arrow keys, past a disabled one', async () => {
      const middle = { props: { label: 'Billing', disabled: true }, fieldGroup: [control('card')] };
      const [account, address] = entries();
      const { el, settle } = await render([{ type: name, fieldGroup: [account, middle, address] }]);
      trigger(el, 'Account').focus();
      await settle();
      press(trigger(el, 'Account'), name === 'tabs' ? 'ArrowRight' : 'ArrowDown');
      await settle();
      expect(document.activeElement).toBe(trigger(el, 'Address'));
    });

    it('does not submit the form when the user opens an entry', async () => {
      const { el, host, settle } = await render([{ type: name, fieldGroup: entries() }]);
      await open(el, 'Address', settle);
      expect(host.submitted).not.toHaveBeenCalled();
      expect(trigger(el, 'Address').type).toBe('button');
    });

    it('renders HTML in a label only with allowHtml', async () => {
      const label = 'A <b class="html">label</b>';
      const { el } = await render([
        {
          type: name,
          fieldGroup: [
            { props: { label, allowHtml: true }, fieldGroup: [control('html')] },
            { props: { label }, fieldGroup: [control('text')] },
          ],
        },
      ]);
      expect(triggers(el).map((button) => button.querySelectorAll('b.html').length)).toEqual([1, 0]);
    });

    return { trigger, triggers, open };
  }

  describe('tabs', () => {
    const { trigger, open } = describeSections('tabs', '[role=tab]');

    it.each(['hide', 'props.disabled'])('moves on when the open tab changes through %s', async (expression) => {
      const [account, address] = entries();
      const lock = control('lock');
      address.expressions = { [expression]: (field: FormlyFieldConfig) => !!field.model?.lock };
      const { el, settle } = await render([{ type: 'tabs', fieldGroup: [account, address] }, lock]);
      await open(el, 'Address', settle);
      await type(lock, 'yes', settle);
      expect(trigger(el, 'Account').getAttribute('aria-selected')).toBe('true');
      expect(isReachable(inputOf(account.fieldGroup![0]))).toBe(true);
    });

    it('stays on the open tab while every tab is disabled', async () => {
      const [account, address] = entries();
      const isSaving = (field: FormlyFieldConfig) => field.model?.city === 'saving';
      account.expressions = { 'props.disabled': isSaving };
      address.expressions = { 'props.disabled': isSaving };
      const { el, settle } = await render([{ type: 'tabs', fieldGroup: [account, address] }]);
      const city = address.fieldGroup![0];
      await open(el, 'Address', settle);
      await type(city, 'saving', settle);
      expect(city.formControl!.disabled).toBe(true);
      expect(isReachable(inputOf(city))).toBe(true);
    });

    it('stays on a tab the user is in when an earlier one appears', async () => {
      const [account, address] = entries();
      account.expressions = { hide: (field: FormlyFieldConfig) => field.model?.city !== 'Paris' };
      const { settle } = await render([{ type: 'tabs', fieldGroup: [account, address] }]);
      const city = address.fieldGroup![0];
      expect(isReachable(inputOf(city))).toBe(true);
      await type(city, 'Paris', settle);
      expect(isReachable(inputOf(city))).toBe(true);
    });

    it('opens the first tab the user can use', async () => {
      const [account, address] = entries();
      account.props!.disabled = true;
      const { el } = await render([{ type: 'tabs', fieldGroup: [account, address] }]);
      expect(trigger(el, 'Address').getAttribute('aria-selected')).toBe('true');
    });
  });

  describe('accordion', () => {
    const { trigger, open } = describeSections('accordion', '[data-slot=accordion-trigger]');

    it.each(['hide', 'props.disabled'])(
      'keeps the section the user is in when %s first allows one with expanded',
      async (target) => {
        const [account, address] = entries();
        account.props!['expanded'] = true;
        account.expressions = { [target]: (field: FormlyFieldConfig) => !field.model?.city };
        const name = account.fieldGroup![0];
        const city = address.fieldGroup![0];

        const { el, settle } = await render([{ type: 'accordion', fieldGroup: [account, address] }]);
        await open(el, 'Address', settle);
        await type(city, 'Paris', settle);
        expect(isReachable(inputOf(city))).toBe(true);
        expect(isReachable(inputOf(name))).toBe(false);
        // Closing the other section doesn't open it either.
        await open(el, 'Address', settle);
        expect(isReachable(inputOf(name))).toBe(false);
      },
    );

    it('opens one section at a time, or several with multiple', async () => {
      const multiple = { multiple: true };
      const { el, settle } = await render([
        { type: 'accordion', fieldGroup: entries() },
        { type: 'accordion', props: multiple, fieldGroup: entries() },
      ]);
      const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('[data-slot=accordion-trigger]'));
      for (const button of buttons) {
        button.click();
        await settle();
      }
      expect(buttons.map((button) => button.getAttribute('aria-expanded'))).toEqual(['false', 'true', 'true', 'true']);
    });

    it('opens a section with expanded at first, and lets the user close it', async () => {
      const [account, address] = entries();
      address.props!['expanded'] = true;
      const { el, settle } = await render([{ type: 'accordion', fieldGroup: [account, address] }]);
      expect(trigger(el, 'Address').getAttribute('aria-expanded')).toBe('true');
      await open(el, 'Address', settle);
      expect(trigger(el, 'Address').getAttribute('aria-expanded')).toBe('false');
    });

    it.each(['hide', 'props.disabled'])(
      'opens a section with expanded once %s no longer applies',
      async (expression) => {
        const [account, address] = entries();
        const unlock = control('unlock');
        address.props!['expanded'] = true;
        address.expressions = { [expression]: (field: FormlyFieldConfig) => !field.model?.unlock };
        const { el, settle } = await render([{ type: 'accordion', fieldGroup: [account, address] }, unlock]);
        await type(unlock, 'yes', settle);
        expect(trigger(el, 'Address').getAttribute('aria-expanded')).toBe('true');
      },
    );

    it.each(['Enter', ' ', 'ArrowDown', 'Home'])('leaves the key "%s" to the controls in a section', async (key) => {
      const [account, address] = entries();
      account.props!['expanded'] = true;
      account.fieldGroup = [{ type: 'plain-toggle' }];
      const { el, settle } = await render([{ type: 'accordion', fieldGroup: [account, address] }]);
      const toggle = el.querySelector<HTMLElement>('.toggle')!;
      toggle.focus();
      await settle();
      const event = press(toggle, key);
      expect(event.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(toggle);
    });
  });

  describe('collapsible', () => {
    const field = (props = {}): FormlyFieldConfig => ({
      wrappers: ['collapsible'],
      props: { label: 'More', errorText: 'contains errors', ...props },
      fieldGroup: [control('city', { required: true })],
    });
    const trigger = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[data-slot=collapsible-trigger]')!;

    it('opens and closes without losing the value or submitting the form', async () => {
      const f = field();
      const { el, host, settle } = await render([f]);
      const city = f.fieldGroup![0];
      expect(isReachable(inputOf(city))).toBe(false);
      trigger(el).click();
      await settle();
      expect(isReachable(inputOf(city))).toBe(true);
      expect(trigger(el).getAttribute('aria-expanded')).toBe('true');
      await type(city, 'Paris', settle);
      trigger(el).click();
      await settle();
      expect(isReachable(inputOf(city))).toBe(false);
      expect(host.model['city']).toBe('Paris');
      expect(host.submitted).not.toHaveBeenCalled();
    });

    it('is open at first with expanded, and links the trigger to the content', async () => {
      const f = field({ expanded: true });
      const { el } = await render([f]);
      expect(isReachable(inputOf(f.fieldGroup![0]))).toBe(true);
      const content = document.getElementById(trigger(el).getAttribute('aria-controls')!)!;
      expect(content.contains(inputOf(f.fieldGroup![0]))).toBe(true);
    });

    it('shows its description while it is closed', async () => {
      const { el } = await render([field({ description: 'Optional details' })]);
      const description = document.getElementById(trigger(el).getAttribute('aria-describedby')!)!;
      expect(description.textContent!.trim()).toBe('Optional details');
      expect(isReachable(description)).toBe(true);
    });

    it('stays closed while it is disabled', async () => {
      const f = field({ disabled: true });
      const { el, settle } = await render([f]);
      expect(trigger(el).disabled).toBe(true);
      trigger(el).click();
      await settle();
      expect(isReachable(inputOf(f.fieldGroup![0]))).toBe(false);
    });

    it('disables its fields while it is disabled', async () => {
      const f = field({ disabled: true });
      const { el, host } = await render([f]);
      expect(trigger(el).disabled).toBe(true);
      expect(f.fieldGroup![0].formControl!.disabled).toBe(true);
      expect(host.form.invalid).toBe(false);
    });

    it('marks the closed group that has an error after a failed submit', async () => {
      const f = field();
      const { el, settle } = await render([f]);
      expect(trigger(el).textContent).not.toContain('contains errors');
      await submit(el, settle);
      expect(trigger(el).textContent).toContain('contains errors');
    });
  });

  describe('card', () => {
    it('shows the title and description around the fields', async () => {
      const f: FormlyFieldConfig = {
        wrappers: ['card'],
        props: { label: 'Address', description: 'Where you live' },
        fieldGroup: [control('city')],
      };
      const { el } = await render([f]);
      const card = el.querySelector<HTMLElement>('[data-slot=card]')!;
      expect(card.contains(inputOf(f.fieldGroup![0]))).toBe(true);
      expect(card.querySelector('[data-slot=card-title]')!.textContent).toBe('Address');
      expect(document.getElementById(card.getAttribute('aria-labelledby')!)!.textContent).toBe('Address');
      expect(document.getElementById(card.getAttribute('aria-describedby')!)!.textContent).toBe('Where you live');
    });

    it('leaves out the header without a title and description', async () => {
      const { el } = await render([{ wrappers: ['card'], fieldGroup: [control('city')] }]);
      expect(el.querySelector('[data-slot=card]')!.getAttribute('aria-labelledby')).toBeNull();
      expect(el.querySelector('[data-slot=card-header]')).toBeNull();
    });
  });

  describe('fieldset', () => {
    it('names the group with a legend, and follows changes to it', async () => {
      const f: FormlyFieldConfig = {
        wrappers: ['fieldset'],
        props: { description: 'Where you live' },
        expressions: { 'props.label': (field: FormlyFieldConfig) => `Address ${field.model?.city ?? ''}`.trim() },
        fieldGroup: [control('city')],
      };
      const { el, settle } = await render([f]);
      const fieldset = el.querySelector('fieldset')!;
      expect(fieldset.contains(inputOf(f.fieldGroup![0]))).toBe(true);
      // Only a legend that comes first names the fieldset.
      expect(fieldset.firstElementChild!.tagName).toBe('LEGEND');
      expect(fieldset.querySelector('legend')!.textContent).toBe('Address');
      expect(document.getElementById(fieldset.getAttribute('aria-describedby')!)!.textContent).toBe('Where you live');
      await type(f.fieldGroup![0], 'Paris', settle);
      expect(fieldset.querySelector('legend')!.textContent).toBe('Address Paris');
    });
  });

  describe('separator', () => {
    it('shows a line and adds nothing to the model', async () => {
      const { el, host } = await render([{ type: 'separator' }]);
      expect(el.querySelector('[data-slot=separator]')).not.toBeNull();
      expect(host.form.value).toEqual({});
      expect(host.model).toEqual({});
    });
  });

  describe('button', () => {
    it('runs its action with the field, without submitting the form', async () => {
      const onClick = vi.fn();
      const f: FormlyFieldConfig = { type: 'button', props: { text: 'Look up address', onClick } };
      const { host, settle } = await render([f]);
      const button = document.getElementById(f.id!) as HTMLButtonElement;
      expect(button.textContent!.trim()).toBe('Look up address');
      button.click();
      await settle();
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onClick.mock.calls[0][0]).toBe(f);
      expect(onClick.mock.calls[0][1]).toBeInstanceOf(Event);
      expect(host.submitted).not.toHaveBeenCalled();
      expect(host.model).toEqual({});
    });

    it('submits the form only with the type submit', async () => {
      const f: FormlyFieldConfig = { type: 'button', props: { text: 'Save', type: 'submit' } };
      const { host, settle } = await render([f]);
      document.getElementById(f.id!)!.click();
      await settle();
      expect(host.submitted).toHaveBeenCalledTimes(1);
    });

    it('is disabled through an expression', async () => {
      const onClick = vi.fn();
      const name = control('name');
      const f: FormlyFieldConfig = {
        type: 'button',
        props: { text: 'Look up address', onClick },
        expressions: { 'props.disabled': (field: FormlyFieldConfig) => !field.model?.name },
      };
      const { settle } = await render([name, f]);
      const button = document.getElementById(f.id!) as HTMLButtonElement;
      button.click();
      expect(button.disabled).toBe(true);
      expect(onClick).not.toHaveBeenCalled();
      await type(name, 'Ada', settle);
      expect(button.disabled).toBe(false);
    });

    it('is disabled with the group around it', async () => {
      const onClick = vi.fn();
      const town = control('town');
      const f: FormlyFieldConfig = { type: 'button', props: { text: 'Look up address', onClick } };
      await render([{ key: 'address', props: { disabled: true }, fieldGroup: [town, f] }]);
      expect(inputOf(town).disabled).toBe(true);
      const button = document.getElementById(f.id!) as HTMLButtonElement;
      button.click();
      expect(onClick).not.toHaveBeenCalled();
      expect(button.disabled).toBe(true);
    });

    it('is disabled with the group around it in a type that extends it', async () => {
      const f: FormlyFieldConfig = { type: 'custom-button', props: { text: 'Look up address' } };
      await render([{ props: { disabled: true }, fieldGroup: [f] }]);
      expect((document.getElementById(f.id!) as HTMLButtonElement).disabled).toBe(true);
    });

    it('follows the group around it, and keeps its own state', async () => {
      const lock = control('lock');
      const [free, off]: FormlyFieldConfig[] = [
        { type: 'button', props: { text: 'Free' } },
        { type: 'button', props: { text: 'Off', disabled: true } },
      ];
      const expressions = { 'props.disabled': (field: FormlyFieldConfig) => field.model?.lock === 'yes' };
      const { settle } = await render([lock, { expressions, fieldGroup: [free, off] }]);
      const states = () => [free, off].map((f) => (document.getElementById(f.id!) as HTMLButtonElement).disabled);
      expect(states()).toEqual([false, true]);
      await type(lock, 'yes', settle);
      expect(states()).toEqual([true, true]);
      await type(lock, 'no', settle);
      expect(states()).toEqual([false, true]);
    });

    it('is linked to its description', async () => {
      const f: FormlyFieldConfig = { type: 'button', props: { text: 'Look up', description: 'Fills in the town' } };
      await render([f]);
      const description = document.getElementById(f.id!)!.getAttribute('aria-describedby')!;
      expect(document.getElementById(description)!.textContent!.trim()).toBe('Fills in the town');
    });

    it('keeps its tabindex, also after it was disabled', async () => {
      const name = control('name');
      const f: FormlyFieldConfig = {
        type: 'button',
        props: { text: 'Look up', tabindex: 3 },
        expressions: { 'props.disabled': (field: FormlyFieldConfig) => field.model?.name === 'locked' },
      };
      const { settle } = await render([name, f]);
      const button = document.getElementById(f.id!)!;
      expect(button.getAttribute('tabindex')).toBe('3');
      await type(name, 'locked', settle);
      await type(name, 'Ada', settle);
      expect(button.getAttribute('tabindex')).toBe('3');
    });

    it('keeps its own text in its name when it also has a label', async () => {
      const f: FormlyFieldConfig = { type: 'button', props: { label: 'Address', text: 'Look up' } };
      await render([f]);
      const button = document.getElementById(f.id!)!;
      const names = button.getAttribute('aria-labelledby')!.split(' ');
      expect(names.map((id) => document.getElementById(id)!.textContent!.trim())).toEqual(['Address', 'Look up']);
    });
  });

  describe('input-group', () => {
    const field = (props = {}): FormlyFieldConfig => ({
      key: 'price',
      type: 'input',
      props: { label: 'Price', description: 'Without tax', required: true, addonLeft: { text: '€' }, ...props },
    });
    const groupOf = (f: FormlyFieldConfig) => inputOf(f).closest<HTMLElement>('[data-slot=input-group]');

    it('puts the add-ons around the input, and only when there are any', async () => {
      const plain = { ...field({ addonLeft: undefined }), key: 'plain' };
      const f = field({ addonRight: { class: 'icon-info', text: 'EUR' } });
      await render([f, plain]);
      const addons = Array.from(groupOf(f)!.querySelectorAll('[data-slot=input-group-addon]'));
      expect(addons.map((addon) => addon.getAttribute('data-align'))).toEqual(['inline-start', 'inline-end']);
      expect(addons.map((addon) => addon.textContent!.trim())).toEqual(['€', 'EUR']);
      expect(addons[1].querySelector('.icon-info')!.getAttribute('aria-hidden')).toBe('true');
      expect(groupOf(plain)).toBeNull();
    });

    it('keeps the label, description, error and focus of the input', async () => {
      const focus = vi.fn();
      const f = field({ focus });
      const { el, settle } = await render([f]);
      const input = inputOf(f);
      expect(input.tagName).toBe('INPUT');
      expect(el.querySelector(`label[for="${f.id}"]`)!.textContent).toContain('Price');
      expect(input.getAttribute('aria-describedby')).toContain(`${f.id}-description`);
      input.focus();
      await settle();
      expect(focus).toHaveBeenCalled();
      input.blur();
      await settle();
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('data-matches-spartan-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toContain(`${f.id}-formly-validation-error`);
      expect(inputOf(f)).toBe(input);
    });

    it('writes numbers to the model for the number type', async () => {
      const f = field({ type: 'number' });
      const { host, settle } = await render([f]);
      await type(f, '42', settle);
      expect(host.model['price']).toBe(42);
    });

    it('makes an add-on with onClick a named button that does not submit the form', async () => {
      const onClick = vi.fn();
      const f = field({ addonRight: { class: 'icon-search', label: 'Search', onClick } });
      const { host, settle } = await render([f]);
      const button = groupOf(f)!.querySelector('button')!;
      expect(button.getAttribute('aria-label')).toBe('Search');
      button.click();
      await settle();
      expect(onClick.mock.calls[0][0]).toBe(f);
      expect(host.submitted).not.toHaveBeenCalled();
    });

    it('disables the add-on with the input', async () => {
      const f = field({ disabled: true, addonRight: { text: 'Search', onClick: vi.fn() } });
      await render([f]);
      expect(groupOf(f)!.getAttribute('data-disabled')).toBe('true');
      expect(groupOf(f)!.querySelector('button')!.disabled).toBe(true);
    });

    it('follows changes to an add-on without replacing the input', async () => {
      const f = field({ addonRight: {} });
      f.expressions = { 'props.addonRight.text': (fc: FormlyFieldConfig) => (fc.model?.price ? 'EUR' : undefined) };
      const { settle } = await render([f]);
      const input = inputOf(f);
      // Only the left one: an empty add-on shows nothing.
      expect(groupOf(f)!.querySelectorAll('[data-slot=input-group-addon]').length).toBe(1);
      await type(f, '4', settle);
      expect(groupOf(f)!.textContent).toContain('EUR');
      expect(inputOf(f)).toBe(input);
    });
  });
});
