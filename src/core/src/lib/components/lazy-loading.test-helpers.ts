import {
  ChangeDetectionStrategy,
  Component,
  ErrorHandler,
  NgModule,
  provideZoneChangeDetection,
  provideZonelessChangeDetection,
  signal,
  Type,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import {
  ConfigOption,
  FieldArrayType,
  FieldArrayTypeConfig,
  FieldType,
  FieldTypeConfig,
  FieldWrapper,
  FormlyField,
  FormlyFieldConfig,
  FormlyForm,
  FormlyFormOptions,
  FormlyModule,
  provideFormlyCore,
} from '@ngx-formly/core';
import { provideFormlySignals } from '@ngx-formly/core/signals';
import { FormlyFieldConfigCache, TypeOption, WrapperOption } from '../models';

@Component({ selector: 'formly-test-wrapper', template: '<b class="wrapper"><ng-container #fieldComponent /></b>' })
export class TestWrapper extends FieldWrapper {}

@Component({
  selector: 'formly-test-input',
  imports: [ReactiveFormsModule],
  template: '<input [formControl]="formControl" />',
})
export class InputType extends FieldType<FieldTypeConfig> {}

@Component({ selector: 'formly-test-rich', template: '<i class="rich">{{ props.label }}|{{ props["hint"] }}</i>' })
export class RichType extends FieldType<FieldTypeConfig> {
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
export class OtherType extends FieldType {}

@Component({
  selector: 'formly-test-repeat',
  imports: [FormlyField],
  template: '@for (f of field.fieldGroup; track f) { <formly-field [field]="f" /> }',
})
export class RepeatType extends FieldArrayType<FieldArrayTypeConfig> {}

@Component({
  selector: 'formly-test-section',
  imports: [FormlyField],
  template: '<u>@for (f of field.fieldGroup; track f) { <formly-field [field]="f" /> }</u>',
})
export class SectionType extends FieldType {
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
export class StepsType extends FieldType {}

@Component({
  selector: 'formly-test-preview',
  imports: [FormlyField],
  template: '@if (preview(); as f) { <formly-field [field]="f" /> }',
})
export class PreviewType extends FieldType {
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
export class GroupType extends FieldType {}

@Component({
  selector: 'formly-test-local',
  imports: [FormlyField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '@if (local(); as f) { <formly-field [field]="f" /> }',
})
export class LocalType extends FieldType {
  local = signal<FormlyFieldConfig>(null);
}

@Component({ selector: 'formly-test-legacy', template: '', standalone: false })
export class LegacyType extends FieldType {}

export const formTemplate = `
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

export class FormHost {
  visible = signal(true);
  form: FormGroup = new FormGroup({});
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- The tests use models of different shapes.
  model = signal<any>({});
  fields = signal<FormlyFieldConfigCache[]>([]);
  options: FormlyFormOptions = {};
  modelChange = vi.fn();
  fieldChange = vi.fn();
}

@Component({ imports: [FormlyForm], changeDetection: ChangeDetectionStrategy.OnPush, template: formTemplate })
export class StandaloneHost extends FormHost {}

@Component({ standalone: false, changeDetection: ChangeDetectionStrategy.OnPush, template: formTemplate })
export class ModuleHost extends FormHost {}

@NgModule({ declarations: [ModuleHost], imports: [FormlyModule] })
export class HostModule {}

export const components: Record<string, Type<FieldType>> = {
  rich: RichType,
  other: OtherType,
  repeat: RepeatType,
  section: SectionType,
};
export const flush = async () => {
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve));
  }
};

/** A type or wrapper that is loaded when the test calls `resolve()` or `reject()`. */
export function lazy<T>(name: string, component: Type<T>) {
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
export const lazyType = (name: string) => lazy(name, components[name]);

export interface SetupOptions {
  types?: TypeOption[];
  wrappers?: WrapperOption[];
  extras?: ConfigOption['extras'];
  mode?: 'zoneless' | 'zone' | 'module' | 'signals';
}

export let handleError: ReturnType<typeof vi.fn>;
export let consoleError: ReturnType<typeof vi.spyOn>;
export let host: Type<FormHost>;

export function setup({ types = [], wrappers, extras, mode = 'zoneless' }: SetupOptions = {}) {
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

export async function render(fields: FormlyFieldConfig[], model = {}) {
  const fixture = TestBed.createComponent(host);
  fixture.componentInstance.fields.set(fields);
  fixture.componentInstance.model.set(model);
  fixture.autoDetectChanges();
  await flush();

  return fixture;
}

export const count = (fixture: ComponentFixture<FormHost>, selector: string) =>
  fixture.nativeElement.querySelectorAll(selector).length;
export const isInitializing = (fixture: ComponentFixture<FormHost>) =>
  fixture.nativeElement.querySelector('p').textContent === 'true';
export const typeInto = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event('input'));
};
export const instanceOf = <T>(field: FormlyFieldConfigCache) =>
  (field._componentRefs.at(-1) as unknown as { instance: T }).instance;

export function snapshot(fixture: ComponentFixture<FormHost>) {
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
/** Has to be called by every spec file that uses these helpers. */
export function resetAfterEach() {
  beforeEach(() => {
    handleError = vi.fn();
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    expect(handleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
}
