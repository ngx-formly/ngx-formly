/**
 * Behaviour checks that are the same for every form control.
 * Copy this file next to the created code, and give `cases` one entry for each type the project has.
 * Only the entries, formatting and the adaptations the skill lists may change.
 */
import { Component, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { FormlyFieldConfig, FormlyForm, provideFormlyCore } from '@ngx-formly/core';
import { provideFormlySignals } from '@ngx-formly/core/signals';
import { Subject } from 'rxjs';
import { withFormlySpartan } from './formly-spartan.config';

// DOM APIs helm needs, which jsdom and happy-dom may lack.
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

type Settle = () => Promise<void>;

interface Case {
  type: string;
  /** The title of the checks. Set it when a type has several entries, for example one with `multiple`. */
  name?: string;
  /** Props every check needs, such as limits. For a type with options, leave `options` out and set `options` below. */
  props?: Record<string, unknown>;
  /**
   * Whether the type reads `props.options`. The checks then provide them, labelled `First` and `Second`.
   * With `multiple`, put `options` in `props` and set `values` instead, because the model is a list.
   */
  options?: boolean;
  /** Two model values, each with what `shows` returns for it. Not needed for a type with options. */
  values?: [ModelValue, ModelValue];
  /** The element that takes focus first, also while it's disabled. `field` is the wrapper's element. */
  control: (field: HTMLElement) => HTMLElement;
  /** What the user sees as the current value: the text or state on the page, not a property of the component. */
  shows: (field: HTMLElement) => unknown;
  /** Picks a value the way a user would. `shown` is what the page shows for it afterwards. */
  pick: (field: HTMLElement, shown: unknown, settle: Settle) => Promise<void>;
  /** Set this when picking a value takes several changes, for example typing before choosing. */
  severalChanges?: boolean;
  /** Only for a type that is a native `input` or `textarea`: Formly passes `props.change` the DOM event there. */
  nativeChange?: boolean;
  /** Only for a type without a value accessor, such as multicheckbox: `updateOn` has no effect there. */
  noValueAccessor?: boolean;
  /**
   * Only when an empty field already shows a value, such as a slider at its lowest value: how the user picks exactly
   * that value, and what the model should be then.
   */
  pickShown?: { value: unknown; pick: (field: HTMLElement, settle: Settle) => Promise<void> };
}

interface ModelValue {
  value: unknown;
  shown: unknown;
}

const textOf = (element: Element | null | undefined) => element?.textContent?.trim();

const labelOf = (field: HTMLElement, control: Element | null) =>
  control && textOf(field.querySelector(`label[for="${control.id}"]`));

const pressed = (field: HTMLElement) => Array.from(field.querySelectorAll('button[aria-pressed=true]'));

const press = (element: Element, key: string) =>
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

const type = async (input: HTMLInputElement, text: string, settle: Settle) => {
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await settle();
};

const pickOption = async (label: unknown, settle: Settle) => {
  const items = Array.from(document.querySelectorAll<HTMLElement>('[role=option]'));
  items.find((item) => textOf(item) === label)!.click();
  await settle();
};

const pickDay = async (day: number, settle: Settle) => {
  const days = Array.from(document.querySelectorAll<HTMLElement>('[role=gridcell]'));
  days.find((cell) => textOf(cell) === `${day}`)!.click();
  await settle();
};

const options = [
  { label: 'First', value: 1 },
  { label: 'Second', value: 2 },
];

const typed = {
  control: (field: HTMLElement) => field.querySelector<HTMLInputElement>('input, textarea')!,
  shows: (field: HTMLElement) => field.querySelector<HTMLInputElement>('input, textarea')!.value,
  pick: async (field: HTMLElement, shown: unknown, settle: Settle) => {
    const input = field.querySelector<HTMLInputElement>('input, textarea')!;
    await type(input, `${shown}`, settle);
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await settle();
  },
};

const cases: Case[] = [
  ...['input', 'textarea'].map((type) => ({
    type,
    nativeChange: true,
    values: [
      { value: 'one', shown: 'one' },
      { value: 'two', shown: 'two' },
    ] as [ModelValue, ModelValue],
    ...typed,
  })),
  {
    type: 'number',
    nativeChange: true,
    values: [
      { value: 1, shown: '1' },
      { value: 2, shown: '2' },
    ],
    ...typed,
  },
  {
    type: 'checkbox',
    values: [
      { value: true, shown: 'true' },
      { value: false, shown: 'false' },
    ],
    control: (field) => field.querySelector('button')!,
    shows: (field) => field.querySelector('button')!.getAttribute('aria-checked'),
    pick: async (field, _shown, settle) => {
      field.querySelector('button')!.click();
      await settle();
    },
  },
  {
    type: 'radio',
    options: true,
    control: (field) => field.querySelector('input:checked, input')!,
    shows: (field) => labelOf(field, field.querySelector('input:checked')),
    pick: async (field, shown, settle) => {
      const labels = Array.from(field.querySelectorAll<HTMLLabelElement>('[role=radiogroup] label'));
      labels.find((label) => textOf(label) === shown)!.click();
      await settle();
    },
  },
  {
    type: 'multicheckbox',
    noValueAccessor: true,
    props: { type: 'array', options },
    values: [
      { value: [1], shown: ['First'] },
      { value: [1, 2], shown: ['First', 'Second'] },
    ],
    control: (field) => field.querySelector('button')!,
    shows: (field) => Array.from(field.querySelectorAll('button[aria-checked=true]'), (box) => labelOf(field, box)),
    pick: async (field, _shown, settle) => {
      field.querySelectorAll('button')[1].click();
      await settle();
    },
  },
  {
    type: 'multicheckbox',
    name: 'multicheckbox with an object',
    noValueAccessor: true,
    props: { options },
    values: [
      { value: { 1: true }, shown: ['First'] },
      { value: { 1: true, 2: true }, shown: ['First', 'Second'] },
    ],
    control: (field) => field.querySelector('button')!,
    shows: (field) => Array.from(field.querySelectorAll('button[aria-checked=true]'), (box) => labelOf(field, box)),
    pick: async (field, _shown, settle) => {
      field.querySelectorAll('button')[1].click();
      await settle();
    },
  },
  {
    type: 'select',
    options: true,
    control: (field) => field.querySelector('button')!,
    shows: (field) => textOf(field.querySelector('button')),
    pick: async (field, shown, settle) => {
      field.querySelector('button')!.click();
      await settle();
      const items = Array.from(document.querySelectorAll<HTMLElement>('[role=option]'));
      items.find((item) => textOf(item) === shown)!.click();
      await settle();
    },
  },
  {
    type: 'select',
    name: 'select multiple',
    props: { multiple: true, options },
    values: [
      { value: [1], shown: 'First' },
      { value: [1, 2], shown: 'First, Second' },
    ],
    control: (field) => field.querySelector('button')!,
    shows: (field) => textOf(field.querySelector('button')),
    pick: async (field, _shown, settle) => {
      field.querySelector('button')!.click();
      await settle();
      await pickOption('Second', settle);
    },
  },
  {
    type: 'toggle',
    values: [
      { value: true, shown: 'true' },
      { value: false, shown: 'false' },
    ],
    control: (field) => field.querySelector('button')!,
    shows: (field) => field.querySelector('button')!.getAttribute('aria-checked'),
    pick: async (field, _shown, settle) => {
      field.querySelector('button')!.click();
      await settle();
    },
  },
  {
    type: 'slider',
    props: { min: 0, max: 100, step: 20 },
    values: [
      { value: 40, shown: '40' },
      { value: 60, shown: '60' },
    ],
    control: (field) => field.querySelector<HTMLElement>('[role=slider]')!,
    shows: (field) => field.querySelector('[role=slider]')!.getAttribute('aria-valuenow'),
    pick: async (field, _shown, settle) => {
      press(field.querySelector('[role=slider]')!, 'ArrowRight');
      await settle();
    },
    pickShown: {
      value: 0,
      pick: async (field, settle) => {
        press(field.querySelector('[role=slider]')!, 'Tab');
        press(field.querySelector('[role=slider]')!, 'Home');
        await settle();
      },
    },
  },
  {
    // slider with range
    type: 'slider',
    props: { range: true, step: 20 },
    values: [
      { value: [20, 40], shown: '20,40' },
      { value: [20, 60], shown: '20,60' },
    ],
    control: (field) => field.querySelector<HTMLElement>('[role=slider]')!,
    shows: (field) =>
      Array.from(field.querySelectorAll('[role=slider]'), (thumb) => thumb.getAttribute('aria-valuenow')).join(),
    pick: async (field, _shown, settle) => {
      press(field.querySelectorAll('[role=slider]')[1], 'ArrowRight');
      await settle();
    },
    pickShown: {
      value: [0, 100],
      pick: async (field, settle) => {
        field.querySelector<HTMLElement>('[role=slider]')!.click();
        await settle();
      },
    },
  },
  // native-select has no entry: Happy DOM handles a changed selection and `closest()` on a select differently from browsers.
  {
    type: 'autocomplete',
    options: true,
    severalChanges: true,
    control: (field) => field.querySelector('input')!,
    shows: (field) => field.querySelector('input')!.value,
    pick: async (field, shown, settle) => {
      await type(field.querySelector('input')!, `${shown}`.slice(0, 3), settle);
      await pickOption(shown, settle);
    },
  },
  {
    type: 'combobox',
    options: true,
    control: (field) => field.querySelector('input')!,
    shows: (field) => field.querySelector('input')!.value,
    pick: async (field, shown, settle) => {
      field.querySelector('input')!.click();
      await settle();
      await pickOption(shown, settle);
    },
  },
  {
    type: 'input-otp',
    props: { length: 4 },
    values: [
      { value: '1234', shown: '1234' },
      { value: '5678', shown: '5678' },
    ],
    control: (field) => field.querySelector('input')!,
    shows: (field) => Array.from(field.querySelectorAll('[data-slot=input-otp-slot]'), textOf).join(''),
    pick: async (field, shown, settle) => {
      const input = field.querySelector('input')!;
      await type(input, `${shown}`, settle);
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await settle();
    },
  },
  {
    type: 'toggle-group',
    options: true,
    control: (field) => field.querySelector('button')!,
    shows: (field) => pressed(field).map(textOf).join(', '),
    pick: async (field, shown, settle) => {
      const buttons = Array.from(field.querySelectorAll('button'));
      buttons.find((button) => textOf(button) === shown)!.click();
      await settle();
    },
  },
  {
    type: 'toggle-group',
    name: 'toggle-group multiple',
    props: { multiple: true, options },
    values: [
      { value: [1], shown: 'First' },
      { value: [1, 2], shown: 'First, Second' },
    ],
    control: (field) => field.querySelector('button')!,
    shows: (field) => pressed(field).map(textOf).join(', '),
    pick: async (field, _shown, settle) => {
      field.querySelectorAll('button')[1].click();
      await settle();
    },
  },
  {
    type: 'datepicker',
    values: [
      { value: new Date(2024, 4, 10), shown: 'Fri May 10 2024' },
      { value: new Date(2024, 4, 20), shown: 'Mon May 20 2024' },
    ],
    control: (field) => field.querySelector('button')!,
    shows: (field) => textOf(field.querySelector('button')),
    pick: async (field, _shown, settle) => {
      field.querySelector('button')!.click();
      await settle();
      await pickDay(20, settle);
    },
  },
];

const optionValues: [ModelValue, ModelValue] = [
  { value: 1, shown: 'First' },
  { value: 2, shown: 'Second' },
];

@Component({
  selector: 'formly-spartan-controls-host',
  imports: [ReactiveFormsModule, FormlyForm],
  template: `
    <form [formGroup]="form">
      <formly-form [form]="form" [fields]="fields" [model]="model" />
    </form>
    <button id="outside">Outside</button>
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

describe.each(modes)('Formly spartan controls (%s)', (_mode, extraProviders) => {
  describe.each(cases.map((c) => [c.name ?? c.type, c] as const))('%s', (_name, c) => {
    const [first, second] = c.values ?? optionValues;

    async function render(
      model: Record<string, unknown> = {},
      props: Record<string, unknown> = {},
      config: Partial<FormlyFieldConfig> = {},
    ) {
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
      const f: FormlyFieldConfig = {
        key: 'value',
        type: c.type,
        ...config,
        props: { label: 'Label', description: 'Help', ...(c.options ? { options } : {}), ...c.props, ...props },
      };
      const fixture = TestBed.createComponent(Host);
      const host = fixture.componentInstance;
      host.fields = [f];
      host.model = model;
      fixture.autoDetectChanges();
      const settle = async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve));
        fixture.detectChanges();
      };
      await settle();
      const el = fixture.nativeElement as HTMLElement;
      const field = el.querySelector<HTMLElement>('[data-slot=field]')!;
      const outside = () => el.querySelector<HTMLElement>('#outside')!.focus();
      return { f, host, el, field, settle, outside };
    }

    const errorId = (f: FormlyFieldConfig) => `${f.id}-formly-validation-error`;
    const submit = async (el: HTMLElement, settle: Settle) => {
      el.querySelector('form')!.dispatchEvent(new Event('submit'));
      await settle();
    };

    it('renders an empty field without errors or changes to the model', async () => {
      const error = vi.spyOn(console, 'error');
      const { f, field } = await render();
      expect(c.control(field)).toBeTruthy();
      expect(f.formControl!.value ?? null).toBeNull();
      expect(f.formControl!.dirty).toBe(false);
      expect(error).not.toHaveBeenCalled();
      error.mockRestore();
    });

    it('shows the value of the model', async () => {
      const { f, field } = await render({ value: second.value });
      expect(c.shows(field)).toEqual(second.shown);
      expect(f.formControl!.value).toEqual(second.value);
    });

    it('follows values set in code, without calling props.change', async () => {
      const change = vi.fn();
      const { f, field, settle } = await render({}, { change });
      const empty = c.shows(field);
      f.formControl!.setValue(first.value);
      await settle();
      expect(c.shows(field)).toEqual(first.shown);
      f.formControl!.setValue(second.value);
      await settle();
      expect(c.shows(field)).toEqual(second.shown);
      f.formControl!.setValue(null);
      await settle();
      expect(c.shows(field)).toEqual(empty);
      expect(change).not.toHaveBeenCalled();
    });

    it('writes the picked value to the model', async () => {
      const { host, field, settle } = await render({ value: first.value });
      await c.pick(field, second.shown, settle);
      expect(host.model['value']).toEqual(second.value);
      expect(c.shows(field)).toEqual(second.shown);
    });

    it('shows the old value again when the app puts it back', async () => {
      const change = vi.fn();
      const { f, field, settle } = await render({ value: first.value }, { change });
      f.formControl!.valueChanges.subscribe(() => f.formControl!.setValue(first.value, { emitEvent: false }));
      await c.pick(field, second.shown, settle);
      expect(f.formControl!.value).toEqual(first.value);
      expect(c.shows(field)).toEqual(first.shown);
      if (!c.severalChanges) {
        // Only the pick is a change by the user. Putting the old value back isn't.
        expect(change).toHaveBeenCalledTimes(1);
      }
    });

    it('calls props.change with the new value, after the model is updated', async () => {
      const calls: unknown[][] = [];
      const change = (f: FormlyFieldConfig, value: unknown) =>
        calls.push([c.nativeChange && value instanceof Event ? second.value : value, f.formControl!.value]);
      const { field, settle } = await render({ value: first.value }, { change });
      await c.pick(field, second.shown, settle);
      expect(calls.at(-1)).toEqual([second.value, second.value]);
      if (!c.severalChanges) {
        expect(calls.length).toBe(1);
      }
    });

    (c.noValueAccessor ? it.skip : it)('keeps the picked value until submit with updateOn submit', async () => {
      const { host, el, field, settle } = await render(
        { value: first.value },
        {},
        { modelOptions: { updateOn: 'submit' } },
      );
      await c.pick(field, second.shown, settle);
      expect(host.model['value']).toEqual(first.value);
      expect(c.shows(field)).toEqual(second.shown);
      await submit(el, settle);
      expect(host.model['value']).toEqual(second.value);
    });

    (c.noValueAccessor ? it.skip : it)('saves the picked value when focus leaves with updateOn blur', async () => {
      const { host, el, field, settle, outside } = await render(
        { value: first.value },
        {},
        { modelOptions: { updateOn: 'blur' } },
      );
      c.control(field).focus();
      await c.pick(field, second.shown, settle);
      // A click outside also closes a list that is still open.
      const button = el.querySelector<HTMLElement>('#outside')!;
      button.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      button.click();
      outside();
      await settle();
      expect(host.model['value']).toEqual(second.value);
      expect(c.shows(field)).toEqual(second.shown);
    });

    it('is named by the label, with unique ids', async () => {
      const { f, field } = await render();
      const labelId = `${f.id}-label`;
      expect(document.querySelectorAll(`[id="${f.id}"]`).length).toBe(1);
      expect(textOf(document.getElementById(labelId))).toContain('Label');
      const control = c.control(field);
      const byFor =
        control.id === f.id &&
        control.matches('input, button, select, textarea') &&
        !!field.querySelector(`label[for="${f.id}"]`);
      const byId = [control, document.getElementById(f.id!)!].some((element) =>
        element.getAttribute('aria-labelledby')?.split(' ').includes(labelId),
      );
      expect(byFor || byId).toBe(true);
    });

    it('shows and links the error', async () => {
      const { f, el, field, settle } = await render({}, { required: true });
      expect(document.getElementById(errorId(f))).toBeNull();
      await submit(el, settle);
      expect(textOf(document.getElementById(errorId(f)))).toBe('This field is required');
      const described = [c.control(field), document.getElementById(f.id!)!].map((element) =>
        element.getAttribute('aria-describedby')?.split(' '),
      );
      expect(described.some((ids) => ids?.includes(errorId(f)) && ids.includes(`${f.id}-description`))).toBe(true);
    });

    it('tells assistive technology whether the field is required', async () => {
      const { f, field, settle } = await render({}, { required: true });
      const control = c.control(field);
      const target = control.closest('[role=radiogroup]') ?? control;
      // The native attribute means nothing on other elements, such as the one around the control.
      const isRequired = () =>
        target.matches('input[required], select[required], textarea[required], [aria-required=true]');
      // ARIA has no required state for the others, such as a slider, a plain button or a group of checkboxes.
      const supported =
        !document.getElementById(f.id!)!.matches('[role=group]') &&
        target.matches(
          'input, select, textarea, [role=radiogroup], [role=combobox], [role=checkbox], [role=switch], [role=listbox]',
        );
      const setRequired = async (required: boolean) => {
        f.props!.required = required;
        f.options!.detectChanges!(f);
        await settle();
      };
      expect(isRequired()).toBe(supported);
      await setRequired(false);
      expect(isRequired()).toBe(false);
      await setRequired(true);
      expect(isRequired()).toBe(supported);
    });

    it('follows validation.show set after rendering', async () => {
      const { f, field, settle } = await render({}, { required: true });
      f.validation = { show: true };
      f.options!.detectChanges!(f);
      await settle();
      expect(document.getElementById(errorId(f))).not.toBeNull();
      expect(field.getAttribute('data-matches-spartan-invalid')).toBe('true');
    });

    it.each([true, false])('renders HTML in the label and description with allowHtml %s', async (allowHtml) => {
      const props = { label: 'A <b class="html">label</b>', description: 'A <b class="html">description</b>' };
      const { field } = await render({}, { ...props, allowHtml });
      expect(field.querySelectorAll('b.html').length).toBe(allowHtml ? 2 : 0);
    });

    it('is touched only once focus leaves the field', async () => {
      const { f, field, settle, outside } = await render({}, { required: true });
      c.control(field).focus();
      await settle();
      expect(f.formControl!.touched).toBe(false);
      outside();
      await settle();
      expect(f.formControl!.touched).toBe(true);
      expect(document.getElementById(errorId(f))).not.toBeNull();
    });

    it('calls props.focus and props.blur once', async () => {
      const focus = vi.fn();
      const blur = vi.fn();
      const { f, field, settle, outside } = await render({}, { focus, blur });
      c.control(field).focus();
      await settle();
      expect(focus).toHaveBeenCalledTimes(1);
      expect(f.focus).toBe(true);
      outside();
      await settle();
      expect(blur).toHaveBeenCalledTimes(1);
      expect(f.focus).toBe(false);
    });

    it('stays focused while the user picks a value', async () => {
      const blur = vi.fn();
      const { field, settle } = await render({ value: first.value }, { blur });
      c.control(field).focus();
      await c.pick(field, second.shown, settle);
      expect(blur).not.toHaveBeenCalled();
    });

    it('takes focus when field.focus is set in code', async () => {
      const { f, field, settle } = await render();
      f.focus = true;
      await settle();
      expect(document.activeElement).toBe(c.control(field));
    });

    it('follows disabled', async () => {
      const { f, field, settle } = await render({ value: first.value }, { disabled: true });
      const disabled = () => {
        const control = c.control(field) as HTMLButtonElement;
        const flag = control.closest('[data-disabled], [aria-disabled]');
        const own = flag && flag !== field && field.contains(flag);
        return (
          control.disabled === true ||
          (!!own &&
            [flag.getAttribute('data-disabled'), flag.getAttribute('aria-disabled')].some(
              (v) => v === '' || v === 'true',
            ))
        );
      };
      expect(disabled()).toBe(true);
      f.formControl!.enable();
      await settle();
      expect(disabled()).toBe(false);
    });

    it('puts tabindex and aria attributes where they take effect', async () => {
      const { field, settle } = await render({}, { tabindex: 3, attributes: { 'aria-label': 'Custom' } });
      await settle();
      const control = c.control(field);
      expect(control.getAttribute('tabindex')).toBe('3');
      const named = control.closest('[aria-label="Custom"]');
      expect(named === control || !!named?.matches('[role=group], [role=radiogroup]')).toBe(true);
    });

    const { pickShown } = c;
    if (pickShown) {
      it('stores the value an empty field already shows when the user picks it', async () => {
        const change = vi.fn();
        const { f, host, field, settle } = await render({}, { change });
        await pickShown.pick(field, settle);
        expect(host.model['value']).toEqual(pickShown.value);
        expect(change).toHaveBeenCalledExactlyOnceWith(f, pickShown.value);
      });
    }

    if (c.options) {
      it('shows a saved value once its options arrive', async () => {
        const late = new Subject<typeof options>();
        const { f, field, settle } = await render({ value: second.value }, { options: late });
        late.next(options);
        await settle();
        await settle();
        expect(c.shows(field)).toEqual('Second');
        expect(f.formControl!.value).toBe(2);
      });

      it('lets the user pick an option in a group', async () => {
        const grouped = options.map((option) => ({ ...option, group: 'Group' }));
        const { host, field, settle } = await render({ value: first.value }, { options: grouped });
        expect(c.shows(field)).toEqual('First');
        await c.pick(field, 'Second', settle);
        expect(host.model['value']).toBe(2);
        expect(c.shows(field)).toEqual('Second');
      });

      it('lets the user pick an option with the value null', async () => {
        const withNone = [{ label: 'None', value: null }, ...options];
        const { host, field, settle } = await render({ value: first.value }, { options: withNone });
        await c.pick(field, 'None', settle);
        expect(host.model['value']).toBeNull();
        expect(c.shows(field)).toEqual('None');
      });

      it('lets the user pick an option with the value null in an empty field', async () => {
        const withNone = [{ label: 'None', value: null }, ...options];
        const { f, host, field, settle } = await render({}, { options: withNone });
        await c.pick(field, 'None', settle);
        expect(host.model).toEqual({ value: null });
        expect(f.formControl!.dirty).toBe(true);
        expect(c.shows(field)).toEqual('None');
      });
    }
  });
});
