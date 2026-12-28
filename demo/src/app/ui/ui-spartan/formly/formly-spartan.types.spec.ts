import { Component, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormGroup, ReactiveFormsModule, RequiredValidator } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { FormlyFieldConfig, FormlyForm, provideFormlyCore } from '@ngx-formly/core';
import { provideFormlySignals } from '@ngx-formly/core/signals';
import { BrnSlider } from '@spartan-ng/brain/slider';
import { withFormlySpartan } from './formly-spartan.config';

@Component({
  selector: 'formly-spartan-types-host',
  imports: [ReactiveFormsModule, FormlyForm],
  template: `
    <form [formGroup]="form">
      <formly-form [form]="form" [fields]="fields" [model]="model" />
    </form>
  `,
})
class Host {
  form = new FormGroup({});
  fields: FormlyFieldConfig[] = [];
  model: Record<string, unknown> = {};
}

const modes: [string, Provider[]][] = [
  ['Reactive Forms', []],
  ['Signal Forms', [provideFormlySignals()]],
];

describe.each(modes)('Formly spartan demo types (%s)', (_mode, extraProviders) => {
  async function render(field: FormlyFieldConfig, model: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({
      imports: [Host],
      providers: [...extraProviders, provideFormlyCore(withFormlySpartan())],
    });
    const fixture = TestBed.createComponent(Host);
    const f: FormlyFieldConfig = { key: 'value', ...field };
    fixture.componentInstance.fields = [f];
    fixture.componentInstance.model = model;
    fixture.autoDetectChanges();
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    };
    await settle();
    return { f, fixture, el: fixture.nativeElement as HTMLElement, host: fixture.componentInstance, settle };
  }

  it('leaves the required check of a checkbox to Formly', async () => {
    const { el, fixture } = await render({ type: 'checkbox', props: { required: true } });
    expect(fixture.debugElement.query(By.directive(RequiredValidator))).toBeNull();
    expect(el.querySelector('button')!.getAttribute('aria-required')).toBe('true');
  });

  it('marks a native select as required, and follows the flag', async () => {
    const { f, el, fixture, settle } = await render({ type: 'native-select', props: { required: true, options: [] } });
    const select = el.querySelector('select')!;
    expect(fixture.debugElement.query(By.directive(RequiredValidator))).toBeNull();
    expect(select.required).toBe(true);
    f.props!.required = false;
    f.options!.detectChanges!(f);
    await settle();
    expect(select.required).toBe(false);
  });

  it('lets the user pick a radio option again after the app rejected it', async () => {
    const options = [
      { label: 'Free', value: 1 },
      { label: 'Pro', value: 2 },
    ];
    const { f, el, settle } = await render({ type: 'radio', props: { options } }, { value: 1 });
    let locked = true;
    f.formControl!.valueChanges.subscribe(() => locked && f.formControl!.setValue(1, { emitEvent: false }));
    const pro = el.querySelectorAll('input')[1];
    pro.click();
    await settle();
    expect(pro.checked).toBe(false);
    locked = false;
    pro.click();
    await settle();
    expect(f.formControl!.value).toBe(2);
  });

  it('writes null when the user picks a radio option without a value', async () => {
    const options = [
      { label: 'None', value: null },
      { label: 'Pro', value: 2 },
    ];
    const { host, el, settle } = await render({ type: 'radio', props: { options } });
    const none = el.querySelector('input')!;
    const checked = none.checked;
    none.click();
    await settle();
    expect(none.checked).toBe(true);
    expect(checked || host.model['value'] === null).toBe(true);
  });

  it('stays focused after a click on a group label in the open list', async () => {
    const focus = vi.fn();
    const blur = vi.fn();
    const options = [{ label: 'Paid', group: [{ label: 'Pro', value: 2 }] }];
    const { f, el, settle } = await render({ type: 'select', props: { options, focus, blur } });
    const trigger = el.querySelector('button')!;
    trigger.focus();
    trigger.click();
    await settle();
    // The browser moves the focus to the page, because a label can't take it.
    trigger.blur();
    await settle();
    expect(blur).not.toHaveBeenCalled();
    expect(f.focus).toBe(true);
    document.querySelector<HTMLElement>('[role=option]')!.click();
    trigger.focus();
    await settle();
    expect(focus).toHaveBeenCalledTimes(1);
    expect(blur).not.toHaveBeenCalled();
  });

  it('is left once after a click outside the open list', async () => {
    const blur = vi.fn();
    const { f, el, settle } = await render({ type: 'select', props: { options: [{ label: 'Pro', value: 2 }], blur } });
    const trigger = el.querySelector('button')!;
    trigger.focus();
    trigger.click();
    await settle();
    trigger.blur();
    await settle();
    expect(blur).not.toHaveBeenCalled();
    // A click on something that can't take the focus either.
    const page = document.body;
    page.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    page.click();
    await settle();
    await settle();
    expect(trigger.getAttribute('aria-expanded')).not.toBe('true');
    expect(blur).not.toHaveBeenCalled();
    trigger.blur();
    await settle();
    expect(blur).toHaveBeenCalledTimes(1);
    expect(f.focus).toBe(false);
    expect(f.formControl!.touched).toBe(true);
  });

  it('keeps a custom tabindex when only the view of helm updates', async () => {
    const { el, fixture } = await render({ type: 'slider', props: { tabindex: 3, disabled: true } }, { value: 20 });
    // helm's own signal, so the view of the field type isn't checked.
    fixture.debugElement.query(By.directive(BrnSlider)).injector.get(BrnSlider).setDisabledState(false);
    await fixture.whenStable();
    expect(el.querySelector('[role=slider]')!.getAttribute('tabindex')).toBe('3');
  });

  it('shows the new label of a picked autocomplete option', async () => {
    const { f, el, settle } = await render({
      type: 'autocomplete',
      props: { options: [{ label: 'Germany', value: 'de' }] },
    });
    const input = el.querySelector('input')!;
    input.value = 'Germany';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(f.formControl!.value).toBe('de');
    f.props = { ...f.props, options: [{ label: 'Deutschland', value: 'de' }] };
    f.options!.detectChanges!(f);
    await settle();
    expect(input.value).toBe('Deutschland');
  });

  it.each([
    ['text', 'One', 'Two'],
    ['numeric', 1, 2],
  ])('finds an autocomplete option by its %s label', async (_kind, one, two) => {
    const options = [
      { label: one, value: 1 },
      { label: two, value: 2 },
    ];
    // Formly's JSON Schema service uses the values of a numeric enum as labels.
    const { el, host, settle } = await render({
      type: 'autocomplete',
      props: { options } as FormlyFieldConfig['props'],
    });
    const input = el.querySelector('input')!;
    input.value = `${two}`;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(host.model['value']).toBe(2);
  });

  describe('native select with an option for null', () => {
    const options = [
      { label: 'None', value: null },
      { label: 'One', value: 1 },
    ];
    const pick = async (select: HTMLSelectElement, label: string, settle: () => Promise<void>) => {
      select.value = Array.from(select.options).find((option) => option.textContent!.trim() === label)!.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await settle();
    };

    it.each([
      ['One', 1],
      ['None', null],
    ])('stores the picked option %s in an empty field', async (label, value) => {
      const change = vi.fn();
      const { f, el, host, settle } = await render({ type: 'native-select', props: { options, change } });
      await pick(el.querySelector('select')!, label, settle);
      expect(host.model).toEqual({ value });
      expect(f.formControl!.dirty).toBe(true);
      expect(change).toHaveBeenCalledTimes(1);
    });

    it('shows the placeholder again after the user clears it', async () => {
      const props = { options, placeholder: 'Choose' };
      const { el, settle } = await render({ type: 'native-select', props }, { value: 1 });
      const select = el.querySelector('select')!;
      expect(select.selectedOptions[0].textContent!.trim()).toBe('One');
      await pick(select, 'Choose', settle);
      expect(select.selectedOptions[0].textContent!.trim()).toBe('Choose');
    });
  });

  it.each(['select', 'native-select'])('does not call compareWith with an empty string in a %s', async (type) => {
    const compareWith = vi.fn((a: { id: number }, b: { id: number }) => a.id === b.id);
    const options = [
      { label: 'None', value: '' },
      { label: 'Pro', value: { id: 2 } },
    ];
    await render({ type, props: { options, compareWith } }, { value: { id: 2 } });
    expect(compareWith).toHaveBeenCalled();
    expect(compareWith.mock.calls.flat()).not.toContain('');
  });
});
