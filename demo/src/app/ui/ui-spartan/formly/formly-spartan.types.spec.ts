import { Component, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormGroup, ReactiveFormsModule, RequiredValidator } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { FormlyFieldConfig, FormlyForm, provideFormlyCore } from '@ngx-formly/core';
import { provideFormlySignals } from '@ngx-formly/core/signals';
import { FormlySelectOption } from '@ngx-formly/core/select';
import { BrnSlider } from '@spartan-ng/brain/slider';
import { BehaviorSubject, Subject } from 'rxjs';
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

  describe('options, empty values and attributes', () => {
    const none = { label: 'None', value: null };
    const one = { label: 'One', value: 1 };
    const typeText = async (el: HTMLElement, text: string, settle: () => Promise<void>) => {
      const input = el.querySelector('input')!;
      input.value = text;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await settle();
    };
    const pickItem = async (index: number, settle: () => Promise<void>) => {
      document.querySelectorAll<HTMLElement>('[role=option]')[index].click();
      await settle();
    };
    const open = async (el: HTMLElement, settle: () => Promise<void>) => {
      const control = el.querySelector<HTMLElement>('input, button')!;
      control.focus();
      control.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', keyCode: 40, bubbles: true }));
      await settle();
    };

    it.each(['select', 'autocomplete'])(
      'stores the picked one of two options with the same label (%s)',
      async (type) => {
        const options = [
          { label: 'Springfield', value: 'IL', group: 'Illinois' },
          { label: 'Springfield', value: 'MA', group: 'Massachusetts' },
        ];
        const { el, host, settle } = await render({ type, props: { options } });
        await open(el, settle);
        await pickItem(1, settle);
        expect(host.model['value']).toBe('MA');
      },
    );

    it.each(['before', 'after'])(
      'stores the picked autocomplete option when its label is typed %s it loads',
      async (when) => {
        const options = new BehaviorSubject<(typeof one)[]>(when === 'after' ? [one] : []);
        const { el, host, settle } = await render({ type: 'autocomplete', props: { options } });
        await typeText(el, 'One', settle);
        options.next([one]);
        await settle();
        await pickItem(0, settle);
        expect(host.model['value']).toBe(1);
      },
    );

    it.each([
      ['One', 1, 1],
      ['None', 0, null],
    ])('stores the autocomplete option %s picked in an empty field', async (label, index, value) => {
      const change = vi.fn();
      const { f, el, host, settle } = await render({ type: 'autocomplete', props: { options: [none, one], change } });
      await open(el, settle);
      await pickItem(index, settle);
      expect(el.querySelector('input')!.value).toBe(label);
      expect(host.model).toEqual({ value });
      expect(f.formControl!.dirty).toBe(true);
      expect(change).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['without', [one]],
      ['with', [none, one]],
    ])('stays empty when a cleared autocomplete is loaded again, %s an option for null', async (_name, options) => {
      const first = await render({ type: 'autocomplete', props: { options } }, { value: 1 });
      await typeText(first.el, '', first.settle);
      const saved = { ...first.host.model };
      TestBed.resetTestingModule();
      const { el } = await render({ type: 'autocomplete', props: { options } }, saved);
      expect(el.querySelector('input')!.value).toBe('');
    });

    it.each([
      ['nothing', undefined],
      ['its value', 'de'],
    ])('shows the label of a value set in code after the user typed %s', async (_name, text) => {
      const options = [
        { label: 'Germany', value: 'de' },
        { label: 'France', value: 'fr' },
      ];
      const { f, el, settle } = await render({ type: 'autocomplete', props: { options } });
      if (text) {
        await typeText(el, text, settle);
      }
      f.formControl!.setValue('fr');
      await settle();
      expect(el.querySelector('input')!.value).toBe('France');
      f.formControl!.setValue('de');
      await settle();
      expect(el.querySelector('input')!.value).toBe('Germany');
    });

    it.each(['select', 'autocomplete'])('shows no raw object while its options load (%s)', async (type) => {
      const options = new Subject<FormlySelectOption[]>();
      const compareWith = (a: { id: number }, b: { id: number }) => a.id === b.id;
      const { el, settle } = await render({ type, props: { options, compareWith } }, { value: { id: 2 } });
      const shown = () => el.querySelector('input')?.value ?? el.querySelector('button')!.textContent!.trim();
      expect(shown()).toBe('');
      options.next([{ label: 'Two', value: { id: 2 } }]);
      await settle();
      expect(shown()).toBe('Two');
    });

    it('matches the typed text again once the options load', async () => {
      const options = new BehaviorSubject<(typeof one)[]>([]);
      const change = vi.fn();
      const { el, host, settle } = await render({ type: 'autocomplete', props: { options, change } });
      await typeText(el, 'One', settle);
      expect(host.model['value']).toBe('One');
      options.next([one]);
      await settle();
      expect(host.model['value']).toBe(1);
      expect(el.querySelector('input')!.value).toBe('One');
      expect(change.mock.calls.map(([, value]) => value)).toEqual(['One', 1]);
    });

    it('opens no list and clears nothing in a read-only autocomplete', async () => {
      const props = { readonly: true, showClear: true, options: [one], attributes: { maxlength: 5 } };
      const { f, el, host, settle } = await render({ type: 'autocomplete', props }, { value: 1 });
      const input = el.querySelector('input')!;
      const press = async (key: string, keyCode: number) => {
        input.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true }));
        await settle();
      };
      await press('ArrowDown', 40);
      await press('Escape', 27);
      expect(document.querySelectorAll('[role=option]').length).toBe(0);
      expect(el.querySelector('[data-slot=autocomplete-clear]')).toBeNull();
      expect(input.getAttribute('maxlength')).toBe('5');
      expect(host.model['value']).toBe(1);
      f.props!.readonly = false;
      f.options!.detectChanges!(f);
      await settle();
      expect(input.readOnly).toBe(false);
      await press('Escape', 27);
      expect(host.model['value']).toBeNull();
    });

    it.each(['Enter', 'a click on an option', 'the clear button'])(
      'ignores %s once an autocomplete with an open list is read-only',
      async (action) => {
        const two = { label: 'Two', value: 2 };
        const change = vi.fn();
        const props = { options: [one, two], change, showClear: true };
        const { f, el, host, settle } = await render({ type: 'autocomplete', props }, { value: 1 });
        const input = el.querySelector('input')!;
        const press = (key: string, keyCode: number) => {
          const event = new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true });
          input.dispatchEvent(event);
          return event;
        };
        await open(el, settle);
        press('End', 35);
        await settle();
        const item = document.querySelectorAll<HTMLElement>('[role=option]')[1];
        const clear = el.querySelector<HTMLElement>('[data-slot=autocomplete-clear]')!;
        expect(item.hasAttribute('data-highlighted')).toBe(true);
        const act = () => {
          if (action === 'Enter') {
            // Otherwise it would submit the form.
            expect(press('Enter', 13).defaultPrevented).toBe(true);
          } else {
            (action === 'the clear button' ? clear : item).click();
          }
        };

        // Before the next render, and after it.
        f.props!.readonly = true;
        act();
        expect(f.formControl!.value).toBe(1);
        await settle();
        act();
        await settle();
        expect(host.model['value']).toBe(1);
        expect(input.value).toBe('One');
        expect(input.getAttribute('aria-expanded')).toBe('false');

        f.formControl!.setValue(2, { emitEvent: false });
        await settle();
        expect(input.value).toBe('Two');
        expect(change).not.toHaveBeenCalled();

        f.props!.readonly = false;
        await settle();
        await open(el, settle);
        await pickItem(0, settle);
        expect(f.formControl!.value).toBe(1);
        expect(input.value).toBe('One');
        expect(change).toHaveBeenCalledTimes(1);
      },
    );

    it('opens no list and clears nothing in a read-only combobox', async () => {
      const click = vi.fn();
      const props = { readonly: true, showClear: true, options: [one], click };
      const { f, el, host, settle } = await render({ type: 'combobox', props }, { value: 1 });
      const input = el.querySelector('input')!;
      const press = async (key: string, keyCode: number) => {
        input.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true }));
        await settle();
      };
      await press('ArrowDown', 40);
      await press('Enter', 13);
      await press('Escape', 27);
      input.click();
      el.querySelector('button')!.click();
      await settle();
      expect(document.querySelectorAll('[role=option]').length).toBe(0);
      expect(click).toHaveBeenCalledTimes(2);
      expect(el.querySelector('[data-slot=combobox-clear]')).toBeNull();
      expect(host.model['value']).toBe(1);
      f.props!.readonly = false;
      f.options!.detectChanges!(f);
      await settle();
      await press('Escape', 27);
      expect(host.model['value']).toBeNull();
    });

    it.each(['Enter', 'a click on an option', 'the clear button'])(
      'ignores %s once a combobox with an open list is read-only',
      async (action) => {
        const change = vi.fn();
        const props = { options: [one, { label: 'Two', value: 2 }], change, showClear: true };
        const { f, el, host, settle } = await render({ type: 'combobox', props }, { value: 1 });
        const input = el.querySelector('input')!;
        const press = (key: string, keyCode: number) =>
          input.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true }));
        input.click();
        await settle();
        press('End', 35);
        await settle();
        const item = document.querySelectorAll<HTMLElement>('[role=option]')[1];
        const clear = el.querySelector<HTMLElement>('[data-slot=combobox-clear]')!;
        expect(item.hasAttribute('data-highlighted')).toBe(true);

        // Before the next render.
        f.props!.readonly = true;
        if (action === 'Enter') {
          press('Enter', 13);
        } else {
          (action === 'the clear button' ? clear : item).click();
        }
        expect(f.formControl!.value).toBe(1);
        await settle();
        expect(host.model['value']).toBe(1);
        expect(input.value).toBe('One');
        expect(input.getAttribute('aria-expanded')).toBe('false');
        expect(change).not.toHaveBeenCalled();
      },
    );

    it.each(['autocomplete', 'combobox', 'select', 'datepicker'])(
      'keeps the value of a %s that is disabled while its popup is open',
      async (type) => {
        const change = vi.fn();
        const value = type === 'datepicker' ? new Date(2024, 4, 10) : 1;
        const props = { options: [one, { label: 'Two', value: 2 }], change };
        const { f, el, settle } = await render({ type, props }, { value });
        const pickLast = () =>
          Array.from(document.querySelectorAll<HTMLElement>('[role=option], [role=gridcell] button, [role=gridcell]'))
            .at(-1)
            ?.click();
        if (type === 'autocomplete') {
          await open(el, settle);
        } else {
          el.querySelector<HTMLElement>('input, button')!.click();
          await settle();
        }
        expect(document.querySelectorAll('[role=option], [role=gridcell]').length).toBeGreaterThan(0);

        // Before the next render, and after it.
        f.props!.disabled = true;
        pickLast();
        expect(f.formControl!.value).toBe(value);
        await settle();
        expect(el.querySelector('[aria-expanded=true]')).toBeNull();
        pickLast();
        await settle();
        expect(f.formControl!.value).toBe(value);
        expect(change).not.toHaveBeenCalled();
      },
    );

    it('can pick from a combobox again after it was disabled during a click', async () => {
      const { f, el, settle } = await render(
        { type: 'combobox', props: { options: [one, { label: 'Two', value: 2 }] } },
        { value: 1 },
      );
      const pickLast = async (before?: () => void) => {
        el.querySelector('input')!.click();
        await settle();
        const last = Array.from(document.querySelectorAll<HTMLElement>('[role=option]')).at(-1)!;
        before?.();
        last.click();
        await settle();
      };
      await pickLast(() => f.formControl!.disable());
      expect(f.formControl!.value).toBe(1);
      f.formControl!.enable();
      await settle();
      await pickLast();
      expect(f.formControl!.value).toBe(2);
    });

    it.each(['autocomplete', 'combobox'])('calls props.keydown once for Enter in a read-only %s', async (type) => {
      const keydown = vi.fn();
      const { f, el } = await render({ type, props: { options: [one], readonly: true, keydown } }, { value: 1 });
      const event = new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true, cancelable: true });
      el.querySelector('input')!.dispatchEvent(event);
      expect(keydown).toHaveBeenCalledTimes(1);
      // Enter doesn't submit the form.
      expect(event.defaultPrevented).toBe(true);
      expect(f.formControl!.value).toBe(1);
    });

    it.each(['autocomplete', 'combobox'])('lets the page handle Escape in a read-only %s', async (type) => {
      const pageKey = vi.fn();
      const keydown = vi.fn();
      const { f, el, settle } = await render(
        { type, props: { options: [one], readonly: true, keydown } },
        { value: 1 },
      );
      document.body.addEventListener('keydown', pageKey);
      el.querySelector('input')!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true, cancelable: true }),
      );
      document.body.removeEventListener('keydown', pageKey);
      await settle();
      // A dialog around the form closes on it.
      expect(pageKey).toHaveBeenCalledTimes(1);
      expect(pageKey.mock.calls[0][0]).toMatchObject({ key: 'Escape', keyCode: 27, defaultPrevented: false });
      expect(keydown).toHaveBeenCalledTimes(1);
      expect(f.formControl!.value).toBe(1);
    });

    it.each(['the search hides it', 'it left the options'])(
      'picks nothing with Enter in a combobox when an option is highlighted and %s',
      async (how) => {
        const two = { label: 'Two', value: 2 };
        const source = new BehaviorSubject([one, two]);
        const { f, el, settle } = await render({ type: 'combobox', props: { options: source } });
        const input = el.querySelector('input')!;
        const press = async (key: string, keyCode: number) => {
          input.dispatchEvent(new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true }));
          await settle();
        };
        input.click();
        await settle();
        await press('End', 35);
        expect(document.querySelector('[role=option][data-highlighted]')!.textContent!.trim()).toBe('Two');
        if (how === 'it left the options') {
          source.next([one]);
        } else {
          input.value = 'One';
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
        await settle();
        await press('Enter', 13);
        expect(f.formControl!.value).toBeUndefined();
      },
    );

    it.each([true, false])('takes a pasted code in an input-otp unless it is read-only (%s)', async (readonly) => {
      const { f, el, settle } = await render({ type: 'input-otp', props: { readonly } }, { value: '12' });
      const paste = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(paste, 'clipboardData', { value: { getData: () => '345678' } });
      el.querySelector('input')!.dispatchEvent(paste);
      await settle();
      expect(f.formControl!.value).toBe(readonly ? '12' : '345678');
    });

    describe('autocomplete list', () => {
      const countries = [
        { label: 'Germany', value: 'de' },
        { label: 'France', value: 'fr' },
      ];
      const labels = () => Array.from(document.querySelectorAll('[role=option]'), (item) => item.textContent!.trim());
      const highlighted = () => document.querySelector('[role=option][data-highlighted]')?.textContent?.trim();
      const press = async (el: HTMLElement, key: string, keyCode: number, settle: () => Promise<void>) => {
        const event = new KeyboardEvent('keydown', { key, keyCode, bubbles: true, cancelable: true });
        el.querySelector('input')!.dispatchEvent(event);
        await settle();
      };

      it.each([
        ['Fr', 'France', 'fr'],
        ['Ger', undefined, 'Ger'],
      ])('picks a highlighted option with Enter only while it is listed (%s)', async (text, highlight, value) => {
        const { el, host, settle } = await render({ type: 'autocomplete', props: { options: countries } });
        await typeText(el, 'F', settle);
        await press(el, 'ArrowDown', 40, settle);
        expect(highlighted()).toBe('France');
        await typeText(el, text, settle);
        expect(highlighted()).toBe(highlight);
        await press(el, 'Enter', 13, settle);
        expect(host.model['value']).toBe(value);
      });

      it('does not pick a highlighted option that new options removed', async () => {
        const options = new BehaviorSubject(countries);
        const { el, host, settle } = await render({ type: 'autocomplete', props: { options } });
        await open(el, settle);
        await press(el, 'End', 35, settle);
        expect(highlighted()).toBe('France');
        options.next(countries.slice(0, 1));
        await settle();
        await press(el, 'Enter', 13, settle);
        expect(host.model['value']).toBeUndefined();
      });

      it.each([
        ['nothing', null, '', ['Germany', 'France']],
        ['an option', 'de', 'Germany', ['Germany', 'France']],
        ['other text', 'GER', 'GER', ['Germany']],
      ])('is filtered by the text shown after the app replaced it with %s', async (_name, value, text, listed) => {
        const { f, el, settle } = await render({ type: 'autocomplete', props: { options: countries } });
        f.formControl!.valueChanges.subscribe(() => f.formControl!.setValue(value, { emitEvent: false }));
        await typeText(el, 'Fra', settle);
        expect(el.querySelector('input')!.value).toBe(text);
        expect(labels()).toEqual(listed);
      });

      it.each(['readonly', 'disabled'])('leaves the typed text of a %s field when options load', async (state) => {
        const options = new BehaviorSubject<typeof countries>([]);
        const change = vi.fn();
        const { f, el, settle } = await render({ type: 'autocomplete', props: { options, change } });
        await typeText(el, 'Germany', settle);
        change.mockClear();
        f.props![state] = true;
        f.options!.detectChanges!(f);
        await settle();
        options.next(countries);
        await settle();
        expect(f.formControl!.value).toBe('Germany');
        expect(change).not.toHaveBeenCalled();
      });
    });

    it.each(['select', 'native-select', 'autocomplete', 'radio', 'slider'])(
      'drops a tabindex that is removed while a %s is disabled',
      async (type) => {
        const { f, el, settle } = await render({ type, props: { options: [one] } });
        const control = el.querySelector('[role=slider], select, input, button')!;
        const own = control.getAttribute('tabindex');
        const update = async (change: () => void) => {
          change();
          f.options!.detectChanges!(f);
          await settle();
        };
        await update(() => (f.props!.tabindex = 3));
        expect(control.getAttribute('tabindex')).toBe('3');
        await update(() => f.formControl!.disable());
        await update(() => (f.props!.tabindex = undefined));
        await update(() => f.formControl!.enable());
        expect(control.getAttribute('tabindex')).toBe(own);
      },
    );

    describe.each([
      [false, 0],
      [true, [0, 100]],
    ])('empty slider of which the app rejects a value, with range %s', (range, lowest) => {
      const press = (el: HTMLElement, key: string) =>
        el
          .querySelector('[role=slider]')!
          .dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      const clickAt = (el: HTMLElement, clientX: number) => {
        const track = el.querySelector<HTMLElement>('[data-slot=slider-track]')!;
        track.getBoundingClientRect = () =>
          ({ left: 0, right: 100, width: 100, top: 0, bottom: 6, height: 6 }) as DOMRect;
        track.setPointerCapture = () => undefined;
        track.hasPointerCapture = () => false;
        for (const type of ['pointerdown', 'pointerup']) {
          track.dispatchEvent(new PointerEvent(type, { clientX, bubbles: true, cancelable: true }));
        }
        track.click();
      };

      it.each([
        ['key', (el: HTMLElement) => press(el, 'ArrowRight'), (el: HTMLElement) => press(el, 'Home')],
        ['pointer', (el: HTMLElement) => clickAt(el, 20), (el: HTMLElement) => clickAt(el, 0)],
      ])('stays empty, and still takes the lowest value afterwards (%s)', async (_name, pickOther, pickLowest) => {
        const { f, el, settle } = await render({ type: 'slider', props: { range } }, { value: null });
        const received: unknown[] = [];
        f.formControl!.valueChanges.subscribe((value) => {
          received.push(value);
          if (JSON.stringify(value) !== JSON.stringify(lowest)) {
            f.formControl!.setValue(null, { emitEvent: false });
          }
        });
        pickOther(el);
        await settle();
        expect(received.length).toBe(1);
        expect(received[0]).not.toEqual(lowest);
        expect(f.formControl!.value).toBeNull();
        pickLowest(el);
        await settle();
        expect(f.formControl!.value).toEqual(lowest);
      });
    });

    it.each([
      [false, 0],
      [true, [0, 100]],
    ])('stores what an empty slider shows when it is clicked, with range %s', async (range, value) => {
      const { el, host, settle } = await render({ type: 'slider', props: { range } });
      expect(host.model).toEqual({});
      el.querySelector<HTMLElement>('[data-slot=slider-track]')!.click();
      await settle();
      expect(host.model['value']).toEqual(value);
    });

    it('leaves an empty slider empty for other keys and while it is disabled', async () => {
      const { f, el, host, settle } = await render({ type: 'slider' });
      const press = async (key: string) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        el.querySelector('[role=slider]')!.dispatchEvent(event);
        await settle();
      };
      await press('Tab');
      f.formControl!.disable();
      await settle();
      await press('Home');
      el.querySelector<HTMLElement>('[data-slot=slider-track]')!.click();
      await settle();
      expect(f.formControl!.dirty).toBe(false);
      expect(host.model['value']).toBeUndefined();
    });

    it.each(['input', 'autocomplete'])('makes the text box of an %s read-only', async (type) => {
      const { el } = await render({ type, props: { readonly: true, options: [one] } });
      expect(el.querySelector('input')!.readOnly).toBe(true);
    });

    it.each([
      ['another value', 'ArrowRight', 1],
      ['the lowest value', 'Home', 0],
    ])('lets the user set an empty slider to %s', async (_name, key, value) => {
      const { f, el, host, settle } = await render({ type: 'slider', props: { required: true } });
      el.querySelector('[role=slider]')!.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
      await settle();
      expect(host.model['value']).toBe(value);
      expect(f.formControl!.valid).toBe(true);
    });

    it.each([
      ['was never set', undefined],
      ['is removed', 3],
    ])('keeps a slider in the tab order when props.tabindex %s', async (_name, tabindex) => {
      const { f, el, settle } = await render({ type: 'slider', props: { tabindex } }, { value: 20 });
      f.props!.tabindex = undefined;
      f.options!.detectChanges!(f);
      await settle();
      expect(el.querySelector('[role=slider]')!.getAttribute('tabindex')).toBe('0');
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
