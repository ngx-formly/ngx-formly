import {
  ChangeDetectionStrategy,
  Component,
  ErrorHandler,
  inject,
  InjectionToken,
  NgModule,
  provideZoneChangeDetection,
  provideZonelessChangeDetection,
  signal,
  Type,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BehaviorSubject } from 'rxjs';
import {
  ConfigOption,
  FieldArrayType,
  FieldArrayTypeConfig,
  FieldType,
  FieldTypeConfig,
  FieldWrapper,
  FormlyConfig,
  FormlyField,
  FormlyFieldConfig,
  FormlyForm,
  FormlyFormOptions,
  FormlyModule,
  provideFormlyCore,
  TypeOption,
  WrapperOption,
} from '@ngx-formly/core';
import { provideFormlySignals } from '@ngx-formly/core/signals';
import { FormlyFieldConfigCache } from '../models';

@Component({ selector: 'formly-test-wrapper', template: '<b class="wrapper"><ng-container #fieldComponent /></b>' })
class TestWrapper extends FieldWrapper {}

@Component({
  selector: 'formly-test-input',
  imports: [ReactiveFormsModule],
  template: '<input [formControl]="formControl" />',
})
class InputType extends FieldType<FieldTypeConfig> {}

@Component({ selector: 'formly-test-rich', template: '<i class="rich">{{ props.label }}|{{ props["hint"] }}</i>' })
class RichType extends FieldType<FieldTypeConfig> {
  override defaultOptions: Partial<FieldTypeConfig> = {
    defaultValue: 'default',
    wrappers: ['frame'],
    props: { label: 'Label', required: true },
    expressions: { 'props.hint': (field) => `hint ${field.model.text ?? ''}` },
  };

  onPopulate(field: FormlyFieldConfig) {
    field.props.populated = true;
  }
}

@Component({ selector: 'formly-test-other', template: '<i class="other">{{ field.id }}</i>' })
class OtherType extends FieldType {}

@Component({
  selector: 'formly-test-repeat',
  imports: [FormlyField],
  template: '@for (f of field.fieldGroup; track f) { <formly-field [field]="f" /> }',
})
class RepeatType extends FieldArrayType<FieldArrayTypeConfig> {}

@Component({
  selector: 'formly-test-section',
  imports: [FormlyField],
  template: '<u>@for (f of field.fieldGroup; track f) { <formly-field [field]="f" /> }</u>',
})
class SectionType extends FieldType {
  // The nested type is only known once this component is loaded.
  override defaultOptions: FormlyFieldConfig = { fieldGroup: [{ key: 'inner', type: 'rich' }] };
}

@Component({
  selector: 'formly-test-steps',
  imports: [FormlyField],
  template: `
    @for (f of field.fieldGroup; track f) {
      <em>{{ f.props.label }}:{{ f.formControl.valid }}</em>
      <formly-field [field]="f" />
    }
  `,
})
class StepsType extends FieldType {}

@Component({
  selector: 'formly-test-preview',
  imports: [FormlyField],
  template: '@if (preview(); as f) { <formly-field [field]="f" /> }',
})
class PreviewType extends FieldType {
  preview = signal<FormlyFieldConfig>(null);

  show(type: string) {
    const field = { form: new FormGroup({}), model: {}, options: {}, fieldGroup: [{ key: 'preview', type }] };
    this.preview.set(this.options.build(field));
  }
}

@Component({
  selector: 'formly-test-group',
  imports: [FormlyField],
  template: '@for (f of field.fieldGroup; track f) { <formly-field [field]="f" /> }',
})
class GroupType extends FieldType {}

@Component({ selector: 'formly-test-legacy', template: '', standalone: false })
class LegacyType extends FieldType {}

const formTemplate = `
  @if (visible()) {
    <p>{{ f.initializing() }}</p>
    <formly-form
      #f
      [form]="form"
      [model]="model()"
      [fields]="fields()"
      [options]="options"
      (modelChange)="modelChange($event)"
      (fieldChange)="fieldChange($event)"
    />
  }
`;

class FormHost {
  visible = signal(true);
  form = new FormGroup({});
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- The tests use models of different shapes.
  model = signal<any>({});
  fields = signal<FormlyFieldConfigCache[]>([]);
  options: FormlyFormOptions = {};
  modelChange = vi.fn();
  fieldChange = vi.fn();
}

@Component({ imports: [FormlyForm], changeDetection: ChangeDetectionStrategy.OnPush, template: formTemplate })
class StandaloneHost extends FormHost {}

@Component({ standalone: false, changeDetection: ChangeDetectionStrategy.OnPush, template: formTemplate })
class ModuleHost extends FormHost {}

@NgModule({ declarations: [ModuleHost], imports: [FormlyModule] })
class HostModule {}

const components: Record<string, Type<FieldType>> = {
  rich: RichType,
  other: OtherType,
  repeat: RepeatType,
  section: SectionType,
};
const flush = async () => {
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve));
  }
};

/** A type or wrapper that is loaded when the test calls `resolve()` or `reject()`. */
function lazy<T>(name: string, component: Type<T>) {
  const calls: { resolve: () => void; reject: () => void }[] = [];
  const loader = vi.fn(
    () =>
      new Promise<Type<T>>((resolve, reject) =>
        calls.push({ resolve: () => resolve(component), reject: () => reject(new Error(`Failed: ${name}`)) }),
      ),
  );

  return {
    option: { name, loadComponent: loader },
    loader,
    resolve: () => (calls.at(-1)?.resolve(), flush()),
    reject: () => (calls.at(-1)?.reject(), flush()),
  };
}
const lazyType = (name: string) => lazy(name, components[name]);

interface SetupOptions {
  types?: TypeOption[];
  wrappers?: WrapperOption[];
  extras?: ConfigOption['extras'];
  mode?: 'zoneless' | 'zone' | 'module' | 'signals';
}

let handleError: ReturnType<typeof vi.fn>;
let consoleError: ReturnType<typeof vi.spyOn>;
let host: Type<FormHost>;

function setup({ types = [], wrappers, extras, mode = 'zoneless' }: SetupOptions = {}) {
  TestBed.resetTestingModule();
  const config: ConfigOption = {
    extras,
    types: [{ name: 'input', component: InputType }, { name: 'repeat', component: RepeatType }, ...types],
    wrappers: wrappers ?? [{ name: 'frame', component: TestWrapper }],
  };
  host = mode === 'module' ? ModuleHost : StandaloneHost;
  TestBed.configureTestingModule({
    imports: mode === 'module' ? [HostModule, FormlyModule.forRoot(config)] : [],
    providers: [
      mode === 'zone' || mode === 'module' ? provideZoneChangeDetection() : provideZonelessChangeDetection(),
      mode === 'module' ? [] : provideFormlyCore(config),
      mode === 'signals' ? provideFormlySignals() : [],
      { provide: ErrorHandler, useValue: { handleError } },
    ],
  });
}

async function render(fields: FormlyFieldConfig[], model = {}) {
  const fixture = TestBed.createComponent(host);
  fixture.componentInstance.fields.set(fields);
  fixture.componentInstance.model.set(model);
  fixture.autoDetectChanges();
  await flush();

  return fixture;
}

const count = (fixture: ComponentFixture<FormHost>, selector: string) =>
  fixture.nativeElement.querySelectorAll(selector).length;
const isInitializing = (fixture: ComponentFixture<FormHost>) =>
  fixture.nativeElement.querySelector('p').textContent === 'true';
const typeInto = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event('input'));
};
const instanceOf = <T>(field: FormlyFieldConfigCache) =>
  (field._componentRefs.at(-1) as unknown as { instance: T }).instance;

function snapshot(fixture: ComponentFixture<FormHost>) {
  const { form, fields, options, modelChange } = fixture.componentInstance;
  const pick = (f: FormlyFieldConfig): unknown => ({
    id: f.id,
    type: f.type,
    key: f.key,
    wrappers: f.wrappers,
    props: { ...f.props },
    hide: f.hide,
    fieldGroup: f.fieldGroup?.map(pick),
  });

  return {
    html: fixture.nativeElement.innerHTML.replace(/<!--.*?-->/g, '').replace(/ (_ng|ng-reflect)[\w-]*(="[^"]*")?/g, ''),
    // Strings also compare the order of the keys.
    value: JSON.stringify(form.value),
    model: JSON.stringify(fields()[0].parent.model),
    status: form.status,
    errors: form.errors,
    modelChanges: modelChange.mock.calls,
    options: Object.keys(options).sort(),
    fields: fields().map(pick),
  };
}

beforeEach(() => {
  handleError = vi.fn();
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  expect(handleError).not.toHaveBeenCalled();
  consoleError.mockRestore();
});

describe('loadComponent', () => {
  describe('builds the same form as components in the initial bundle', () => {
    const cases: Record<string, { types: string[]; fields: () => FormlyFieldConfig[]; model?: () => object }> = {
      'a lazy field before another field': {
        types: ['rich'],
        fields: () => [
          { key: 'lazy', type: 'rich' },
          { key: 'text', type: 'input' },
        ],
      },
      'two lazy types': {
        types: ['rich', 'other'],
        fields: () => [
          { key: 'text', type: 'input' },
          { key: 'other', type: 'other' },
          { key: 'lazy', type: 'rich' },
        ],
      },
      'a group without a key': {
        types: ['rich'],
        fields: () => [
          {
            fieldGroup: [
              { key: 'lazy', type: 'rich' },
              { key: 'text', type: 'input', props: { required: true } },
            ],
          },
        ],
      },
      'an array with rows': {
        types: ['repeat', 'rich'],
        fields: () => [{ key: 'list', type: 'repeat', fieldArray: { type: 'rich' } }],
        model: () => ({ list: ['1', '2'] }),
      },
      'an array function with rows': {
        types: ['rich'],
        fields: () => [{ key: 'list', type: 'repeat', fieldArray: () => ({ type: 'rich' }) }],
        model: () => ({ list: ['1', undefined] }),
      },
      'hidden fields': {
        types: ['rich'],
        fields: () => [
          { key: 'a', type: 'rich', expressions: { hide: (field) => !field.model.text } },
          { key: 'b', type: 'rich' },
          { key: 'text', type: 'input', defaultValue: 'on' },
        ],
      },
      'a saved value that depends on a lazy default value': {
        types: ['rich'],
        fields: () => [
          { key: 'text', type: 'input', expressions: { hide: (field) => field.model.lazy !== 'default' } },
          { key: 'lazy', type: 'rich' },
        ],
        model: () => ({ text: 'saved' }),
      },
    };

    for (const mode of ['zoneless', 'zone', 'module', 'signals'] as const) {
      for (const [name, { types, fields, model }] of Object.entries(cases)) {
        it(`${name} (${mode})`, async () => {
          setup({ mode, types: types.map((type) => ({ name: type, component: components[type] })) });
          const expected = snapshot(await render(fields(), model?.()));

          const lazyTypes = types.map(lazyType);
          setup({ mode, types: lazyTypes.map(({ option }) => option) });
          const fixture = await render(fields(), model?.());
          expect(isInitializing(fixture)).toBe(true);
          expect(count(fixture, 'formly-field')).toBe(0);
          expect(fixture.componentInstance.form.errors).toEqual({ formlyLoading: true });

          for (const type of lazyTypes) {
            await type.resolve();
          }

          expect(isInitializing(fixture)).toBe(false);
          // The generated ids count the builds, and a type that is only known during the build needs a second one.
          const normalize = (value: object) => JSON.stringify(value, null, 2).replace(/formly_\d+/g, 'formly');
          if (name === 'an array function with rows') {
            expect(normalize(snapshot(fixture))).toBe(normalize(expected));
          } else {
            expect(snapshot(fixture)).toEqual(expected);
          }
        });
      }
    }
  });

  it('waits for the types that the first build reveals', async () => {
    const section = lazyType('section');
    const rich = lazyType('rich');
    setup({ types: [section.option, rich.option] });
    const fixture = await render([
      { key: 'group', type: 'section' },
      { key: 'text', type: 'input' },
    ]);
    expect(rich.loader).not.toHaveBeenCalled();

    await section.resolve();
    expect(rich.loader).toHaveBeenCalledTimes(1);
    expect(isInitializing(fixture)).toBe(true);
    expect(count(fixture, 'input')).toBe(0);
    expect(fixture.componentInstance.fieldChange).not.toHaveBeenCalled();

    await rich.resolve();
    expect(count(fixture, 'input, .rich')).toBe(2);
    expect(fixture.componentInstance.form.value).toEqual({ text: undefined, group: { inner: 'default' } });
    expect(fixture.componentInstance.form.valid).toBe(true);
  });

  it('loads in parallel and shows every field at once', async () => {
    const rich = lazyType('rich');
    const other = lazyType('other');
    setup({ types: [rich.option, other.option] });
    const fixture = await render([
      { key: 'text', type: 'input' },
      { key: 'rich', type: 'rich' },
      { key: 'other', type: 'other' },
    ]);
    expect(rich.loader).toHaveBeenCalledTimes(1);
    expect(other.loader).toHaveBeenCalledTimes(1);
    expect(fixture.isStable()).toBe(false);

    await rich.resolve();
    expect(count(fixture, 'input, .rich')).toBe(0);

    await other.resolve();
    expect(count(fixture, 'input, .rich, .other')).toBe(3);
    expect(fixture.isStable()).toBe(true);
    expect(fixture.componentInstance.fieldChange).toHaveBeenCalledTimes(1);
  });

  it('builds synchronously when nothing has to be loaded', async () => {
    const rich = lazyType('rich');
    setup({ types: [rich.option] });
    const first = await render([{ key: 'text', type: 'input' }]);
    expect(rich.loader).not.toHaveBeenCalled();
    expect(count(first, 'input')).toBe(1);

    await render([{ key: 'lazy', type: 'rich' }]);
    await rich.resolve();

    const fixture = TestBed.createComponent(host);
    fixture.componentInstance.fields.set([{ key: 'lazy', type: 'rich' }]);
    fixture.detectChanges();
    expect(isInitializing(fixture)).toBe(false);
    expect(count(fixture, '.rich')).toBe(1);
    expect(rich.loader).toHaveBeenCalledTimes(1);
  });

  it('loads a type once for forms that open together', async () => {
    const rich = lazyType('rich');
    setup({ types: [rich.option] });
    const first = await render([{ key: 'lazy', type: 'rich' }]);
    const second = await render([{ key: 'lazy', type: 'rich' }]);
    await rich.resolve();

    expect(rich.loader).toHaveBeenCalledTimes(1);
    expect(count(first, '.rich')).toBe(1);
    expect(count(second, '.rich')).toBe(1);
  });

  it('loads the component of an extended type, unless the type has its own component', async () => {
    const rich = lazyType('rich');
    setup({
      types: [rich.option, { name: 'child', extends: 'rich' }, { name: 'own', extends: 'rich', component: OtherType }],
    });
    const own = await render([{ key: 'lazy', type: 'own' }]);
    expect(rich.loader).not.toHaveBeenCalled();
    expect(count(own, '.other')).toBe(1);

    const child = await render([{ key: 'lazy', type: 'child' }]);
    await rich.resolve();
    expect(count(child, '.rich')).toBe(1);
  });

  it('does not use the component of an extended type while a lazy type loads', async () => {
    const other = lazyType('other');
    setup({
      types: [
        { name: 'rich', component: RichType },
        { ...other.option, extends: 'rich' },
      ],
    });
    const fixture = await render([{ key: 'lazy', type: 'other' }]);
    expect(count(fixture, '.rich, .other')).toBe(0);

    await other.resolve();
    expect(count(fixture, '.other')).toBe(1);
  });

  it('supports default exports and runs the loader in the injection context of the application', async () => {
    const token = new InjectionToken('token', { providedIn: 'root', factory: () => 'value' });
    let injected: string;
    const loadComponent = async () => {
      injected = inject(token);
      return { default: OtherType };
    };
    setup({ types: [{ name: 'other', loadComponent }] });
    const fixture = await render([{ key: 'lazy', type: 'other' }]);

    expect(injected).toBe('value');
    expect(count(fixture, '.other')).toBe(1);
  });

  describe('wrappers', () => {
    it.each<[string, Partial<TypeOption>, FormlyFieldConfig]>([
      ['the field', {}, { wrappers: ['frame'] }],
      ['the type', { wrappers: ['frame'] }, {}],
      ['the default options of the type', { defaultOptions: { wrappers: ['frame'] } }, {}],
    ])('loads a wrapper of %s up front', async (_, type, field) => {
      const frame = lazy('frame', TestWrapper);
      setup({ wrappers: [frame.option], types: [{ name: 'other', component: OtherType, ...type }] });
      const fixture = await render([{ key: 'lazy', type: 'other', ...field }]);
      expect(isInitializing(fixture)).toBe(true);
      expect(count(fixture, '.other')).toBe(0);

      await frame.resolve();
      expect(count(fixture, '.wrapper .other')).toBe(1);
      expect(fixture.componentInstance.form.valid).toBe(true);
    });

    it('does not load a default wrapper that the field replaces', async () => {
      const frame = lazy('frame', TestWrapper);
      setup({ wrappers: [frame.option], types: [{ name: 'other', component: OtherType, wrappers: ['frame'] }] });
      const fixture = await render([{ key: 'lazy', type: 'other', wrappers: [] }]);

      expect(frame.loader).not.toHaveBeenCalled();
      expect(count(fixture, '.other')).toBe(1);
    });

    it('waits for a wrapper that is only known to the component', async () => {
      const frame = lazy('frame', TestWrapper);
      setup({ wrappers: [frame.option], types: [{ name: 'rich', component: RichType }] });
      const fixture = await render([{ key: 'lazy', type: 'rich' }]);
      expect(isInitializing(fixture)).toBe(true);
      expect(fixture.componentInstance.form.valid).toBe(false);

      await frame.resolve();
      expect(count(fixture, '.wrapper .rich')).toBe(1);
      expect(fixture.componentInstance.form.valid).toBe(true);
    });
  });

  describe('field arrays', () => {
    const repeat = { name: 'repeat', component: RepeatType };
    const fieldArray = (field: FormlyFieldConfig) => ({ type: field.fieldGroup.length ? 'rich' : 'input' });

    it('loads the type of the rows before the first row is added', async () => {
      const rich = lazyType('rich');
      setup({ types: [repeat, rich.option] });
      const fixture = await render([{ key: 'list', type: 'repeat', fieldArray: { type: 'rich' } }]);
      await rich.resolve();

      instanceOf<RepeatType>(fixture.componentInstance.fields()[0]).add();
      fixture.detectChanges();
      expect(count(fixture, '.rich')).toBe(1);
    });

    it('only waits for the new row when its type was not known', async () => {
      const rich = lazyType('rich');
      setup({ types: [repeat, rich.option] });
      const fixture = await render(
        [
          { key: 'text', type: 'input' },
          { key: 'list', type: 'repeat', fieldArray },
        ],
        { list: ['x'] },
      );
      const { form, fields, modelChange, options } = fixture.componentInstance;
      const input = fixture.nativeElement.querySelector('input');
      typeInto(input, 'typed');
      expect(isInitializing(fixture)).toBe(false);
      expect(form.valid).toBe(true);

      instanceOf<RepeatType>(fields()[1]).add();
      await flush();
      expect(isInitializing(fixture)).toBe(false);
      expect(form.valid).toBe(false);
      expect(fixture.nativeElement.querySelector('input')).toBe(input);
      typeInto(input, 'typed again');

      await rich.resolve();
      expect(count(fixture, '.wrapper .rich')).toBe(1);
      expect(fixture.nativeElement.querySelector('input')).toBe(input);
      expect(form.value).toEqual({ text: 'typed again', list: ['x', 'default'] });
      expect(modelChange).toHaveBeenLastCalledWith({ text: 'typed again', list: ['x', 'default'] });
      expect(form.valid).toBe(true);

      options.resetModel();
      expect(form.value).toEqual({ text: undefined, list: ['x'] });
    });

    it('runs the hooks and value changes of a late field once it is loaded', async () => {
      const late = lazy('late', InputType);
      const calls: string[] = [];
      const hooks = Object.fromEntries(
        ['onChanges', 'onInit', 'afterContentInit', 'afterViewInit', 'onDestroy'].map((name) => [
          name,
          (field: FormlyFieldConfig) => calls.push(`${name} ${!!field.formControl}`),
        ]),
      );
      setup({ types: [repeat, late.option] });
      const fixture = await render([{ key: 'list', type: 'repeat', fieldArray: () => ({ type: 'late', hooks }) }]);
      const array = fixture.componentInstance.fields()[0];
      instanceOf<RepeatType>(array).add();
      await flush();
      expect(calls).toEqual([]);

      await late.resolve();
      expect(calls).toEqual(['onChanges true', 'onInit true', 'afterContentInit true', 'afterViewInit true']);
      typeInto(fixture.nativeElement.querySelector('input'), 'value');
      expect(array.model).toEqual(['value']);

      instanceOf<RepeatType>(array).remove(0);
      await flush();
      expect(calls.at(-1)).toMatch('onDestroy');
    });

    it('removes a row that is waiting', async () => {
      const rich = lazyType('rich');
      setup({ types: [repeat, rich.option] });
      const fixture = await render([{ key: 'list', type: 'repeat', fieldArray }], { list: ['x'] });
      const array = instanceOf<RepeatType>(fixture.componentInstance.fields()[0]);
      array.add();
      await flush();
      array.remove(1);
      await flush();
      expect(fixture.componentInstance.form.valid).toBe(true);

      await rich.resolve();
      expect(fixture.componentInstance.form.value).toEqual({ list: ['x'] });
    });

    it('hides and disables the parent of a row that is waiting', async () => {
      const run = async (rich?: ReturnType<typeof lazyType>) => {
        setup({ types: [repeat, rich?.option ?? { name: 'rich', component: RichType }] });
        const expressions = { hide: 'formState.hide', 'props.disabled': 'formState.disabled' };
        const fixture = await render([{ key: 'list', type: 'repeat', resetOnHide: false, fieldArray, expressions }], {
          list: ['x'],
        });
        const { options, fields, form } = fixture.componentInstance;
        const check = async (state: object) => {
          Object.assign(options.formState, state);
          options.detectChanges(fields()[0].parent);
          await flush();
        };
        instanceOf<RepeatType>(fields()[0]).add();
        await check({ disabled: true });
        await check({ disabled: false });
        await check({ hide: true });
        await rich?.resolve();
        const hidden = JSON.stringify(form.value);
        await check({ hide: false });

        return { hidden, value: JSON.stringify(form.value), rows: count(fixture, '.rich'), valid: form.valid };
      };

      expect(await run(lazyType('rich'))).toEqual(await run());
    });
  });

  describe('failures', () => {
    it('shows the other fields, keeps the form invalid and tries again in the next form', async () => {
      const rich = lazyType('rich');
      setup({ types: [rich.option] });
      const fields = () => [
        { key: 'text', type: 'input' },
        { key: 'lazy', type: 'rich' },
      ];
      const failed = await render(fields());
      await rich.reject();
      expect(consoleError).toHaveBeenCalledTimes(1);
      expect(isInitializing(failed)).toBe(false);
      expect(count(failed, 'input')).toBe(1);
      expect(failed.componentInstance.form.errors).toEqual({ formlyLoading: true });

      failed.componentInstance.model.set({ text: 'new' });
      await flush();
      expect(rich.loader).toHaveBeenCalledTimes(1);
      expect(count(failed, 'input')).toBe(1);
      expect(failed.componentInstance.form.valid).toBe(false);

      const next = await render(fields());
      expect(rich.loader).toHaveBeenCalledTimes(2);
      await rich.resolve();
      expect(count(next, 'input, .rich')).toBe(2);
      expect(next.componentInstance.form.valid).toBe(true);
    });

    it('does not keep a loader that throws synchronously', async () => {
      const loadComponent = vi.fn(async () => OtherType);
      loadComponent.mockImplementationOnce(() => {
        throw new Error('Failed');
      });
      setup({ types: [{ name: 'other', loadComponent }] });
      await render([{ key: 'lazy', type: 'other' }]);
      const next = await render([{ key: 'lazy', type: 'other' }]);

      expect(loadComponent).toHaveBeenCalledTimes(2);
      expect(count(next, '.other')).toBe(1);
    });

    it.each([
      ['a component that is not standalone', LegacyType],
      ['nothing', undefined],
      ['a class that is not a component', class {} as Type<FieldType>],
    ])('rejects %s', async (_, component) => {
      setup({ types: [{ name: 'other', loadComponent: async () => component }] });
      const fixture = await render([{ key: 'lazy', type: 'other' }]);

      expect(consoleError.mock.calls[0][1].message).toContain('must return a standalone component');
      expect(fixture.componentInstance.form.valid).toBe(false);
    });
  });

  describe('changes during a load', () => {
    it('ignores the result when the form is destroyed', async () => {
      const rich = lazyType('rich');
      setup({ types: [rich.option] });
      const fixture = await render([{ key: 'lazy', type: 'rich' }]);
      fixture.componentInstance.visible.set(false);
      await flush();
      expect(fixture.componentInstance.form.errors).toBeNull();

      await rich.resolve();
      expect(fixture.componentInstance.form.controls).toEqual({});
    });

    it('ignores the previous fields when the fields are replaced', async () => {
      const rich = lazyType('rich');
      const other = lazyType('other');
      setup({ types: [rich.option, other.option] });
      const fixture = await render([{ key: 'rich', type: 'rich' }]);
      fixture.componentInstance.fields.set([{ key: 'other', type: 'other' }]);
      await flush();
      await rich.resolve();
      expect(isInitializing(fixture)).toBe(true);

      await other.resolve();
      expect(count(fixture, '.rich')).toBe(0);
      expect(count(fixture, '.other')).toBe(1);
      expect(Object.keys(fixture.componentInstance.form.controls)).toEqual(['other']);
      expect(fixture.componentInstance.form.valid).toBe(true);
    });

    it('uses the latest model', async () => {
      const rich = lazyType('rich');
      setup({ types: [rich.option] });
      const fixture = await render([{ key: 'lazy', type: 'rich' }]);
      fixture.componentInstance.model.set({ lazy: 'latest' });
      await flush();
      await rich.resolve();

      expect(rich.loader).toHaveBeenCalledTimes(1);
      expect(fixture.componentInstance.form.value).toEqual({ lazy: 'latest' });
    });
  });

  it('waits again when a visible form gets fields with other lazy types', async () => {
    const fields = [
      () => [{ key: 'text', type: 'input', props: { required: true } }],
      () => [
        { key: 'next', type: 'input' },
        { key: 'lazy', type: 'rich' },
      ],
    ];
    const run = async (rich?: ReturnType<typeof lazyType>) => {
      setup({ types: [rich?.option ?? { name: 'rich', component: RichType }] });
      const fixture = await render(fields[0]());
      fixture.componentInstance.fields.set(fields[1]());
      await flush();
      if (rich) {
        expect(count(fixture, 'input')).toBe(0);
        await rich.resolve();
      }

      return { ...snapshot(fixture), controls: Object.keys(fixture.componentInstance.form.controls) };
    };

    expect(await run(lazyType('rich'))).toEqual(await run());
  });

  it.each<ConfigOption['extras']>([
    { immutable: true },
    { checkExpressionOn: 'changeDetectionCheck' },
    { renderFormlyFieldElement: false },
    { lazyRender: false },
  ])('supports %o', async (extras) => {
    const rich = lazyType('rich');
    const repeat = { name: 'repeat', component: RepeatType };
    setup({ types: [rich.option, repeat], extras });
    const fixture = await render([
      { key: 'text', type: 'input' },
      { key: 'list', type: 'repeat', fieldArray: () => ({ type: 'rich' }) },
    ]);
    const form = fixture.componentInstance.form;
    fixture.componentInstance.model.set({ list: [undefined] });
    await flush();
    expect(form.valid).toBe(false);

    await rich.resolve();
    expect(count(fixture, 'input, .wrapper .rich')).toBe(2);
    expect(form.value).toEqual({ text: undefined, list: ['default'] });
    typeInto(fixture.nativeElement.querySelector('input'), 'typed');
    await flush();
    expect(fixture.nativeElement.querySelector('.rich').textContent).toContain('Label');
    expect(form.valid).toBe(true);
  });

  it('keeps the errors that the application sets on the form', async () => {
    const rich = lazyType('rich');
    setup({ types: [rich.option] });
    const fixture = TestBed.createComponent(host);
    const { form, fields } = fixture.componentInstance;
    form.addValidators(() => ({ custom: true }));
    fields.set([{ key: 'lazy', type: 'rich' }]);
    fixture.autoDetectChanges();
    await flush();
    expect(form.errors).toMatchObject({ formlyLoading: true });

    await rich.resolve();
    expect(form.errors).toEqual({ custom: true });
  });

  it('stays invalid until every form component that shares the form is ready', async () => {
    const rich = lazyType('rich');
    const other = lazyType('other');
    setup({ types: [rich.option, other.option] });
    const form = new FormGroup({});
    for (const type of ['rich', 'other']) {
      const fixture = TestBed.createComponent(host);
      fixture.componentInstance.form = form;
      fixture.componentInstance.fields.set([{ key: type, type }]);
      fixture.autoDetectChanges();
    }
    await flush();

    await rich.resolve();
    expect(form.errors).toEqual({ formlyLoading: true });
    await other.resolve();
    expect(form.valid).toBe(true);
  });

  it('waits for its own types when another form uses the same options', async () => {
    const rich = lazyType('rich');
    setup({ types: [rich.option] });
    const options = {};
    const create = async (fields: FormlyFieldConfig[]) => {
      const fixture = TestBed.createComponent(host);
      fixture.componentInstance.options = options;
      fixture.componentInstance.fields.set(fields);
      fixture.autoDetectChanges();
      await flush();
      return fixture;
    };
    const waiting = await create([{ key: 'lazy', type: 'rich' }]);
    const ready = await create([{ key: 'text', type: 'input' }]);
    expect(count(ready, 'input')).toBe(1);
    expect(isInitializing(waiting)).toBe(true);

    await rich.resolve();
    expect(count(waiting, '.rich')).toBe(1);
  });

  describe('fields that wait after the form is displayed', () => {
    const list = (fieldArray: FormlyFieldConfig['fieldArray'], key = 'list') => ({ key, type: 'repeat', fieldArray });
    const arrayOf = (fixture: ComponentFixture<FormHost>, index = 0) =>
      instanceOf<RepeatType>(fixture.componentInstance.fields()[index]);

    it('keeps the values of the rows after an inserted row', async () => {
      const late = lazy('late', InputType);
      setup({ types: [late.option] });
      const fixture = await render(
        [list(({ model, fieldGroup }) => ({ type: model.length > 1 && !fieldGroup.length ? 'late' : 'input' }))],
        { list: ['x'] },
      );
      arrayOf(fixture).add(0, 'new');
      await flush();
      await late.resolve();

      const inputs: HTMLInputElement[] = [...fixture.nativeElement.querySelectorAll('input')];
      expect(inputs.map(({ value }) => value)).toEqual(['new', 'x']);
      typeInto(inputs[0], 'edited');
      expect(fixture.componentInstance.form.value).toEqual({ list: ['edited', 'x'] });
      expect(fixture.componentInstance.fields()[0].model).toEqual(['edited', 'x']);
    });

    it.each([
      ['unchanged', InputType, [{ list: [undefined] }]],
      ['changed', RichType, [{ list: [undefined] }, { list: ['default'] }]],
    ])('reports the model once when it is %s by the loaded type', async (_, component: Type<FieldType>, expected) => {
      const late = lazy('late', component);
      setup({ types: [late.option] });
      const fixture = await render([list(() => ({ type: 'late' }))]);
      arrayOf(fixture).add();
      await flush();
      await late.resolve();

      expect(fixture.componentInstance.modelChange.mock.calls.map(([model]) => model)).toEqual(expected);
    });

    it('keeps validating other fields and forms after a late field throws', async () => {
      const late = lazy('late', InputType);
      setup({ types: [late.option] });
      const row = () => ({ type: 'late', props: { required: true } });
      const fixture = await render([list(row, 'a'), list(row, 'b')]);
      const [a, b] = fixture.componentInstance.fields();
      TestBed.inject(FormlyConfig).extensions.failing = {
        onPopulate: (field) => {
          if (field.parent === a) {
            throw new Error('Failed to build');
          }
        },
      };
      arrayOf(fixture, 0).add();
      arrayOf(fixture, 1).add();
      await flush();
      await late.resolve();

      expect(handleError).toHaveBeenCalledTimes(1);
      handleError.mockClear();
      expect(b.fieldGroup[0].formControl.valid).toBe(false);
      const other = await render([{ key: 'text', type: 'input', props: { required: true } }]);
      expect(other.componentInstance.form.valid).toBe(false);
    });

    describe.each(['array first', 'fixed field first'])('a field with a fixed path (%s)', (order) => {
      const setupFixed = async (fixed: FormlyFieldConfig, row: FormlyFieldConfig, model: object) => {
        const late = lazy('late', InputType);
        const lateGroup = lazy('late-group', GroupType);
        setup({ types: [late.option, lateGroup.option, { name: 'group', component: GroupType }] });
        let rows = 0;
        const array = list(() => ({
          ...row,
          type: rows++ < 2 ? row.type : row.type === 'group' ? 'late-group' : 'late',
        }));
        const fixture = TestBed.createComponent(host);
        fixture.componentInstance.form = new FormGroup({ list: new FormArray([]) });
        fixture.componentInstance.fields.set(order === 'array first' ? [array, fixed] : [fixed, array]);
        fixture.componentInstance.model.set(model);
        fixture.autoDetectChanges();
        await flush();

        return {
          fixture,
          late,
          lateGroup,
          array: array as FormlyFieldConfigCache,
          fixed: fixed as FormlyFieldConfigCache,
        };
      };

      it('shares the control of the row', async () => {
        const { fixture, array, fixed } = await setupFixed(
          { key: 'list.0', type: 'input' },
          { type: 'input' },
          { list: ['x', 'y'] },
        );

        expect(fixed.formControl).toBe(array.fieldGroup[0].formControl);
        fixed.formControl.setValue('typed');
        expect(fixture.componentInstance.form.value).toEqual({ list: ['typed', 'y'] });
      });

      it('connects to a late row once it is loaded', async () => {
        const { fixture, array, fixed, late } = await setupFixed(
          { key: 'list.0', type: 'input' },
          { type: 'input' },
          { list: ['x', 'y'] },
        );
        instanceOf<RepeatType>(array).add(0, 'new');
        await flush();
        expect(fixture.componentInstance.form.value).toEqual({ list: ['x', 'y'] });
        // Rebuilds do not connect it to the next row either.
        fixture.componentInstance.options.build();
        await flush();
        expect(fixture.componentInstance.form.value).toEqual({ list: ['x', 'y'] });
        await late.resolve();

        expect(fixed.formControl).toBe(array.fieldGroup[0].formControl);
        const input: HTMLInputElement =
          fixture.nativeElement.querySelectorAll('input')[order === 'array first' ? 3 : 0];
        typeInto(input, 'typed');
        expect(fixture.componentInstance.form.value).toEqual({ list: ['typed', 'x', 'y'] });
        expect(fixture.componentInstance.form.valid).toBe(true);
      });

      it('connects to a field of a late row once it is loaded', async () => {
        const { fixture, array, fixed, lateGroup } = await setupFixed(
          { key: 'list.0.name', type: 'input' },
          { type: 'group', fieldGroup: [{ key: 'name', type: 'input' }] },
          { list: [{ name: 'x' }, { name: 'y' }] },
        );
        instanceOf<RepeatType>(array).add(0, { name: 'new' });
        await flush();
        await lateGroup.resolve();

        expect(fixed.formControl).toBe(array.fieldGroup[0].fieldGroup[0].formControl);
        expect(fixture.componentInstance.form.value).toEqual({ list: [{ name: 'new' }, { name: 'x' }, { name: 'y' }] });
        expect(fixture.componentInstance.form.valid).toBe(true);
      });

      it('connects to the next row when the late row is removed', async () => {
        const { fixture, array, fixed, late } = await setupFixed(
          { key: 'list.0', type: 'input' },
          { type: 'input' },
          { list: ['x', 'y'] },
        );
        instanceOf<RepeatType>(array).add(0, 'new');
        await flush();
        instanceOf<RepeatType>(array).remove(0);
        await flush();
        await late.resolve();

        expect(fixed.formControl).toBe(array.fieldGroup[0].formControl);
        expect(fixture.componentInstance.form.value).toEqual({ list: ['x', 'y'] });
        expect(fixture.componentInstance.form.valid).toBe(true);
      });
    });

    describe.each(['eager', 'late'])('a row with an %s type behaves the same', (kind) => {
      /** The first row uses `type`, the next ones a type that is only known once they are added. */
      const setupRows = async (
        type: 'input' | 'group',
        getFields: (array: FormlyFieldConfig) => FormlyFieldConfig[],
      ) => {
        const component = type === 'input' ? InputType : GroupType;
        const late = lazy('late', component);
        setup({
          types: [{ name: 'group', component: GroupType }, kind === 'late' ? late.option : { name: 'late', component }],
        });
        const fieldGroup = [{ key: 'name', type: 'input' }];
        const array: FormlyFieldConfigCache = list(({ fieldGroup: rows }) => ({
          type: rows.length ? 'late' : type,
          ...(type === 'group' ? { fieldGroup } : {}),
        }));

        return { array, late, fields: getFields(array) };
      };
      const setupFixed = async (fixed: FormlyFieldConfigCache) => {
        const late = lazy('late', InputType);
        setup({ types: [kind === 'late' ? late.option : { name: 'late', component: InputType }] });
        let rows = 0;
        const array: FormlyFieldConfigCache = list(() => ({ type: rows++ < 2 ? 'input' : 'late' }));
        const fixture = await render([array, fixed], { list: ['x', 'y'] });
        instanceOf<RepeatType>(array).add(0, 'new');

        return { array, late, fixture };
      };

      it.each(['displayed again', 'given the same fields'])('when the form is %s during the load', async (action) => {
        const fixed: FormlyFieldConfigCache = { key: 'list.0', type: 'input' };
        const { array, late, fixture } = await setupFixed(fixed);
        const { visible, fields, form } = fixture.componentInstance;
        if (action === 'displayed again') {
          visible.set(false);
          await flush();
          visible.set(true);
        } else {
          fields.set([array, fixed]);
        }
        await flush();
        await late.resolve();

        expect(fixed.formControl).toBe(array.fieldGroup[0].formControl);
        fixed.formControl.setValue('typed');
        expect(form.value).toEqual({ list: ['typed', 'x', 'y'] });
        expect(form.valid).toBe(true);
      });

      it('when the form without a fixed field is displayed again during the load', async () => {
        const { array, late, fields } = await setupRows('input', (array) => [array]);
        const fixture = await render(fields, { list: ['x'] });
        instanceOf<RepeatType>(array).add(0, 'new');
        fixture.componentInstance.visible.set(false);
        await flush();
        fixture.componentInstance.visible.set(true);
        await flush();
        await late.resolve();

        expect(fixture.componentInstance.form.value).toEqual({ list: ['new', 'x'] });
        expect(fixture.componentInstance.form.valid).toBe(true);
      });

      it('when a hide expression of a fixed field is checked during the load', async () => {
        const fixed: FormlyFieldConfigCache = { key: 'list.0', type: 'input', expressions: { hide: () => false } };
        const { array, late, fixture } = await setupFixed(fixed);
        fixture.componentInstance.options.build();
        await flush();
        await late.resolve();

        expect(fixed.formControl).toBe(array.fieldGroup[0].formControl);
        expect(fixture.componentInstance.form.value).toEqual({ list: ['new', 'x', 'y'] });
        expect(fixture.componentInstance.form.valid).toBe(true);
      });

      it.each([true, false])('when a fixed field is hidden during the load (displayed again: %s)', async (show) => {
        const fixed: FormlyFieldConfigCache = { key: 'list.0', type: 'input' };
        const { array, late, fixture } = await setupFixed(fixed);
        const { form, options } = fixture.componentInstance;
        fixed.hide = true;
        options.detectChanges(fixed);
        if (show) {
          fixed.hide = false;
          options.detectChanges(fixed);
        }
        await flush();
        await late.resolve();

        expect(fixed.formControl).toBe(array.fieldGroup[0].formControl);
        expect(form.value).toEqual({ list: ['new', 'x', 'y'] });
        expect(form.valid).toBe(true);
      });

      it('when its group is disabled during the load and enabled later', async () => {
        const group: FormlyFieldConfig = { key: 'g', props: {} };
        const { array, late, fields } = await setupRows('group', (array) => [{ ...group, fieldGroup: [array] }]);
        const fixture = await render(fields, { g: { list: [{ name: 'x' }] } });
        instanceOf<RepeatType>(array).add(undefined, { name: 'new' });
        await flush();
        fields[0].props.disabled = true;
        await flush();
        await late.resolve();
        const controls = () => array.fieldGroup.map(({ fieldGroup: [{ formControl }] }) => formControl.disabled);
        expect(controls()).toEqual([true, true]);

        fields[0].props.disabled = false;
        fixture.componentInstance.options.build();
        await flush();
        expect(controls()).toEqual([false, false]);
        expect(fixture.componentInstance.form.value).toEqual({ g: { list: [{ name: 'x' }, { name: 'new' }] } });
      });

      it.each<[string, FormlyFieldConfig]>([
        ['a value', { props: { disabled: true } }],
        ['an expression', { expressions: { 'props.disabled': () => true } }],
      ])('in a group without a key that is disabled with %s', async (_, group) => {
        const { array, late, fields } = await setupRows('input', (array) => [{ ...group, fieldGroup: [array] }]);
        await render(fields, { list: ['x'] });
        instanceOf<RepeatType>(array).add(undefined, 'new');
        await flush();
        await late.resolve();

        expect(array.fieldGroup.map(({ formControl }) => formControl.disabled)).toEqual([false, false]);
      });
    });

    it('disables a late row when its group was disabled while it was loading', async () => {
      const late = lazy('late', InputType);
      setup({ types: [late.option] });
      const array: FormlyFieldConfigCache = list(({ fieldGroup }) => ({ type: fieldGroup.length ? 'late' : 'input' }));
      const group: FormlyFieldConfig = { key: 'group', props: {}, fieldGroup: [array] };
      const fixture = await render([group], { group: { list: ['x'] } });
      instanceOf<RepeatType>(array).add();
      await flush();
      group.props.disabled = true;
      await flush();
      await late.resolve();

      expect(array.fieldGroup.map(({ formControl }) => formControl.disabled)).toEqual([true, true]);
      group.props.disabled = false;
      await flush();
      expect(array.fieldGroup.map(({ formControl }) => formControl.disabled)).toEqual([false, false]);
      expect(fixture.componentInstance.form.valid).toBe(true);
    });

    describe('a hidden field that failed to load', () => {
      const failed = async (fields: FormlyFieldConfig[]) => {
        const late = lazy('late', InputType);
        setup({ types: [late.option] });
        const fixture = await render([{ key: 'text', type: 'input' }, ...fields]);
        await late.reject();

        return fixture;
      };

      it.each<[string, FormlyFieldConfig]>([
        ['hide', { key: 'a', type: 'late', hide: true }],
        ['a function', { key: 'a', type: 'late', expressions: { hide: () => true } }],
        ['a string', { key: 'a', type: 'late', expressions: { hide: 'true' } }],
        ['a hidden parent', { hide: true, fieldGroup: [{ key: 'a', type: 'late' }] }],
        ['a parent with an expression', { expressions: { hide: 'true' }, fieldGroup: [{ key: 'a', type: 'late' }] }],
      ])('does not make the form invalid (%s)', async (_, field) => {
        expect((await failed([field])).componentInstance.form.valid).toBe(true);
      });

      it.each<[string, FormlyFieldConfig]>([
        ['its own expression', { key: 'a', type: 'late', expressions: { hide: 'model.text !== "show"' } }],
        [
          'the expression of its parent',
          { expressions: { hide: 'model.text !== "show"' }, fieldGroup: [{ key: 'a', type: 'late' }] },
        ],
      ])('makes the form invalid while it is visible (%s)', async (_, field) => {
        const fixture = await failed([field]);
        const { form } = fixture.componentInstance;
        const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
        expect(form.valid).toBe(true);
        typeInto(input, 'show');
        await flush();
        expect(form.errors).toEqual({ formlyLoading: true });
        typeInto(input, 'hide');
        await flush();
        expect(form.valid).toBe(true);
      });

      it.each(['Observable', 'signal', 'function that reads a signal'])(
        'follows an expression that is a %s',
        async (kind) => {
          const subject = new BehaviorSubject(true);
          const hide = signal(true);
          const field: FormlyFieldConfig = {
            key: 'a',
            type: 'late',
            expressions: { hide: kind === 'Observable' ? subject : hide },
          };
          const fixture = await failed([field]);
          const { form } = fixture.componentInstance;
          for (const hidden of [true, false, true]) {
            subject.next(hidden);
            hide.set(hidden);
            await flush();
            expect(form.valid).toBe(hidden);
          }

          fixture.destroy();
          expect(subject.observed).toBe(false);
        },
      );

      it('follows `hide` when the application changes it', async () => {
        const field: FormlyFieldConfig = { key: 'a', type: 'late', hide: true };
        const fixture = await failed([field]);
        field.hide = false;
        fixture.componentInstance.options.detectChanges(field.parent);
        await flush();
        expect(fixture.componentInstance.form.errors).toEqual({ formlyLoading: true });
      });
    });

    it('builds the other fields when one of them throws', async () => {
      const late = lazy('late', OtherType);
      const error = new Error('Failed to build');
      setup({ types: [late.option] });
      const fixture = await render([list(() => ({ type: 'late' }), 'a'), list(() => ({ type: 'late' }), 'b')]);
      const [a, b] = fixture.componentInstance.fields();
      const { extensions } = TestBed.inject(FormlyConfig);
      extensions.failing = {
        postPopulate: (field) => {
          if (field.parent === a && !(field as FormlyFieldConfigCache)._pending) {
            throw error;
          }
        },
      };
      arrayOf(fixture, 0).add();
      arrayOf(fixture, 1).add();
      await flush();
      await late.resolve();

      expect(handleError.mock.calls).toEqual([[error]]);
      handleError.mockClear();
      expect(b.fieldGroup[0].formControl.valid).toBe(true);
      expect(count(fixture, '.other')).toBe(1);
      expect(fixture.componentInstance.form.errors).toEqual({ formlyLoading: true });
    });

    it('does not start a field that is destroyed before it is displayed', async () => {
      const late = lazy('late', InputType);
      const onInit = vi.fn();
      const onDestroy = vi.fn();
      setup({ types: [late.option] });
      const fixture = await render([list(() => ({ type: 'late', defaultValue: 'x', hooks: { onInit, onDestroy } }))]);
      const [array] = fixture.componentInstance.fields();
      arrayOf(fixture).add();
      await flush();
      const row: FormlyFieldConfigCache = array.fieldGroup[0];
      fixture.componentInstance.options.fieldChanges.subscribe(() => fixture.componentInstance.visible.set(false));
      await late.resolve();

      expect(row._pending).toBe(false);
      expect(count(fixture, 'formly-field')).toBe(0);
      expect(onInit).not.toHaveBeenCalled();
      expect(onDestroy).not.toHaveBeenCalled();
      expect(row._componentRefs).toEqual([]);
      expect((row.formControl.valueChanges as unknown as { observers: unknown[] }).observers).toEqual([]);
    });

    it('calls onDestroy for a displayed field that waits for its new type', async () => {
      const late = lazy('late', InputType);
      const onDestroy = vi.fn();
      setup({ types: [late.option] });
      const fixture = await render([{ key: 'a', type: 'input', hooks: { onDestroy } }]);
      fixture.componentInstance.fields()[0].type = 'late';
      fixture.componentInstance.options.build();
      fixture.componentInstance.visible.set(false);
      await flush();

      expect(onDestroy).toHaveBeenCalledTimes(1);
    });

    it('displays a field again after its type is registered with another loader', async () => {
      const first = lazy('late', InputType);
      const second = lazy('late', InputType);
      setup({ types: [first.option] });
      const fixture = await render(
        [{ key: 'a', type: 'late', resetOnHide: false, expressions: { hide: 'formState.hide' } }],
        { a: 'x' },
      );
      await first.resolve();
      const { form, options, fields } = fixture.componentInstance;
      const hide = async (value: boolean) => {
        options.formState.hide = value;
        options.detectChanges(fields()[0].parent);
        await flush();
      };
      TestBed.inject(FormlyConfig).addConfig({ types: [second.option] });
      await hide(true);
      await hide(false);
      expect(count(fixture, 'input')).toBe(0);
      expect(form.errors).toEqual({ formlyLoading: true });

      await second.resolve();
      expect(count(fixture, 'input')).toBe(1);
      expect(form.value).toEqual({ a: 'x' });
      expect(form.valid).toBe(true);
    });

    it('does not invalidate the form for a field that a component builds on its own', async () => {
      const late = lazyType('other');
      setup({ types: [{ name: 'preview', component: PreviewType }, late.option] });
      const fixture = await render([{ type: 'preview' }]);
      const preview = instanceOf<PreviewType>(fixture.componentInstance.fields()[0]);
      preview.show('other');
      await flush();
      expect(fixture.componentInstance.form.valid).toBe(true);
      await late.reject();
      expect(fixture.componentInstance.form.valid).toBe(true);

      preview.show('other');
      fixture.componentInstance.options.build();
      expect(fixture.componentInstance.form.valid).toBe(true);
    });
  });

  it.each([
    ['type', () => 'other', '.other'],
    ['wrappers', () => ['frame'], '.wrapper'],
  ])('loads the %s that an expression sets', async (name, expression, selector) => {
    const other = lazyType('other');
    const frame = lazy('frame', TestWrapper);
    setup({ types: [other.option], wrappers: [frame.option] });
    const fixture = await render([{ key: 'a', type: 'input', expressions: { [name]: expression } }]);
    expect(isInitializing(fixture)).toBe(true);

    await other.resolve();
    await frame.resolve();
    expect(isInitializing(fixture)).toBe(false);
    expect(count(fixture, selector)).toBe(1);
    expect(fixture.componentInstance.form.valid).toBe(true);
  });

  it('gives parent types a control for a child that failed to load', async () => {
    const rich = lazyType('rich');
    setup({ types: [{ name: 'steps', component: StepsType }, rich.option] });
    const fixture = await render([
      {
        type: 'steps',
        fieldGroup: [
          { key: 'text', type: 'input', props: { label: 'Text' } },
          { key: 'lazy', type: 'rich' },
        ],
      },
    ]);
    await rich.reject();

    const steps = [...fixture.nativeElement.querySelectorAll('em')].map((e: HTMLElement) => e.textContent);
    expect(steps).toEqual(['Text:true', ':false']);
    expect(fixture.componentInstance.form.value).toEqual({ text: undefined });
  });

  it('stays invalid when an async validator of the application finishes during a load', async () => {
    const rich = lazyType('rich');
    setup({ types: [rich.option] });
    let finish: (errors: null) => void;
    const validator = vi.fn(() => new Promise<null>((resolve) => (finish = resolve)));
    const fixture = TestBed.createComponent(host);
    fixture.componentInstance.form = new FormGroup({}, { asyncValidators: validator });
    fixture.componentInstance.fields.set([{ key: 'lazy', type: 'rich' }]);
    fixture.autoDetectChanges();
    await flush();
    finish(null);
    await flush();
    expect(fixture.componentInstance.form.errors).toEqual({ formlyLoading: true });

    await rich.resolve();
    finish(null);
    await flush();
    expect(fixture.componentInstance.form.valid).toBe(true);
  });
});
