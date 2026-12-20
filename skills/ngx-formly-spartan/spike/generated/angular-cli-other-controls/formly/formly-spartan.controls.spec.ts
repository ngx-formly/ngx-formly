/**
 * Behaviour checks that are the same for every form control.
 * Copy this file next to the created code, and add an entry to `cases` for each type that isn't a standard one.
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
  /** Props every check needs, such as limits. For a type with options, leave `options` out and set `options` below. */
  props?: Record<string, unknown>;
  /** Whether the type reads `props.options`. The checks then provide them, labelled `First` and `Second`. */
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
}

interface ModelValue {
  value: unknown;
  shown: unknown;
}

const textOf = (element: Element | null | undefined) => element?.textContent?.trim();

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

const pressedLabels = (field: HTMLElement) =>
  Array.from(field.querySelectorAll('[aria-pressed=true]'), textOf).join();

const pressToggle = async (field: HTMLElement, label: unknown, settle: Settle) => {
  const buttons = Array.from(field.querySelectorAll('button'));
  buttons.find((button) => textOf(button) === label)!.click();
  await settle();
};

/** For the entries with a list as the model, which have their own values. */
const firstAndSecond = [
  { label: 'First', value: 1 },
  { label: 'Second', value: 2 },
];

const cases: Case[] = [
  // Two standard types, as examples.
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
    type: 'switch',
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
      Array.from(field.querySelectorAll('[role=slider]'), (thumb) =>
        thumb.getAttribute('aria-valuenow'),
      ).join(),
    pick: async (field, _shown, settle) => {
      press(field.querySelectorAll('[role=slider]')[1], 'ArrowRight');
      await settle();
    },
  },
  {
    type: 'native-select',
    options: true,
    control: (field) => field.querySelector('select')!,
    shows: (field) => textOf(field.querySelector('select')!.selectedOptions[0]),
    pick: async (field, shown, settle) => {
      const select = field.querySelector('select')!;
      select.value = Array.from(select.options).find((option) => textOf(option) === shown)!.value;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await settle();
    },
  },
  {
    type: 'toggle-group',
    options: true,
    control: (field) => field.querySelector('button')!,
    shows: pressedLabels,
    pick: pressToggle,
  },
  {
    // toggle-group with multiple
    type: 'toggle-group',
    props: { multiple: true, options: firstAndSecond },
    values: [
      { value: [1], shown: 'First' },
      { value: [1, 2], shown: 'First,Second' },
    ],
    control: (field) => field.querySelector('button')!,
    shows: pressedLabels,
    pick: (field, _shown, settle) => pressToggle(field, 'Second', settle),
  },
  {
    type: 'input-otp',
    props: { length: 4 },
    values: [
      { value: '1234', shown: '1234' },
      { value: '5678', shown: '5678' },
    ],
    control: (field) => field.querySelector('input')!,
    shows: (field) =>
      Array.from(field.querySelectorAll('hlm-input-otp-slot'), (slot) => textOf(slot)).join(''),
    pick: (field, shown, settle) => type(field.querySelector('input')!, `${shown}`, settle),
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
    // combobox with multiple
    type: 'combobox',
    props: { multiple: true, options: firstAndSecond },
    values: [
      { value: [1], shown: 'First' },
      { value: [1, 2], shown: 'First,Second' },
    ],
    control: (field) => field.querySelector('input')!,
    shows: (field) => Array.from(field.querySelectorAll('hlm-combobox-chip'), textOf).join(),
    pick: async (field, _shown, settle) => {
      field.querySelector('input')!.click();
      await settle();
      await pickOption('Second', settle);
    },
  },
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
    type: 'date-picker',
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
  {
    type: 'date-range-picker',
    values: [
      {
        value: [new Date(2024, 4, 10), new Date(2024, 4, 12)],
        shown: 'Fri May 10 2024 - Sun May 12 2024',
      },
      {
        value: [new Date(2024, 4, 20), new Date(2024, 4, 22)],
        shown: 'Mon May 20 2024 - Wed May 22 2024',
      },
    ],
    control: (field) => field.querySelector('button')!,
    shows: (field) => textOf(field.querySelector('button')),
    pick: async (field, _shown, settle) => {
      field.querySelector('button')!.click();
      await settle();
      await pickDay(20, settle);
      await pickDay(22, settle);
    },
  },
];

const options = [
  { label: 'First', value: 1 },
  { label: 'Second', value: 2 },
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
  describe.each(cases)('$type', (c) => {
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
        props: {
          label: 'Label',
          description: 'Help',
          ...(c.options ? { options } : {}),
          ...c.props,
          ...props,
        },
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

    it('calls props.change with the new value, after the model is updated', async () => {
      const calls: unknown[][] = [];
      const change = (f: FormlyFieldConfig, value: unknown) =>
        calls.push([value, f.formControl!.value]);
      const { field, settle } = await render({ value: first.value }, { change });
      await c.pick(field, second.shown, settle);
      expect(calls.at(-1)).toEqual([second.value, second.value]);
      if (!c.severalChanges) {
        expect(calls.length).toBe(1);
      }
    });

    it('keeps the picked value until submit with updateOn submit', async () => {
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
      expect(
        described.some((ids) => ids?.includes(errorId(f)) && ids.includes(`${f.id}-description`)),
      ).toBe(true);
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
      const { field, settle } = await render(
        {},
        { tabindex: 3, attributes: { 'aria-label': 'Custom' } },
      );
      await settle();
      const control = c.control(field);
      expect(control.getAttribute('tabindex')).toBe('3');
      const named = control.closest('[aria-label="Custom"]');
      expect(named === control || !!named?.matches('[role=group], [role=radiogroup]')).toBe(true);
    });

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

      it('lets the user pick an option with the value null', async () => {
        const withNone = [{ label: 'None', value: null }, ...options];
        const { host, field, settle } = await render({ value: first.value }, { options: withNone });
        await c.pick(field, 'None', settle);
        expect(host.model['value']).toBeNull();
        expect(c.shows(field)).toEqual('None');
      });
    }
  });
});
