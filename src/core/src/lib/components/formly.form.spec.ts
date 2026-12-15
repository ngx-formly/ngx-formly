import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  Injector,
  NgZone,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  FormArray,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  UntypedFormGroup,
  Validators,
} from '@angular/forms';
import { SignalFormControl } from '@angular/forms/signals/compat';
import { describe, expect, it, vi } from 'vitest';
import {
  FieldType,
  FieldTypeConfig,
  FormlyConfig,
  ConfigOption,
  FormlyFieldConfig,
  FormlyFormOptions,
  FormlyModule,
  FormlyValueChangeEvent,
  provideFormlyConfig,
  provideFormlyCore,
} from '@ngx-formly/core';
import { provideFormlySignals } from '@ngx-formly/core/signals';
import { createComponent, FormlyInputModule, ɵCustomEvent } from '@ngx-formly/core/testing';
import { FormlyOnPushComponent } from './formly.field.spec';
import { config as rxjsConfig, of, Subject } from 'rxjs';

type IFormlyFormInputs = Partial<{
  form: FormGroup | FormArray;
  fields: FormlyFieldConfig[];
  options: FormlyFormOptions;
  model: FormlyFieldConfig['model'];
  modelChange: (m: unknown) => void;
  fieldChange: (event: FormlyValueChangeEvent) => void;
}>;

export const renderComponent = (
  inputs: IFormlyFormInputs,
  config: ConfigOption & Parameters<typeof createComponent<IFormlyFormInputs>>[0] = {},
) => {
  inputs = {
    form: new FormGroup({}),
    model: {},
    options: {},
    fields: [],
    modelChange: () => {},
    fieldChange: () => {},
    ...inputs,
  };

  return createComponent<IFormlyFormInputs>({
    template: `
      <form [formGroup]="form">
        <formly-form
          [model]="model"
          [fields]="fields"
          [options]="options"
          [form]="form"
          (fieldChange)="fieldChange($event)"
          (modelChange)="modelChange($event)">
        </formly-form>
      </form>
    `,
    inputs,
    config,
    imports: [FormlyInputModule],
    declarations: [FormlyOnPushComponent],
    // Registered for `false` too, so those runs cover the per-form opt-out.
    providers: inputs.options && 'signalForms' in inputs.options ? [provideFormlySignals()] : [],
    ...config,
  });
};

const FORMLY_FORM_SELECTOR = 'formly-form';
const FORMLY_FIELDS_SELECTOR = 'formly-form > formly-field * > formly-field';

describe('FormlyForm Component', () => {
  describe('fields input', () => {
    it('should render fields', () => {
      const { query, queryAll } = renderComponent({
        fields: [{ key: 'foo' }, { key: 'bar' }],
      });

      expect(query(FORMLY_FORM_SELECTOR)).not.toBeNull();
      expect(queryAll(FORMLY_FIELDS_SELECTOR)).toHaveLength(2);
    });

    it('should detect fields changes', () => {
      const { queryAll, setInputs, detectChanges } = renderComponent({ fields: null });
      expect(queryAll(FORMLY_FIELDS_SELECTOR)).toHaveLength(0);

      setInputs({ fields: [{ key: 'foo' }] });
      detectChanges();

      expect(queryAll(FORMLY_FIELDS_SELECTOR)).toHaveLength(1);
    });

    it('should not throw an error when fields is null', () => {
      const { query, queryAll } = renderComponent({ fields: null });

      expect(query(FORMLY_FORM_SELECTOR)).not.toBeNull();
      expect(queryAll(FORMLY_FIELDS_SELECTOR)).toHaveLength(0);
    });

    it('should update validation on fields input change', () => {
      const { form, setInputs } = renderComponent({ fields: [{ key: 'name' }] });

      expect(form.valid).toEqual(true);

      setInputs({
        fields: [{ key: 'name', props: { required: true } }],
      });

      expect(form.valid).toEqual(false);
    });

    it('should preserve validation on controls outside Formly when mounting and replacing fields', () => {
      const outside = new FormControl('', Validators.required);
      const form = new FormGroup({ outside });
      const { setInputs } = renderComponent(
        { form, fields: [{ key: 'name' }] },
        {
          template: `
            <form [formGroup]="form">
              <input formControlName="outside" />
              <formly-form [form]="form" [fields]="fields" />
            </form>
          `,
        },
      );

      expect(outside.errors).toEqual({ required: true });
      expect(form.invalid).toBe(true);
      setInputs({ fields: [{ key: 'email' }] });
      outside.setValue('filled');
      expect(form.valid).toBe(true);
      outside.setValue('');
      expect(form.invalid).toBe(true);
    });

    it('should clear stale errors on a replaced field and update its ancestors silently', () => {
      const { form, setInputs } = renderComponent({
        fields: [{ key: 'contact.name', props: { required: true } }],
      });
      const name = form.get('contact.name');
      expect(name.errors).toEqual({ required: true });
      expect(form.invalid).toBe(true);
      form.setErrors({ server: true });
      const onEvent = vi.fn();
      form.events.subscribe(onEvent);
      name.events.subscribe(onEvent);

      setInputs({ fields: [] });

      expect(form.get('contact.name')).toBe(name);
      expect(name.errors).toBeNull();
      expect(form.get('contact').valid).toBe(true);
      expect(form.errors).toEqual({ server: true });
      expect(onEvent).not.toHaveBeenCalled();
    });

    it.each([false, true])('should clear errors from a replaced field with signalForms=%s', (signalForms) => {
      const { form, setInputs } = renderComponent({
        fields: [{ key: 'contact.name', props: { required: true } }],
        options: { signalForms },
      });
      const name = form.get('contact.name');
      expect(name.errors).toEqual({ required: true });
      expect(form.invalid).toBe(true);

      setInputs({ fields: [{ key: 'email' }] });

      expect(form.get('contact.name')).toBe(name);
      expect(name.errors).toBeNull();
      expect(form.get('contact').valid).toBe(true);
      expect(form.valid).toBe(true);
    });

    it('should update validation of root form on fields input change', () => {
      const form = new FormGroup({}, (group) => (group.get('name')?.invalid ? { invalidName: true } : null));
      const { setInputs } = renderComponent({ form });
      expect(form.valid).toEqual(true);

      setInputs({
        fields: [
          {
            fieldGroup: [{ key: 'name', props: { required: true } }],
            validators: { e: { expression: () => false } },
          },
        ],
      });

      expect(form.errors).toEqual({ invalidName: true, e: true });

      form.addValidators(() => ({ outside: true }));
      setInputs({ fields: [] });
      expect(form.errors).toEqual({ outside: true });
    });

    it.each([false, true])(
      'should keep application and field validators on rebuild with signalForms=%s',
      (signalForms) => {
        const fields = [{ key: 'name', props: { required: true } }];
        const { form, setInputs } = renderComponent({ fields, options: { signalForms } });
        const name = form.get('name');
        name.addValidators(() => ({ outside: true }));

        setInputs({ fields: [...fields] });
        expect(name.errors).toEqual({ required: true, outside: true });

        setInputs({ fields: [{ key: 'name' }] });
        expect(name.errors).toEqual({ outside: true });
      },
    );

    it('should keep application async validators when adding and removing field validators', () => {
      const name = new FormControl('', null, () => of({ outside: true }));
      const { setInputs } = renderComponent({
        form: new FormGroup({ name }),
        fields: [{ key: 'name', asyncValidators: { taken: { expression: () => of(false) } } }],
      });

      expect(name.errors).toEqual({ outside: true, taken: true });
      setInputs({ fields: [] });
      expect(name.errors).toEqual({ outside: true });
    });

    it('should restore field rules on rebuild after the application clears validators', () => {
      const { form, fields, options } = renderComponent({
        fields: [
          { key: 'name', props: { required: true }, asyncValidators: { taken: { expression: () => of(false) } } },
        ],
      });
      const name = form.get('name');
      name.clearValidators();
      name.clearAsyncValidators();
      name.updateValueAndValidity();

      options.build(fields[0]);

      expect(name.errors).toEqual({ required: true });
      name.setValue('Alice');
      expect(name.errors).toEqual({ taken: true });
    });

    it('should retire rules wrapped in application validators when removing a field', () => {
      const { form, setInputs } = renderComponent({
        fields: [
          { key: 'name', props: { required: true }, asyncValidators: { taken: { expression: () => of(false) } } },
        ],
      });
      const name = form.get('name');
      name.setValidators([name.validator, Validators.maxLength(5)]);
      name.setAsyncValidators([name.asyncValidator, () => of({ outside: true })]);

      setInputs({ fields: [] });

      name.setValue('');
      expect(name.errors).toEqual({ outside: true });
      name.setValue('Too long');
      expect(name.hasError('maxlength')).toBe(true);
    });

    it.each([true, false])('should let a pending application validator finish (keep field: %s)', (keep) => {
      const { form, fields, setInputs } = renderComponent({ fields: [{ key: 'name' }] });
      const name = form.get('name');
      const result = new Subject<{ taken: boolean }>();
      const validate = vi.fn(() => result);
      name.addAsyncValidators(validate);
      const statuses: string[] = [];
      form.statusChanges.subscribe((status) => statuses.push(status));

      name.setValue('Alice');
      setInputs({ fields: keep ? [...fields] : [] });
      result.next({ taken: true });
      result.complete();

      expect(statuses).toEqual(['PENDING', 'INVALID']);
      expect(validate).toHaveBeenCalledTimes(1);
    });

    it('should keep required validation active while replacing fields with the same rules', () => {
      const { fields, form, setInputs } = renderComponent({ fields: [{ key: 'name', props: { required: true } }] });
      const validate = vi.fn(() => of(null));
      form.get('name').addAsyncValidators(validate);
      const onStatus = vi.fn();
      form.statusChanges.subscribe(onStatus);

      setInputs({ fields: [...fields] });

      expect(validate).not.toHaveBeenCalled();
      expect(onStatus).not.toHaveBeenCalled();
      expect(form.invalid).toBe(true);
    });

    it('should rerun application group validators when a nested field loses its required rule', () => {
      const validate = vi.fn((group) => (group.get('contact')?.invalid ? { invalidContact: true } : null));
      const form = new FormGroup({}, validate);
      const fields = ['contact.name', 'contact.email'].map((key) => ({ key, props: { required: true } }));
      const { setInputs } = renderComponent({ form, fields });
      expect(form.errors).toEqual({ invalidContact: true });
      const parent = new FormGroup({ section: form });
      expect(parent.invalid).toBe(true);
      validate.mockClear();

      setInputs({ fields: [] });

      expect(validate).toHaveBeenCalledTimes(1);
      expect(form.errors).toBeNull();
      expect(parent.valid).toBe(true);
    });

    it('should discard a pending field validator when only application validation remains', () => {
      const result = new Subject<boolean>();
      const { form, setInputs } = renderComponent({
        fields: [{ key: 'name', asyncValidators: { taken: { expression: () => result } } }],
      });
      const name = form.get('name');
      name.addAsyncValidators(() => of({ outside: true }));
      name.setValue('Alice');
      expect(name.pending).toBe(true);

      setInputs({ fields: [{ key: 'name' }] });
      result.next(false);
      result.complete();

      expect(name.errors).toEqual({ outside: true });
    });

    it('should restore required validation when a field sharing a key is shown again', () => {
      const model = { name: '', a: false, b: false };
      const { form, fields, options, detectChanges } = renderComponent({
        model,
        fields: [
          { key: 'name', type: 'input', expressions: { hide: 'model.a' } },
          { key: 'name', type: 'input', props: { required: true }, expressions: { hide: 'model.b' } },
        ],
      });
      const control = form.get('name');
      expect(control.hasError('required')).toBe(true);

      const checkVisibility = () => {
        options.detectChanges(fields[0].parent);
        detectChanges();
      };

      model.b = true;
      checkVisibility();
      expect(form.valid).toBe(true);

      model.a = true;
      checkVisibility();
      expect(form.get('name')).toBeNull();

      model.b = false;
      checkVisibility();
      expect(form.get('name')).toBe(control);
      expect(control.hasError('required')).toBe(true);
      expect(form.invalid).toBe(true);
    });

    it('should call the validation only once during build', () => {
      const fooValidator = { expression: () => false };
      const spy = vi.spyOn(fooValidator, 'expression');
      const { setInputs, fields } = renderComponent({
        form: new FormGroup({}),
        fields: [
          { key: 'f1', validators: { fooValidator } },
          { key: 'f2' },
          { key: 'f3', fieldGroup: [{ key: 'f4' }] },
        ],
      });

      // re-build model change
      spy.mockReset();
      setInputs({ model: { f1: 'foo' } });
      expect(fooValidator.expression).toHaveBeenCalledTimes(1);

      // attach new field
      spy.mockReset();
      setInputs({
        fields: [
          // usage of [formControl] input which trigger FormGroupDirective::_updateTreeValidity call.
          { key: 'f4', type: 'input' },
          ...fields,
        ],
      });
      expect(fooValidator.expression).toHaveBeenCalledTimes(1);
    });
  });

  describe('model input', () => {
    it.each(['false', of(false)])('should restore defaults on model replacement with hide expression %p', (hide) => {
      const { form, fields, options, setInputs, query } = renderComponent({
        fields: [{ key: 'foo', type: 'input', defaultValue: 'default', expressions: { hide } }],
      });
      const events = [];
      const subscription = options.fieldChanges.subscribe((event) => events.push(event));
      const model = {};

      setInputs({ model });

      expect(model).toEqual({ foo: 'default' });
      expect(form.value).toEqual({ foo: 'default' });
      expect(query<HTMLInputElement>('input').nativeElement.value).toBe('default');
      expect(fields[0].hide).toBe(false);
      expect(events.filter(({ type }) => type === 'hidden')).toEqual([]);

      form.get('foo').setValue(undefined);
      options.checkExpressions(fields[0].parent);
      expect(model).toEqual({});
      expect(form.get('foo').value).toBeUndefined();
      subscription.unsubscribe();
    });

    it('should only emit expressionChanges on model replacement when the expression value changes', () => {
      const { fields, options, setInputs } = renderComponent({
        model: { email: 'a@b.c' },
        fields: [{ key: 'name', type: 'input', expressions: { hide: '!model.email' } }],
      });
      const events = [];
      const subscription = options.fieldChanges.subscribe((event) => events.push(event));
      const expressionEvents = () => events.filter(({ type }) => type === 'expressionChanges');

      setInputs({ model: { email: 'other@b.c' } });
      expect(fields[0].hide).toBe(false);
      expect(expressionEvents()).toEqual([]);

      setInputs({ model: {} });
      expect(fields[0].hide).toBe(true);
      expect(expressionEvents()).toEqual([expect.objectContaining({ property: 'hide', value: true })]);
      subscription.unsubscribe();
    });

    it('should not restore observable expression defaults when the new model hides their parent', () => {
      const { setInputs, queryAll } = renderComponent({
        fields: [
          {
            expressions: { hide: '!!model.hidden' },
            fieldGroup: [{ key: 'foo', type: 'input', defaultValue: 'default', expressions: { hide: of(false) } }],
          },
        ],
      });
      const model = { hidden: true };

      setInputs({ model });

      expect(model).toEqual({ hidden: true });
      expect(queryAll('input')).toHaveLength(0);
    });

    it('should update the form value on model change', () => {
      const { form, setInputs } = renderComponent({
        fields: [
          {
            key: 'title',
            type: 'input',
            expressions: {
              className: 'model.title',
            },
          },
        ],
      });
      expect(form.value).toEqual({ title: undefined });

      setInputs({ model: { title: '***' } });
      expect(form.value).toEqual({ title: '***' });
    });

    it('fallback to undefined for an non-existing member', () => {
      const { form, setInputs } = renderComponent({
        model: { aa: { test: 'aaa' } },
        fields: [
          {
            key: 'aa',
            fieldGroup: [{ key: 'test', type: 'input' }],
          },
        ],
      });

      expect(form.value).toEqual({ aa: { test: 'aaa' } });

      setInputs({ model: {} });
      expect(form.value).toEqual({ aa: { test: undefined } });
    });

    it('should take account of using the emitted modelChange value as model input', () => {
      const { form, model, detectChanges } = renderComponent(
        {
          model: {},
          fields: [{ key: 'test', type: 'input' }],
        },
        {
          template:
            '<formly-form [form]="form" [fields]="fields" [model]="model" (modelChange)="model = $event"></formly-form>',
        },
      );

      form.get('test').setValue('1');
      detectChanges();

      form.get('test').setValue('12');
      detectChanges();

      expect(model.test).toEqual('12');
      expect(form.get('test').value).toEqual('12');
    });

    it('should not emit `modelChange` on model input change', () => {
      const { fixture, setInputs } = renderComponent({
        fields: [{ key: 'title', type: 'input' }],
      });

      const app = fixture.componentInstance;
      vi.spyOn(app, 'modelChange');

      setInputs({ model: { title: '****' } });

      expect(app.modelChange).not.toHaveBeenCalled();
    });

    it('should not emit `modelChange` on a field without key changes', () => {
      const { fixture, fields } = renderComponent({ fields: [{}] });
      const app = fixture.componentInstance;
      vi.spyOn(app, 'modelChange');

      fields[0].formControl.setValue('foo');
      fixture.detectChanges();

      expect(app.modelChange).not.toHaveBeenCalled();
    });
  });

  describe('form input', () => {
    it('should rebuild field when form is changed', () => {
      const { form, setInputs } = renderComponent({
        model: { test: 'test' },
        form: new FormGroup({}),
        fields: [
          {
            key: 'test',
            type: 'input',
          },
        ],
      });

      expect(form.get('test').value).toEqual('test');

      setInputs({ form: new FormGroup({}) });
      expect(form.get('test').value).toEqual('test');
    });

    it('should allow passing FormArray', () => {
      const { form } = renderComponent({
        model: ['test'],
        form: new FormArray([]),
        options: {},
        fields: [
          {
            key: '0',
            type: 'input',
          },
        ],
      });

      expect((form as FormArray).at(0).value).toEqual('test');
    });
  });

  describe('signalForms option (experimental)', () => {
    const signalForms = { providers: [provideFormlySignals()] };

    it('should write user edits to the signal model and emit modelChange', () => {
      const model = signal({ name: 'foo' });
      const modelChange = vi.fn();
      const { form, query, detectChanges } = renderComponent(
        { model, modelChange, fields: [{ key: 'name', type: 'input' }] },
        signalForms,
      );
      expect(form.get('name')).toBeInstanceOf(SignalFormControl);

      const input = query<HTMLInputElement>('input').nativeElement;
      input.value = 'bar';
      input.dispatchEvent(new Event('input'));
      TestBed.tick();
      detectChanges();

      expect(model()).toEqual({ name: 'bar' });
      expect(modelChange).toHaveBeenCalledWith({ name: 'bar' });
    });

    it.each([
      [false, true],
      [true, false],
    ])('should update fieldTree().required() from %s to %s when the fields input is replaced', (from, to) => {
      const { form, setInputs } = renderComponent(
        { model: { name: '' }, fields: [{ key: 'name', type: 'input', props: { required: from } }] },
        signalForms,
      );
      const name = form.get('name') as SignalFormControl<string>;
      expect(name.fieldTree().required()).toBe(from);

      setInputs({ fields: [{ key: 'name', type: 'input', props: { required: to } }] });

      expect(form.get('name')).toBe(name);
      expect(name.hasError('required')).toBe(to);
      expect(name.fieldTree().required()).toBe(to);
    });

    it('should clear required metadata when a valid field is removed', () => {
      const { form, setInputs } = renderComponent(
        { model: { name: 'Alice' }, fields: [{ key: 'name', props: { required: true } }] },
        signalForms,
      );
      const name = form.get('name') as SignalFormControl<string>;
      expect(name.fieldTree().required()).toBe(true);

      setInputs({ fields: [] });

      expect(name.fieldTree().required()).toBe(false);
    });

    it.each([
      [true, false],
      [false, true],
    ])('should merge required() of fields sharing a key (%s, %s)', (first, second) => {
      const fields: FormlyFieldConfig[] = [
        { key: 'name', type: 'input', props: { required: first } },
        { key: 'name', type: 'input', props: { required: second } },
      ];
      const { form, detectChanges } = renderComponent({ model: { name: '' }, fields }, signalForms);
      const name = form.get('name') as SignalFormControl<string>;
      expect(name.hasError('required')).toBe(true);
      expect(name.fieldTree().required()).toBe(true);

      const requiredField = first ? fields[0] : fields[1];
      requiredField.props.required = false;
      detectChanges();
      expect(name.hasError('required')).toBe(false);
      expect(name.fieldTree().required()).toBe(false);

      requiredField.props.required = true;
      requiredField.hide = true;
      detectChanges();
      expect(name.hasError('required')).toBe(false);
      expect(name.fieldTree().required()).toBe(false);

      requiredField.hide = false;
      detectChanges();
      expect(name.hasError('required')).toBe(true);
      expect(name.fieldTree().required()).toBe(true);
    });

    it('should rebuild with a new SignalFormControl value when the host replaces the model', () => {
      const model = signal({ name: 'foo' });
      const { form, detectChanges } = renderComponent({ model, fields: [{ key: 'name', type: 'input' }] }, signalForms);

      model.set({ name: 'baz' });
      detectChanges();

      expect(form.get('name')).toBeInstanceOf(SignalFormControl);
      expect(form.get('name').value).toEqual('baz');
    });

    it('should reset the value and interaction state with resetModel', () => {
      const options: FormlyFormOptions = {};
      const { form, detectChanges } = renderComponent(
        { model: { name: 'foo' }, options, fields: [{ key: 'name', type: 'input' }] },
        signalForms,
      );
      const name = form.get('name');
      name.setValue('bar');
      name.markAsTouched();
      name.markAsDirty();

      options.resetModel();
      TestBed.tick();
      detectChanges();

      expect(name.value).toEqual('foo');
      expect(name.touched).toBe(false);
      expect(name.dirty).toBe(false);
    });

    describe.each([false, true])('resetModel with signalForms=%s', (enabled) => {
      it('should clear a missing key when given an empty model', () => {
        const { options, form, model, query } = renderComponent({
          options: { signalForms: enabled },
          model: { name: 'Alice' },
          fields: [{ key: 'name', type: 'input' }],
        });
        options.resetModel({});
        TestBed.tick();

        expect(model).toEqual({});
        expect(form.get('name').value).toBeUndefined();
        expect(query<HTMLInputElement>('input').nativeElement.value).toBe('');
      });

      it('should reset a reused control to the replacement model value', () => {
        const { form, setInputs } = renderComponent({
          options: { signalForms: enabled },
          model: { name: 'Alice' },
          fields: [{ key: 'name', type: 'input' }],
        });
        const name = form.get('name');
        setInputs({ model: { name: 'Bob' } });
        expect(form.get('name')).toBe(name);
        expect(name.value).toBe('Bob');
        name.setValue('Carol');
        form.reset();

        expect(name.value).toBe('Bob');
      });

      it.each(['blur', 'submit'] as const)('should discard the pending %s input', (updateOn) => {
        const options: FormlyFormOptions = { signalForms: enabled };
        const { fixture, form } = createComponent({
          template: `<form [formGroup]="form">
            <formly-form [form]="form" [fields]="fields" [model]="model" [options]="options" />
          </form>`,
          imports: [FormlyInputModule],
          providers: [provideFormlySignals()],
          inputs: {
            form: new FormGroup({}),
            model: { name: 'Alice' },
            options,
            fields: [{ key: 'name', type: 'input', modelOptions: { updateOn } }],
          },
        });
        TestBed.tick();

        const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
        input.value = 'Bob';
        input.dispatchEvent(new Event('input'));
        options.resetModel({ name: 'Carol' });
        TestBed.tick();
        expect(form.get('name').value).toBe('Carol');

        input.dispatchEvent(new Event('blur'));
        fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
        TestBed.tick();
        expect(form.get('name').value).toBe('Carol');
      });
    });

    it('should show the required error after submit', () => {
      const { form, query, detectChanges } = renderComponent(
        { model: { name: '' }, fields: [{ key: 'name', type: 'input', props: { required: true } }] },
        signalForms,
      );
      expect(query('formly-validation-message')).toBeNull();

      form.markAllAsTouched();
      TestBed.tick();
      detectChanges();

      expect(form.invalid).toBe(true);
      expect(query('formly-validation-message')).not.toBeNull();
    });

    it.each(['input', 'field tree'])('should refresh errors while invalid via %s', (source) => {
      const { form, query, detectChanges } = renderComponent(
        {
          model: { name: '' },
          fields: [
            {
              key: 'name',
              type: 'input',
              props: { required: true, minLength: 3 },
              validation: { messages: { required: 'Required', minLength: 'Too short' } },
            },
          ],
        },
        signalForms,
      );
      form.markAllAsTouched();
      TestBed.tick();
      detectChanges();
      expect(query('formly-validation-message').nativeElement.textContent).toContain('Required');

      const input = query<HTMLInputElement>('input').nativeElement;
      if (source === 'input') {
        input.value = 'a';
        input.dispatchEvent(new Event('input'));
      } else {
        (form.get('name') as SignalFormControl<string>).fieldTree().value.set('a');
        detectChanges();
      }
      TestBed.tick();
      detectChanges();

      expect(form.get('name').errors).toEqual({ minLength: expect.anything() });
      expect(query('formly-validation-message').nativeElement.textContent).toContain('Too short');
    });

    it('should stop the SignalFormControl effects when the form is destroyed', () => {
      const { form, fixture } = renderComponent(
        { model: { name: 'foo' }, fields: [{ key: 'name', type: 'input' }] },
        signalForms,
      );
      const name = form.get('name') as SignalFormControl<unknown>;
      const values: unknown[] = [];
      name.valueChanges.subscribe((v) => values.push(v));

      fixture.destroy();
      name.sourceValue.set('bar');
      TestBed.tick();

      expect(values).toEqual([]);
    });

    it('should reconnect existing and new signal controls when remounting the same form and options', () => {
      const fields = [{ key: 'name', type: 'input' }];
      const { form, setInputs, queryAll, model } = renderComponent(
        { options: { signalForms: true }, fields, model: { name: 'Alice' } },
        {
          template: `@if (form) {
            <formly-form [form]="form" [fields]="fields" [options]="options" [model]="model" />
          }`,
        },
      );
      const name = form.get('name') as SignalFormControl<string>;
      setInputs({ form: null });
      setInputs({ form });
      setInputs({ fields: [...fields, { key: 'city', type: 'input' }] });
      expect(form.get('name')).toBe(name);
      const city = form.get('city') as SignalFormControl<string>;
      const changed = vi.fn();
      name.valueChanges.subscribe(changed);
      const parentChanged = vi.fn();
      form.valueChanges.subscribe(parentChanged);
      name.fieldTree().value.set('Bob');
      city.fieldTree().value.set('Bern');
      TestBed.tick();
      expect(parentChanged).toHaveBeenCalledTimes(2);
      expect(model).toEqual({ name: 'Bob', city: 'Bern' });
      expect(changed.mock.calls).toEqual([['Bob']]);
      name.fieldTree().markAsTouched();
      name.fieldTree().markAsDirty();
      TestBed.tick();
      expect(form.touched).toBe(true);
      expect(form.dirty).toBe(true);
      const inputs = queryAll<HTMLInputElement>('input').map((el) => el.nativeElement);
      expect(inputs.map((input) => input.value)).toEqual(['Bob', 'Bern']);

      name.disable();
      city.disable();
      TestBed.tick();
      expect(inputs.map((input) => input.disabled)).toEqual([true, true]);

      setInputs({ form: null });
      changed.mockClear();
      name.sourceValue.set('Carol');
      TestBed.tick();
      expect(changed).not.toHaveBeenCalled();
    });

    it('should forward signal changes after remounting the same fields with a new form and options', () => {
      const { setInputs, query, model } = renderComponent(
        {
          options: { signalForms: true },
          fields: [{ key: 'person', fieldGroup: [{ key: 'name', type: 'input' }] }],
          model: { person: { name: 'Alice' } },
        },
        {
          template: `@if (form) {
            <formly-form [form]="form" [fields]="fields" [options]="options" [model]="model" />
          }`,
        },
      );

      setInputs({ form: null });
      const form = new UntypedFormGroup({});
      setInputs({ form, options: { signalForms: true } });
      const control = form.get('person.name') as SignalFormControl<string>;
      control.fieldTree().value.set('Bob');
      TestBed.tick();
      expect(model.person.name).toBe('Bob');

      control.disable();
      TestBed.tick();
      expect(query<HTMLInputElement>('input').nativeElement.disabled).toBe(true);
    });

    it.each([false, true])('should expose the submitted edit inside ngSubmit with a signal model=%s', (useSignal) => {
      const initial = { name: 'Alice' };
      const model = useSignal ? signal(initial) : initial;
      const readName = () => (typeof model === 'function' ? model() : model).name;
      const submit = vi.fn(readName);
      const { query, form } = createComponent({
        template: `<form [formGroup]="form" (ngSubmit)="submit()">
          <formly-form [form]="form" [fields]="fields" [model]="model" [options]="options" />
        </form>`,
        imports: [FormlyInputModule],
        providers: [provideFormlySignals()],
        inputs: {
          form: new FormGroup({}),
          model,
          submit,
          options: { signalForms: true },
          fields: [{ key: 'name', type: 'input', modelOptions: { updateOn: 'submit' } }],
        },
      });
      TestBed.tick();
      const valueChange = vi.fn();
      form.get('name').valueChanges.subscribe(valueChange);
      const input = query<HTMLInputElement>('input').nativeElement;
      input.value = 'Bob';
      input.dispatchEvent(new Event('input'));
      expect(readName()).toBe('Alice');

      query('form').nativeElement.dispatchEvent(new Event('submit'));
      expect(submit).toHaveReturnedWith('Bob');
      TestBed.tick();
      expect(valueChange.mock.calls).toEqual([['Bob']]);
    });

    it.each([false, true])(
      'should not emit statusChanges when an expression revalidates with signalForms=%s',
      (enabled) => {
        const { form, fields, options, model, detectChanges } = renderComponent({
          options: { signalForms: enabled },
          model: { name: 'Alice', flag: '' },
          fields: [{ key: 'name', type: 'input', expressions: { 'props.required': 'model.flag === "x"' } }],
        });
        const statuses = vi.fn();
        form.get('name').statusChanges.subscribe(statuses);
        const setFlag = (flag: string) => {
          model.flag = flag;
          options.detectChanges(fields[0].parent);
          detectChanges();
          TestBed.tick();
        };

        setFlag('x');
        expect(fields[0].props.required).toBe(true);
        setFlag('y');
        expect(fields[0].props.required).toBe(false);
        expect(statuses).not.toHaveBeenCalled();
      },
    );

    it.each([false, true])('should update props.disabled during disable() with signalForms=%s', (enabled) => {
      const { form, fields } = renderComponent({
        options: { signalForms: enabled },
        model: { name: 'Alice' },
        fields: [{ key: 'name', type: 'input' }],
      });

      form.get('name').disable();
      expect(fields[0].props.disabled).toBe(true);
      form.get('name').enable();
      expect(fields[0].props.disabled).toBe(false);
    });

    it.each([false, true])('should update every input that shares a key with signalForms=%s', (enabled) => {
      const { model, form, queryAll, detectChanges } = renderComponent({
        options: { signalForms: enabled },
        model: { name: 'Alice' },
        fields: [
          { key: 'name', type: 'input' },
          { key: 'name', type: 'input' },
        ],
      });
      TestBed.tick();
      const inputs = queryAll<HTMLInputElement>('input').map((el) => el.nativeElement);
      const valueChange = vi.fn();
      form.get('name').valueChanges.subscribe(valueChange);

      inputs[0].value = 'Bob';
      inputs[0].dispatchEvent(new Event('input'));
      TestBed.tick();
      detectChanges();
      expect(inputs.map((input) => input.value)).toEqual(['Bob', 'Bob']);

      inputs[1].value = 'Carol';
      inputs[1].dispatchEvent(new Event('input'));
      TestBed.tick();
      detectChanges();
      expect(inputs.map((input) => input.value)).toEqual(['Carol', 'Carol']);
      expect(model).toEqual({ name: 'Carol' });
      expect(valueChange.mock.calls).toEqual([['Bob'], ['Carol']]);
    });

    describe.each([false, true])('immediate submit with signalForms=%s', (enabled) => {
      it.each(['change', 'blur'] as const)('should expose the %s edit inside ngSubmit', (updateOn) => {
        const model = { name: 'Alice' };
        const submit = vi.fn(() => model.name);
        const { query } = createComponent({
          template: `<form [formGroup]="form" (ngSubmit)="submit()">
            <formly-form [form]="form" [fields]="fields" [model]="model" [options]="options" />
          </form>`,
          imports: [FormlyInputModule],
          providers: [provideFormlySignals()],
          inputs: {
            form: new FormGroup({}),
            model,
            submit,
            options: { signalForms: enabled },
            fields: [{ key: 'name', type: 'input', modelOptions: { updateOn } }],
          },
        });
        TestBed.tick();
        const input = query<HTMLInputElement>('input').nativeElement;
        input.value = 'Bob';
        input.dispatchEvent(new Event('input'));
        if (updateOn === 'blur') {
          input.dispatchEvent(new Event('blur'));
        }

        query('form').nativeElement.dispatchEvent(new Event('submit'));

        expect(submit).toHaveReturnedWith('Bob');
      });
    });

    it.each(['blur', 'submit'] as const)('should inherit updateOn %s from a field group', (updateOn) => {
      const { form, query, queryAll } = renderComponent({
        options: { signalForms: true },
        model: { group: { name: 'Alice', immediate: 'old' } },
        fields: [
          {
            key: 'group',
            modelOptions: { updateOn },
            fieldGroup: [
              { key: 'name', type: 'input' },
              { key: 'immediate', type: 'input', modelOptions: { updateOn: 'change' } },
            ],
          },
        ],
      });
      const name = form.get('group.name');
      expect(name).toBeInstanceOf(SignalFormControl);
      expect(name.updateOn).toBe(updateOn);
      const [input, immediate] = queryAll<HTMLInputElement>('input').map((el) => el.nativeElement);
      input.value = 'Bob';
      input.dispatchEvent(new Event('input'));
      immediate.value = 'new';
      immediate.dispatchEvent(new Event('input'));
      expect(form.value.group).toEqual({ name: 'Alice', immediate: 'new' });

      input.dispatchEvent(new Event('blur'));
      if (updateOn === 'submit') {
        expect(name.value).toBe('Alice');
        query('form').nativeElement.dispatchEvent(new Event('submit'));
      }
      expect(form.value.group).toEqual({ name: 'Bob', immediate: 'new' });
    });
  });

  describe('model input as a WritableSignal', () => {
    it('should set a copy of the model on the signal after each change', () => {
      const model = signal({ title: 'foo' });
      const { form, detectChanges } = renderComponent({
        model,
        fields: [{ key: 'title', type: 'input' }],
      });

      const initial = model();
      form.get('title').setValue('bar');
      detectChanges();

      expect(model()).toEqual({ title: 'bar' });
      expect(model()).not.toBe(initial);
    });

    it('should only emit expressionChanges when the host sets a signal value that changes the expression', () => {
      const model = signal<{ email?: string }>({ email: 'a@b.c' });
      const { fields, options, detectChanges } = renderComponent({
        model,
        fields: [{ key: 'name', type: 'input', expressions: { hide: '!model.email' } }],
      });
      const events = [];
      const subscription = options.fieldChanges.subscribe((event) => events.push(event));
      const expressionEvents = () => events.filter(({ type }) => type === 'expressionChanges');

      model.set({ email: 'other@b.c' });
      detectChanges();
      expect(fields[0].hide).toBe(false);
      expect(expressionEvents()).toEqual([]);

      model.set({});
      detectChanges();
      expect(fields[0].hide).toBe(true);
      expect(expressionEvents()).toEqual([expect.objectContaining({ property: 'hide', value: true })]);
      subscription.unsubscribe();
    });

    it('should set nested keyed group changes on the signal', () => {
      const model = signal({ address: { city: 'foo' } });
      const { form, detectChanges } = renderComponent({
        model,
        fields: [{ key: 'address', fieldGroup: [{ key: 'city', type: 'input' }] }],
      });

      form.get('address.city').setValue('bar');
      detectChanges();

      expect(model()).toEqual({ address: { city: 'bar' } });
    });

    it('should keep model properties without a field', () => {
      const model = signal({ id: 1, title: 'foo' });
      const { form, detectChanges } = renderComponent({
        model,
        fields: [{ key: 'title', type: 'input' }],
      });

      form.get('title').setValue('bar');
      detectChanges();

      expect(model()).toEqual({ id: 1, title: 'bar' });
    });

    it('should rebuild the form when the host sets a new value', () => {
      const model = signal({ title: 'foo' });
      const { form, detectChanges } = renderComponent({
        model,
        fields: [{ key: 'title', type: 'input' }],
      });

      model.set({ title: 'baz' });
      detectChanges();

      expect(form.get('title').value).toEqual('baz');
    });

    it('should set a copy of the model on the signal with the immutable option', () => {
      const model = signal({ title: 'foo' });
      const { form, detectChanges } = renderComponent(
        {
          model,
          fields: [{ key: 'title', type: 'input' }],
        },
        { extras: { immutable: true } },
      );

      form.get('title').setValue('bar');
      detectChanges();

      expect(model()).toEqual({ title: 'bar' });
    });

    it.each([false, true])(
      'should rebuild the form when the host resets the signal to its original value with immutable=%s',
      (immutable) => {
        const initial = { title: 'foo' };
        const model = signal(initial);
        const { form, detectChanges } = renderComponent(
          { model, fields: [{ key: 'title', type: 'input' }] },
          { extras: { immutable } },
        );

        form.get('title').setValue('bar');
        detectChanges();
        model.set(initial);
        detectChanges();

        expect(form.get('title').value).toEqual('foo');
      },
    );

    it('should not mutate the initial object held by the signal', () => {
      const initial = { title: 'foo', address: { city: 'foo' } };
      const model = signal(initial);
      const { form, detectChanges } = renderComponent({
        model,
        fields: [
          { key: 'title', type: 'input' },
          { key: 'address', fieldGroup: [{ key: 'city', type: 'input' }] },
        ],
      });

      form.get('title').setValue('bar');
      form.get('address.city').setValue('bar');
      detectChanges();
      expect(initial).toEqual({ title: 'foo', address: { city: 'foo' } });
    });

    it('should not mutate an object the host sets on the signal later', () => {
      const model = signal({ title: 'foo', address: { city: 'foo' } });
      const { form, detectChanges } = renderComponent({
        model,
        fields: [
          { key: 'title', type: 'input' },
          { key: 'address', fieldGroup: [{ key: 'city', type: 'input' }] },
        ],
      });

      const loaded = { title: 'baz', address: { city: 'baz' } };
      model.set(loaded);
      detectChanges();
      form.get('title').setValue('qux');
      detectChanges();

      expect(loaded).toEqual({ title: 'baz', address: { city: 'baz' } });
      expect(model()).toEqual({ title: 'qux', address: { city: 'baz' } });
    });

    it('should set a newly chosen file on the signal', () => {
      const chosen = new File([], 'a.txt');
      const model = signal({ file: new File([], 'a.txt') });
      const { form, detectChanges } = renderComponent({ model, fields: [{ key: 'file' }] });

      form.get('file').setValue(chosen);
      detectChanges();

      expect(model().file).toBe(chosen);
    });

    it('should give expressions that read the signal the latest edit', () => {
      const model = signal({ title: 'foo' });
      const { form, fields, detectChanges } = renderComponent({
        model,
        fields: [{ key: 'title', type: 'input', expressions: { 'props.placeholder': () => model().title } }],
      });

      form.get('title').setValue('bar');
      detectChanges();

      expect(fields[0].props.placeholder).toEqual('bar');
    });

    it.each([false, true])(
      'should keep an edit when the host updates the signal in the same task with zoneless=%s',
      async (zoneless) => {
        const model = signal({ title: 'foo' });
        const { fixture } = createComponent({
          template: `<formly-form [form]="form" [fields]="fields" [model]="model"></formly-form>`,
          inputs: { form: new UntypedFormGroup({}), fields: [{ key: 'title', type: 'input' }], model },
          imports: [FormlyInputModule],
          providers: zoneless ? [provideZonelessChangeDetection()] : [],
        });
        fixture.autoDetectChanges();
        await fixture.whenStable();

        TestBed.inject(NgZone).run(() => {
          fixture.componentInstance.form.get('title').setValue('bar');
          model.update((m) => ({ ...m, count: 1 }));
        });
        await fixture.whenStable();

        expect(fixture.componentInstance.form.get('title').value).toEqual('bar');
        expect(model()).toEqual({ title: 'bar', count: 1 });
      },
    );

    it.each([false, true])('should set build-time default values on the signal with zoneless=%s', async (zoneless) => {
      const model = signal({});
      const modelChange = vi.fn();
      const { fixture } = createComponent({
        template: `<formly-form [form]="form" [fields]="fields" [model]="model" (modelChange)="modelChange($event)"></formly-form>`,
        inputs: {
          form: new FormGroup({}),
          fields: [{ key: 'country', type: 'input', defaultValue: 'CH' }],
          model,
          modelChange,
        },
        imports: [FormlyInputModule],
        providers: zoneless ? [provideZonelessChangeDetection()] : [],
      });
      fixture.autoDetectChanges();
      await fixture.whenStable();

      expect(fixture.componentInstance.form.value).toEqual({ country: 'CH' });
      expect(model()).toEqual({ country: 'CH' });
      expect(modelChange).not.toHaveBeenCalled();
    });

    it.each([false, true])(
      'should keep initially hidden values on the signal like a plain model with zoneless=%s',
      async (zoneless) => {
        const model = signal({ title: 'hidden' });
        const { fixture } = createComponent({
          template: `<formly-form [form]="form" [fields]="fields" [model]="model"></formly-form>`,
          inputs: { form: new FormGroup({}), fields: [{ key: 'title', type: 'input', hide: true }], model },
          imports: [FormlyInputModule],
          providers: zoneless ? [provideZonelessChangeDetection()] : [],
        });
        fixture.autoDetectChanges();
        await fixture.whenStable();

        expect(fixture.componentInstance.form.value).toEqual({});
        expect(model()).toEqual({ title: 'hidden' });
      },
    );

    it.each([false, true])(
      'should keep a value set by the host before it is applied with zoneless=%s',
      async (zoneless) => {
        const model = signal({ id: 1, title: 'foo' });
        const { fixture } = createComponent({
          template: `<formly-form [form]="form" [fields]="fields" [model]="model"></formly-form>`,
          inputs: { form: new UntypedFormGroup({}), fields: [{ key: 'title', type: 'input' }], model },
          imports: [FormlyInputModule],
          providers: zoneless ? [provideZonelessChangeDetection()] : [],
        });
        fixture.autoDetectChanges();
        await fixture.whenStable();

        model.set({ id: 2, title: 'loaded' });
        fixture.componentInstance.form.get('title').setValue('adjusted');
        await fixture.whenStable();

        expect(model()).toEqual({ id: 2, title: 'loaded' });
        expect(fixture.componentInstance.form.get('title').value).toEqual('loaded');
      },
    );

    it.each([false, true])('should settle when two forms share one signal with zoneless=%s', async (zoneless) => {
      const model = signal({ a: 'foo' });
      const { fixture } = createComponent({
        template: `
          <formly-form [form]="form1" [fields]="fields1" [model]="model"></formly-form>
          <formly-form [form]="form2" [fields]="fields2" [model]="model"></formly-form>
        `,
        inputs: {
          form1: new UntypedFormGroup({}),
          form2: new UntypedFormGroup({}),
          fields1: [{ key: 'a', type: 'input' }] as FormlyFieldConfig[],
          fields2: [{ key: 'b', type: 'input', defaultValue: 'bar' }],
          model,
        },
        imports: [FormlyInputModule],
        providers: zoneless ? [provideZonelessChangeDetection()] : [],
      });
      fixture.autoDetectChanges();
      await fixture.whenStable();

      expect(model()).toEqual({ a: 'foo', b: 'bar' });

      fixture.componentInstance.form1.get('a').setValue('edited');
      await fixture.whenStable();

      expect(model()).toEqual({ a: 'edited', b: 'bar' });
      expect(fixture.componentInstance.form2.get('b').value).toEqual('bar');
    });

    it.each([false, true])(
      'should settle when the fields are computed from the signal with zoneless=%s',
      async (zoneless) => {
        const model = signal({ type: 'a' });
        const fields = computed(() => [
          { key: 'type', type: 'input' },
          { key: `extra_${model().type}`, type: 'input' },
        ]);
        const { fixture } = createComponent({
          template: `<formly-form [form]="form" [fields]="fields()" [model]="model"></formly-form>`,
          inputs: { form: new UntypedFormGroup({}), fields, model },
          imports: [FormlyInputModule],
          providers: zoneless ? [provideZonelessChangeDetection()] : [],
        });
        fixture.autoDetectChanges();
        await fixture.whenStable();

        fixture.componentInstance.form.get('type').setValue('b');
        await fixture.whenStable();

        expect(model()).toEqual({ type: 'b' });
        expect(fixture.componentInstance.form.get('extra_b')).not.toBeNull();
      },
    );

    it('should keep a null signal value when the build leaves the model empty', () => {
      const model = signal(null);
      const { form, detectChanges } = renderComponent({ model, fields: [{ key: 'title', type: 'input' }] });
      expect(model()).toBeNull();

      form.get('title').setValue('foo');
      detectChanges();
      expect(model()).toEqual({ title: 'foo' });
    });

    it('should keep syncing a signal that has a custom equal function', () => {
      const model = signal({ title: 'foo' }, { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) });
      const { form, detectChanges } = renderComponent({ model, fields: [{ key: 'title', type: 'input' }] });

      form.get('title').setValue('bar');
      detectChanges();
      form.get('title').setValue('baz');
      detectChanges();
      expect(model()).toEqual({ title: 'baz' });

      model.set({ title: 'host' });
      detectChanges();
      expect(form.get('title').value).toEqual('host');
    });

    it('should set default values added by options.build() on the signal', () => {
      const model = signal({ title: 'foo' });
      const fields: FormlyFieldConfig[] = [{ key: 'title', type: 'input' }];
      const { options, detectChanges } = renderComponent({ model, fields });

      fields.push({ key: 'country', type: 'input', defaultValue: 'CH' });
      options.build();
      detectChanges();

      expect(model()).toEqual({ title: 'foo', country: 'CH' });
    });

    it('should not make a host effect that calls options.build() depend on the signal', () => {
      const model = signal({ title: 'foo' });
      const config = signal(1);
      const options: FormlyFormOptions = {};
      const { form, detectChanges } = renderComponent({ model, options, fields: [{ key: 'title', type: 'input' }] });
      let runs = 0;
      effect(
        () => {
          runs++;
          config();
          options.build();
        },
        { injector: TestBed.inject(Injector) },
      );
      TestBed.tick();

      form.get('title').setValue('bar');
      detectChanges();
      TestBed.tick();
      expect(runs).toEqual(1);
      expect(model()).toEqual({ title: 'bar' });

      config.set(2);
      TestBed.tick();
      expect(runs).toEqual(2);
    });

    it('should not keep a reference to itself on the options after it is destroyed', () => {
      const options: FormlyFormOptions = {};
      const { fixture } = renderComponent({
        model: signal({ title: 'foo' }),
        options,
        fields: [{ key: 'title', type: 'input' }],
      });

      fixture.destroy();

      expect((options as import('../models').FormlyFormOptionsCache)._afterBuild.size).toEqual(0);
    });

    it('should not keep a reference to itself on options that were replaced', () => {
      const options: FormlyFormOptions = {};
      const { setInputs } = renderComponent({
        model: signal({ title: 'foo' }),
        options,
        fields: [{ key: 'title', type: 'input' }],
      });

      setInputs({ options: {} });

      expect((options as import('../models').FormlyFormOptionsCache)._afterBuild.size).toEqual(0);
    });

    it('should keep the build hook of another form that shares the options', () => {
      const options: FormlyFormOptions = {};
      const shared = signal({ title: 'foo' });
      const fields1: FormlyFieldConfig[] = [{ key: 'title', type: 'input' }];
      const { fixture, form1, form2 } = createComponent({
        template: `
          <formly-form [form]="form1" [fields]="fields1" [model]="model1" [options]="options"></formly-form>
          @if (showSecond) {
            <formly-form [form]="form2" [fields]="fields2" [model]="model2" [options]="options"></formly-form>
          }
        `,
        inputs: {
          form1: new UntypedFormGroup({}),
          form2: new FormGroup({}),
          fields1,
          fields2: [{ key: 'title', type: 'input' }],
          model1: shared,
          model2: { title: 'plain' },
          options,
          showSecond: true,
        },
        imports: [FormlyInputModule],
      });

      fixture.componentInstance.showSecond = false;
      fixture.detectChanges();
      fixture.componentInstance.fields1.push({ key: 'country', type: 'input', defaultValue: 'CH' });
      options.build();

      expect(shared()).toEqual({ title: 'foo', country: 'CH' });
      expect(form1.get('title').value).toEqual('foo');
      expect(form2.get('title').value).toEqual('plain');
    });

    it('should sync defaults from options.build() when two forms with signals share options', () => {
      const options: FormlyFormOptions = {};
      const sig1 = signal({ a: 'foo' });
      const sig2 = signal({ b: 'bar' });
      const { fields1, form1, detectChanges } = createComponent({
        template: `
          <formly-form [form]="form1" [fields]="fields1" [model]="sig1" [options]="options"></formly-form>
          <formly-form [form]="form2" [fields]="fields2" [model]="sig2" [options]="options"></formly-form>
        `,
        inputs: {
          form1: new UntypedFormGroup({}),
          form2: new FormGroup({}),
          fields1: [{ key: 'a', type: 'input' }] as FormlyFieldConfig[],
          fields2: [{ key: 'b', type: 'input' }],
          sig1,
          sig2,
          options,
        },
        imports: [FormlyInputModule],
      });

      form1.get('a').setValue('edited');
      detectChanges();
      fields1.push({ key: 'country', type: 'input', defaultValue: 'CH' });
      options.build();
      detectChanges();

      expect(form1.value).toEqual({ a: 'edited', country: 'CH' });
      expect(sig1()).toEqual({ a: 'edited', country: 'CH' });
    });

    it('should not set the signal again when the model contains NaN', () => {
      const model = signal({ title: 'foo', n: NaN });
      const set = vi.spyOn(model, 'set');
      const { options, detectChanges } = renderComponent({ model, fields: [{ key: 'title', type: 'input' }] });

      set.mockClear();
      options.build();
      options.build();
      detectChanges();

      expect(set).not.toHaveBeenCalled();
    });

    it('should stop following the signal when a plain model is bound', () => {
      const model = signal({ title: 'foo' });
      const { form, setInputs, detectChanges } = renderComponent({
        model,
        fields: [{ key: 'title', type: 'input' }],
      });

      setInputs({ model: { title: 'plain' } });
      model.set({ title: 'signal' });
      detectChanges();
      expect(form.get('title').value).toEqual('plain');

      form.get('title').setValue('bar');
      detectChanges();
      expect(model()).toEqual({ title: 'signal' });
    });

    it('should update a computed in an OnPush host as the user types', async () => {
      TestBed.configureTestingModule({
        imports: [SignalModelHostComponent],
        providers: [provideFormlyCore({ types: [{ name: 'input', component: FormlyFieldInput }] })],
      });
      const fixture = TestBed.createComponent(SignalModelHostComponent);
      fixture.autoDetectChanges();
      await fixture.whenStable();

      const [name, city] = fixture.nativeElement.querySelectorAll('input');
      name.value = 'Partners';
      name.dispatchEvent(new Event('input'));
      city.value = 'York';
      city.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('p').textContent).toBe('Partners (York)');
    });

    it.each([false, true])('should update a computed read in the host template with zoneless=%s', async (zoneless) => {
      const model = signal({ title: 'foo' });
      const { fixture, query } = createComponent({
        template: `
          <p>{{ title() }}</p>
          <formly-form [form]="form" [fields]="fields" [model]="model"></formly-form>
        `,
        inputs: {
          form: new FormGroup({}),
          fields: [{ key: 'title', type: 'input' }],
          model,
          title: computed(() => model().title),
        },
        imports: [FormlyInputModule],
        providers: zoneless ? [provideZonelessChangeDetection()] : [],
      });
      fixture.autoDetectChanges();
      await fixture.whenStable();

      const input = query<HTMLInputElement>('input').nativeElement;
      input.value = 'bar';
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();

      expect(query('p').nativeElement.textContent).toBe('bar');
    });
  });

  describe('fieldChange output', () => {
    it.each([false, true])('should allow updating parent bindings with zoneless=%s', async (zoneless) => {
      const { fixture, query } = createComponent({
        template: `
          <p>{{ ready }}</p>
          <formly-form [fields]="fields" (fieldChange)="ready = true"></formly-form>
        `,
        inputs: { ready: false, fields: [{ key: 'title' }] },
        providers: zoneless ? [provideZonelessChangeDetection()] : [],
      });
      fixture.autoDetectChanges();

      await fixture.whenStable();
      expect(query('p').nativeElement.textContent).toBe('true');

      fixture.componentRef.setInput('ready', false);
      fixture.componentRef.setInput('fields', [{ key: 'other' }]);
      await fixture.whenStable();
      expect(query('p').nativeElement.textContent).toBe('true');
    });

    it('should not deliver a queued build event after destruction', async () => {
      const fieldChange = vi.fn();
      const { fixture } = renderComponent({ fields: [{ key: 'title' }], fieldChange });

      fixture.destroy();
      await fixture.whenStable();

      expect(fieldChange).not.toHaveBeenCalled();
    });

    it('should emit a build event with the root field and initialized form', async () => {
      const fieldChange = vi.fn(({ field }: FormlyValueChangeEvent) => {
        const form = field.formControl;
        expect(form.get('title').value).toBe('default');
        expect(form.get('title').valid).toBe(true);
        expect(form.get('hidden')).toBeNull();
      });
      const { form, query, fixture } = renderComponent({
        fields: [
          { key: 'title', defaultValue: 'default', props: { required: true } },
          { key: 'hidden', expressions: { hide: 'true' } },
        ],
        fieldChange,
      });

      expect(fieldChange).not.toHaveBeenCalled();
      await fixture.whenStable();
      expect(fieldChange.mock.calls[0][0].field).toBe(query(FORMLY_FORM_SELECTOR).componentInstance.field);
      expect(fieldChange.mock.calls[0][0].value).toBe(form);
      expect(fieldChange).toHaveBeenCalledTimes(1);
      expect(fieldChange).toHaveBeenCalledWith({
        field: query(FORMLY_FORM_SELECTOR).componentInstance.field,
        type: 'build',
        value: form,
      });
    });

    it('should allow subscribing to controls when fields arrive later', async () => {
      const valueChanges = vi.fn();
      const statusChanges = vi.fn();
      const fieldChange = vi.fn(({ field }: FormlyValueChangeEvent) => {
        const form = field.formControl;
        const control = form.get('title');
        if (control) {
          control.valueChanges.subscribe(valueChanges);
          control.statusChanges.subscribe(statusChanges);
        }
      });
      const { form, setInputs, query, fixture } = renderComponent({ fields: null, fieldChange });
      await fixture.whenStable();
      fieldChange.mockClear();

      setInputs({ fields: [{ key: 'title', type: 'input', props: { required: true } }] });
      await fixture.whenStable();

      expect(fieldChange).toHaveBeenCalledTimes(1);
      expect(fieldChange).toHaveBeenCalledWith({
        field: query(FORMLY_FORM_SELECTOR).componentInstance.field,
        type: 'build',
        value: form,
      });
      form.get('title').setValue('ready');
      expect(valueChanges).toHaveBeenCalledWith('ready');
      expect(statusChanges).toHaveBeenCalledWith('VALID');
    });

    it('should emit for new and empty field configurations', async () => {
      const fieldChange = vi.fn(({ field }: FormlyValueChangeEvent) => field.formControl.get('new'));
      const { form, setInputs, query, fixture } = renderComponent({ fields: [{ key: 'old' }], fieldChange });
      await fixture.whenStable();
      fieldChange.mockClear();

      setInputs({ fields: [{ key: 'new' }] });
      await fixture.whenStable();
      expect(fieldChange).toHaveReturnedWith(form.get('new'));
      expect(form.get('new')).not.toBeNull();
      setInputs({ fields: [] });
      await fixture.whenStable();

      expect(fieldChange).toHaveBeenCalledTimes(2);
      expect(fieldChange).toHaveBeenLastCalledWith({
        field: query(FORMLY_FORM_SELECTOR).componentInstance.field,
        type: 'build',
        value: form,
      });
    });

    it('should emit the new form after replacing the form input', async () => {
      const fieldChange = vi.fn(({ field }: FormlyValueChangeEvent) => {
        const form = field.formControl;
        expect(form.get('title').value).toBe('value');
      });
      const { setInputs, query, fixture } = renderComponent({
        fields: [{ key: 'title' }],
        model: { title: 'value' },
        fieldChange,
      });
      await fixture.whenStable();
      fieldChange.mockClear();
      const form = new FormGroup({});

      setInputs({ form });
      await fixture.whenStable();

      expect(fieldChange).toHaveBeenCalledTimes(1);
      expect(fieldChange).toHaveBeenCalledWith({
        field: query(FORMLY_FORM_SELECTOR).componentInstance.field,
        type: 'build',
        value: form,
      });
    });

    it('should emit a built FormArray once when fields and form change together', async () => {
      const fieldChange = vi.fn();
      const { setInputs, query, fixture } = renderComponent({ fieldChange });
      await fixture.whenStable();
      fieldChange.mockClear();
      const form = new FormArray([]);

      setInputs({ form, fields: [{ key: '0' }], model: ['value'] });
      await fixture.whenStable();

      expect(fieldChange).toHaveBeenCalledTimes(1);
      expect(fieldChange).toHaveBeenCalledWith({
        field: query(FORMLY_FORM_SELECTOR).componentInstance.field,
        type: 'build',
        value: form,
      });
      expect(form.at(0).value).toBe('value');
    });

    it('should emit an internally created form', async () => {
      const fieldChange = vi.fn();
      const { query, fixture } = renderComponent(
        { fields: [{ key: 'title' }], fieldChange },
        { template: '<formly-form [fields]="fields" (fieldChange)="fieldChange($event)"></formly-form>' },
      );
      const form = query(FORMLY_FORM_SELECTOR).componentInstance.form;

      await fixture.whenStable();
      expect(fieldChange).toHaveBeenCalledTimes(1);
      expect(fieldChange).toHaveBeenCalledWith({
        field: query(FORMLY_FORM_SELECTOR).componentInstance.field,
        type: 'build',
        value: form,
      });
      expect(form.get('title')).not.toBeNull();
    });

    it('should not emit on model or control value changes', async () => {
      const fieldChange = vi.fn();
      const { form, setInputs, detectChanges, fixture } = renderComponent({
        fields: [{ key: 'title', type: 'input' }],
        fieldChange,
      });
      await fixture.whenStable();
      fieldChange.mockClear();

      setInputs({ model: { title: 'value' } });
      form.get('title').setValue('changed');
      detectChanges();
      await fixture.whenStable();

      expect(fieldChange).not.toHaveBeenCalled();
    });
  });

  describe('modelChange output', () => {
    it('should emit `modelChange` on valueChanges', () => {
      const { fixture } = renderComponent({
        fields: [{ key: 'title', type: 'input' }],
      });

      const app = fixture.componentInstance;
      vi.spyOn(app, 'modelChange');

      app.form.get('title').patchValue('***');
      fixture.detectChanges();

      expect(app.modelChange).toHaveBeenCalledTimes(1);
      expect(app.modelChange).toHaveBeenCalledWith({ title: '***' });
    });

    it('should not emit `modelChange` on inputs change', () => {
      const { fixture, setInputs } = renderComponent({
        fields: [
          {
            key: 'title',
            type: 'input',
            expressions: {
              'props.disabled': 'model.title === "****"',
            },
          },
        ],
      });

      const app = fixture.componentInstance;
      vi.spyOn(app, 'modelChange');

      setInputs({ model: { title: '****' } });

      expect(app.modelChange).not.toHaveBeenCalled();
    });

    it('should eval expressions before emitting `modelChange`', () => {
      const { fixture } = renderComponent(
        {
          fields: [
            { key: 'foo' },
            {
              key: 'bar',
              expressions: { hide: '!model.foo' },
            },
          ],
        },
        { extras: { checkExpressionOn: 'modelChange' } },
      );

      const app = fixture.componentInstance;
      let barControl = null;
      app.modelChange = () => (barControl = app.form.get('bar'));

      app.form.get('foo').patchValue('***');
      fixture.detectChanges();

      expect(barControl).not.toBeNull();
    });

    it('should detect changes before emitting `modelChange`', async () => {
      const { fields, fixture } = renderComponent({
        fields: [
          {
            key: 'foo',
            expressions: { hide: '!!model.bar' },
            hooks: {
              // Changing `field.hide` during `afterViewInit` throw the following error:
              // Error: ExpressionChangedAfterItHasBeenCheckedError: Expression has changed after it was checked. Previous value: 'display: '. Current value: 'display: none'.
              afterViewInit: (f) => f.form.get('bar').setValue('ops'),
            },
          },
          { key: 'bar' },
        ],
      });

      await fixture.whenStable();
      expect(fields[0].hide).toBe(true);
    });

    it('should reset field before eval expressions', () => {
      const { form, model, fields } = renderComponent(
        {
          fields: [
            {
              key: 'foo',
              defaultValue: 'foo',
            },
            {
              key: 'bar',
              expressions: { hide: '!model.foo' },
              defaultValue: 'bar',
            },
          ],
        },
        { extras: { checkExpressionOn: 'modelChange' } },
      );

      form.reset();
      expect(model.bar).toBeUndefined();
      expect(fields[1].formControl.value).toBeUndefined();
    });

    it('should hide/display field using a function with nested field key', () => {
      const { form, detectChanges, setInputs } = renderComponent({
        model: { address: [{ city: '' }] },
        fields: [
          {
            key: 'address[0].city',
            expressions: { hide: '!(model.address?.[0]?.city === "agadir")' },
          },
        ],
      });

      expect(form.get('address.0.city')).toBeNull();

      setInputs({ model: { address: [{ city: 'agadir' }] } });
      detectChanges();

      expect(form.get('address.0.city')).not.toBeNull();
      expect(form.get('address.0.city').value).toEqual('agadir');
    });

    it('should support passing number or array path to field key', () => {
      const { model } = renderComponent({
        fields: [
          { key: 1, defaultValue: 'number' },
          { key: ['this:is:a:valid:property:for:a:json:object:1.0'], defaultValue: 'array' },
        ],
      });

      expect(model).toEqual({
        1: 'number',
        'this:is:a:valid:property:for:a:json:object:1.0': 'array',
      });
    });
  });

  describe('check expression', () => {
    it('should report a zoneless hide cycle and allow an explicit retry', async () => {
      let checks = 0;
      const { form, fields, options, model, fixture, queryAll } = renderComponent(
        {
          model: { enabled: false },
          fields: [
            { key: 'enabled', type: 'input' },
            {
              key: 'x',
              type: 'input',
              defaultValue: 'Yes',
              expressions: {
                hide: ({ model }) => {
                  // Keep this test finite if the pass limit regresses.
                  if (++checks > 200) {
                    throw new Error('Test expression exceeded 200 checks');
                  }
                  return model.enabled && model.x === 'Yes';
                },
              },
            },
          ],
        },
        { providers: [provideZonelessChangeDetection()] },
      );
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const onUnhandledError = rxjsConfig.onUnhandledError;

      try {
        const error = new Promise((resolve) => (rxjsConfig.onUnhandledError = resolve));
        form.get('enabled').setValue(true);
        expect(await error).toEqual(new Error('[Formly Error] Expressions did not settle after 100 passes.'));
        expect(warn).toHaveBeenCalledTimes(1);

        fields[1].expressions.hide = () => true;
        options.checkExpressions(fields[1].parent);
        await fixture.whenStable();

        expect(model).toEqual({ enabled: true });
        expect(form.get('x')).toBeNull();
        expect(fields[1].formControl.value).toBeUndefined();
        expect(queryAll('input')).toHaveLength(1);
        expect(warn).toHaveBeenCalledTimes(1);
      } finally {
        rxjsConfig.onUnhandledError = onUnhandledError;
        warn.mockRestore();
      }
    });

    it('should hide and reset dependent fields in a zoneless app', async () => {
      const modelChange = vi.fn();
      const { form, fields, model, fixture, queryAll } = renderComponent(
        {
          model: { a: 'Yes', b: 'Yes', c: 'Yes', d: 'text' },
          modelChange,
          fields: [
            { key: 'a', type: 'input' },
            { key: 'b', type: 'input', expressions: { hide: "model.a !== 'Yes'" } },
            { key: 'c', type: 'input', expressions: { hide: "model.b !== 'Yes'" } },
            { key: 'd', type: 'input', expressions: { hide: "model.c !== 'Yes'" } },
          ],
        },
        { providers: [provideZonelessChangeDetection()] },
      );

      expect(queryAll('input')).toHaveLength(4);

      form.get('a').setValue('No');
      await fixture.whenStable();

      expect(model).toEqual({ a: 'No' });
      expect(form.value).toEqual({ a: 'No' });
      fields.slice(1).forEach((field) => {
        expect(field.hide).toBe(true);
        expect(field.formControl.value).toBeUndefined();
      });
      expect(queryAll('input')).toHaveLength(1);
      expect(modelChange).toHaveBeenLastCalledWith({ a: 'No' });
    });

    it('should check expression on valueChanges', () => {
      const { form, fields, detectChanges } = renderComponent({
        fields: [
          {
            key: 'title',
            type: 'input',
            expressions: {
              className: 'model.title',
            },
          },
        ],
      });

      form.get('title').patchValue('***');
      detectChanges();
      expect(fields[0].className).toEqual('***');
    });

    it('should check expression on valueChanges only', () => {
      const { detectChanges, model, fields } = renderComponent(
        {
          fields: [
            {
              key: 'title',
              type: 'input',
              expressions: {
                className: 'model.title',
              },
            },
          ],
        },
        {
          extras: { checkExpressionOn: 'modelChange' },
        },
      );

      model.title = '***';
      detectChanges();
      expect(fields[0].className).toBeUndefined();
    });
  });

  describe('immutable option', () => {
    it('should render', () => {
      const { query, queryAll } = renderComponent(
        {
          fields: [{ key: 'foo', type: 'input' }],
        },
        { extras: { immutable: true } },
      );

      expect(query(FORMLY_FORM_SELECTOR)).not.toBeNull();
      expect(queryAll(FORMLY_FIELDS_SELECTOR)).toHaveLength(1);
    });

    it('should not change inputs', () => {
      const { options, fields, model } = renderComponent(
        {
          fields: [{ key: 'city', defaultValue: 'test' }],
        },
        { extras: { immutable: true } },
      );

      expect(options).toEqual({});
      expect(fields[0]).toEqual({ key: 'city', defaultValue: 'test' });
      expect(model).toEqual({});
    });

    it('should emit `modelChange`', () => {
      const { fixture, detectChanges } = renderComponent(
        {
          fields: [{ key: 'title', type: 'input' }],
        },
        { extras: { immutable: true } },
      );

      const app = fixture.componentInstance;
      vi.spyOn(app, 'modelChange');

      app.form.get('title').patchValue('***');
      detectChanges();

      expect(app.modelChange).toHaveBeenCalledTimes(1);
      expect(app.modelChange).toHaveBeenCalledWith({ title: '***' });
      expect(app.model).toEqual({});
    });

    it('should take account of inputs changes', () => {
      const { form, fields, model, setInputs } = renderComponent(
        {
          fields: [{ key: 'title', type: 'input' }],
        },
        { extras: { immutable: true } },
      );

      let titleField: FormlyFieldConfig;
      setInputs({
        model: { title: 'foo' },
        fields: [{ key: 'title', hooks: { onInit: (f) => (titleField = f) } }],
      });

      expect(model).not.toBe(titleField.model);
      expect(fields[0]).not.toBe(titleField);
      expect(titleField.model).toEqual({ title: 'foo' });
      expect(form.value).toEqual({ title: 'foo' });
    });
  });

  describe('resetFieldOnHide', () => {
    it('should set default value when hide is false', () => {
      const { model } = renderComponent(
        {
          fields: [{ key: 'foo', defaultValue: 'test' }],
        },
        { extras: { resetFieldOnHide: true } },
      );

      expect(model).toEqual({ foo: 'test' });
    });

    it('should not set default value clear on hide', () => {
      const { model } = renderComponent(
        {
          fields: [{ key: 'foo', defaultValue: 'test', hide: true }],
        },
        { extras: { resetFieldOnHide: true } },
      );

      expect(model).toEqual({});
    });

    it('should toggle default value on hide changes', () => {
      const { model, fields, detectChanges } = renderComponent(
        {
          fields: [{ key: 'foo', defaultValue: 'test' }],
        },
        { extras: { resetFieldOnHide: true } },
      );

      fields[0].hide = true;
      detectChanges();
      expect(model).toEqual({});

      fields[0].hide = false;
      detectChanges();
      expect(model).toEqual({ foo: 'test' });
    });

    it('should delete prop when default value is undefined', () => {
      const { model } = renderComponent(
        {
          fields: [
            { key: 'foo', defaultValue: null },
            { key: 'bar', defaultValue: undefined },
          ],
        },
        { extras: { resetFieldOnHide: true } },
      );

      expect(model).toEqual({ foo: null });
    });

    it('should toggle default value on hide changes for nested config', () => {
      const { fields, model, detectChanges } = renderComponent(
        {
          fields: [
            {
              key: 'foo',
              fieldGroup: [{ key: 'bar', defaultValue: 'test' }],
            },
          ],
        },
        { extras: { resetFieldOnHide: true } },
      );

      fields[0].hide = true;
      detectChanges();
      expect(model).toEqual({});

      fields[0].hide = false;
      detectChanges();
      expect(model).toEqual({ foo: { bar: 'test' } });
    });
  });

  describe('`updateOn` support', () => {
    it('on blur', () => {
      const { query, detectChanges, form } = renderComponent({
        fields: [
          {
            key: 'name',
            type: 'input',
            modelOptions: { updateOn: 'blur' },
          },
        ],
      });

      const inputDebugEl = query('input');

      expect(form.get('name').value).toBeUndefined();

      inputDebugEl.triggerEventHandler('input', ɵCustomEvent({ value: 'First' }));
      detectChanges();

      expect(form.get('name').value).toBeUndefined();

      inputDebugEl.triggerEventHandler('blur', {});
      detectChanges();

      expect(form.get('name').value).toEqual('First');
    });

    it('on submit', () => {
      const { query, detectChanges, form } = renderComponent({
        fields: [
          {
            key: 'name',
            type: 'input',
            modelOptions: { updateOn: 'submit' },
          },
        ],
      });

      const inputDebugEl = query('input');

      expect(form.get('name').value).toBeUndefined();
      inputDebugEl.triggerEventHandler('input', ɵCustomEvent({ value: 'First' }));

      inputDebugEl.triggerEventHandler('blur', {});
      detectChanges();

      expect(form.get('name').value).toBeUndefined();

      query('form').triggerEventHandler('submit', {});
      detectChanges();

      expect(form.get('name').value).toEqual('First');
    });
  });

  describe('inline type', () => {
    it('should render inline type', () => {
      const { query } = renderComponent(
        {
          fields: [
            {
              type: 'inline-type',
              props: { label: 'inline-type-label' },
            },
          ],
        },
        {
          template: `
            <formly-form [fields]="fields">
              <ng-template formlyTemplate="inline-type" let-field>
                <div id="inline-type">{{ field.props.label }}</div>
              </ng-template>
            </formly-form>
          `,
        },
      );

      expect(query('#inline-type')).not.toBeNull();
      expect(query('#inline-type').nativeElement.textContent).toEqual('inline-type-label');
    });

    it('should override existing type', () => {
      const { query } = renderComponent(
        {
          fields: [{ type: 'input' }],
        },
        {
          template: `
            <formly-form [fields]="fields">
              <ng-template formlyTemplate="input" let-field>
                <div id="inline-input"></div>
              </ng-template>
            </formly-form>
          `,
        },
      );

      expect(query('#inline-input')).not.toBeNull();
      expect(query('input')).toBeNull();
    });

    it('should override default formly-group', () => {
      const { query, queryAll } = renderComponent(
        {
          fields: [
            {
              fieldGroup: [{ fieldGroup: [{ type: 'input' }] }],
            },
          ],
        },
        {
          template: `
            <formly-form [fields]="fields">
              <ng-template formlyTemplate let-f>
                <div class="inline-group">
                  <formly-field *ngFor="let field of f.fieldGroup" [field]="field"></formly-field>
                </div>
              </ng-template>
            </formly-form>
          `,
        },
      );

      expect(queryAll('.inline-group')).toHaveLength(3);
      expect(query('formly-group')).toBeNull();
    });

    it('should update the model when rendering child controls in an inline group', () => {
      const { model, query, detectChanges } = renderComponent(
        {
          model: { name: 'John Doe' },
          fields: [
            {
              key: 'name',
              type: 'input',
            },
          ],
        },
        {
          template: `
            <form [formGroup]="form">
              <formly-form [form]="form" [fields]="fields" [model]="model">
                <ng-template formlyTemplate let-field>
                  <input
                    id="inline-input"
                    *ngFor="let f of field.fieldGroup"
                    [formControl]="f.formControl"
                    [formlyAttributes]="f"
                  />
                </ng-template>
              </formly-form>
            </form>
          `,
        },
      );

      query<HTMLInputElement>('#inline-input').triggerEventHandler('input', ɵCustomEvent({ value: 'Jane Doe' }));
      detectChanges();

      expect(model).toEqual({ name: 'Jane Doe' });
    });
  });

  describe('formState update', () => {
    it('should take account of formState update', () => {
      const { options, query, detectChanges } = renderComponent({
        fields: [
          {
            key: 'push',
            type: FormlyOnPushComponent,
            props: {},
          },
        ],
        options: { formState: { foo: true } },
      });

      expect(query('.formState').nativeElement.textContent).toEqual(JSON.stringify({ foo: true }, null, 2));
      options.formState.foo = false;
      detectChanges();
      expect(query('.formState').nativeElement.textContent).toEqual(JSON.stringify({ foo: false }, null, 2));
    });

    it('should apply formState update to all fields', () => {
      const options = { formState: { foo: true } };
      const { query, detectChanges } = renderComponent({
        options,
        fields: [
          {
            fieldGroup: [
              {
                key: 'push',
                type: FormlyOnPushComponent,
              },
              {
                key: 'test',
              },
            ],
          },
        ],
      });

      expect(query('.formState').nativeElement.textContent).toEqual(JSON.stringify({ foo: true }, null, 2));

      options.formState.foo = false;
      detectChanges();
      expect(query('.formState').nativeElement.textContent).toEqual(JSON.stringify({ foo: false }, null, 2));
    });
  });

  it('should check expression on submit', () => {
    const { fields, query, detectChanges } = renderComponent(
      {
        fields: [
          {
            key: 'name',
            type: 'input',
            expressions: { hide: 'field.options.parentForm.submitted' },
          },
        ],
      },
      { extras: { checkExpressionOn: 'modelChange' } },
    );

    expect(fields[0].hide).toBe(false);

    query('form').triggerEventHandler('submit', {});
    detectChanges();

    expect(fields[0].hide).toBe(true);
  });

  it('should keep in sync UI on checkExpressionChange', () => {
    const { form, query, fixture } = renderComponent(
      {
        fields: [
          {
            key: 'city',
            type: 'input',
            expressions: {
              'props.disabled': 'model.city === "***"',
            },
          },
        ],
      },
      { extras: { immutable: true } },
    );

    const input = query('input');
    input.triggerEventHandler('input', ɵCustomEvent({ value: '***' }));
    fixture.autoDetectChanges();

    const control = form.get('city');
    expect(control.disabled).toBe(true);
    expect(input.attributes.disabled).toEqual('disabled');
  });

  it('should keep disabled state of field group consistent after detect changes', () => {
    const {
      fields: [field],
      setInputs,
      detectChanges,
    } = renderComponent({
      fields: [
        {
          key: 'f1',
          fieldGroup: [
            { key: 's1', props: { disabled: true } },
            { key: 's2', props: { disabled: false } },
          ],
        },
      ],
    });

    expect(field.props.disabled).toEqual(false);
    expect(field.fieldGroup[0].props.disabled).toEqual(true);
    expect(field.fieldGroup[1].props.disabled).toEqual(false);

    setInputs({ model: {} });
    detectChanges();

    expect(field.props.disabled).toEqual(false);
    expect(field.fieldGroup[0].props.disabled).toEqual(true);
    expect(field.fieldGroup[1].props.disabled).toEqual(false);
  });

  it('should detect changes when building a child field', () => {
    const { form, fields, options, detectChanges } = renderComponent(
      { fields: [{ fieldGroup: [{ key: 'bar', type: 'input' }] }] },
      {
        template: `
          <form [formGroup]="form">
            <formly-form
              [model]="model"
              [fields]="fields"
              [options]="options"
              [form]="form"
              (modelChange)="modelChange($event)">
            </formly-form>
            <button type="submit" [disabled]="!form.valid">Submit</button>
          </form>
        `,
      },
    );

    fields[0].fieldGroup.push({ key: 'foo', type: 'input', props: { required: true } });
    options.build(fields[0]);
    // NG0100: ExpressionChangedAfterItHasBeenCheckedError: Expression has changed after it was checked. Previous value for 'disabled': 'false'. Current value: 'true'
    expect(detectChanges).not.toThrow(/ExpressionChangedAfterItHasBeenCheckedError/);
    expect(form.valid).toBe(false);
  });

  it('should update validity of all created nested FormGroup', () => {
    const { form, detectChanges } = renderComponent({
      fields: [
        {
          key: 'bar.foo.c1.c2.c3', // nested key + required causes bug
          props: {
            required: true,
          },
        },
      ],
    });

    detectChanges();
    expect(form.valid).toEqual(false);
  });

  it('should merge config when using provideFormlyConfig', async () => {
    TestBed.configureTestingModule({
      imports: [StandaloneAppComponent],
      providers: [
        provideFormlyCore({
          types: [{ name: 'input', component: FormlyFieldInput }],
        }),
      ],
    });

    const fixture = TestBed.createComponent(StandaloneAppComponent);
    fixture.detectChanges();
    expect(!!fixture.elementRef.nativeElement.querySelector('input')).toBe(true);
  });

  it('should not merge config when using provideFormlyCore', async () => {
    TestBed.configureTestingModule({
      imports: [StandaloneComponent],
      providers: [
        provideFormlyCore({
          types: [{ name: 'input', component: FormlyFieldInput }],
        }),
      ],
    });

    const fixture = TestBed.createComponent(StandaloneComponent);
    expect(fixture.componentInstance.config.getValidatorMessage('required')).toEqual('Required');
    expect(() => fixture.detectChanges()).toThrow(/The type "input" could not be found/);
  });
});

// reproduction for https://github.com/ngx-formly/ngx-formly/issues/4107

@Component({
  selector: 'formly-app-child',
  template: `
    <form [formGroup]="form">
      <formly-form [form]="form" [fields]="fields" [model]="model"></formly-form>
      <button type="submit" class="btn btn-default">Submit</button>
    </form>
  `,
  standalone: true,
  providers: [provideFormlyConfig([{ validationMessages: [{ name: 'required', message: 'Required' }] }])],
  imports: [FormsModule, ReactiveFormsModule, FormlyModule],
})
export class StandaloneChildComponent {
  form = new FormGroup({});
  model = {};
  fields: FormlyFieldConfig[] = [{ type: 'input' }];
}

@Component({
  selector: 'formly-app-root',
  template: `<formly-app-child />`,
  standalone: true,
  imports: [StandaloneChildComponent],
})
export class StandaloneAppComponent {}

@Component({
  selector: 'formly-app-standalone',
  template: `
    <form [formGroup]="form">
      <formly-form [form]="form" [fields]="fields" [model]="model"></formly-form>
      <button type="submit" class="btn btn-default">Submit</button>
    </form>
  `,
  providers: [provideFormlyCore([{ validationMessages: [{ name: 'required', message: 'Required' }] }])],
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, FormlyModule],
})
export class StandaloneComponent {
  form = new FormGroup({});
  model = {};
  fields: FormlyFieldConfig[] = [{ type: 'input' }];
  config = inject(FormlyConfig);
}

@Component({
  selector: 'formly-signal-model-host',
  template: `
    <p>{{ title() }}</p>
    <formly-form [form]="form" [fields]="fields" [model]="model"></formly-form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [FormlyModule],
})
export class SignalModelHostComponent {
  form = new FormGroup({});
  model = signal({ name: 'Consultants', address: { city: 'Leeds' } });
  title = computed(() => `${this.model().name} (${this.model().address.city})`);
  fields: FormlyFieldConfig[] = [
    { key: 'name', type: 'input' },
    { key: 'address', fieldGroup: [{ key: 'city', type: 'input' }] },
  ];
}

@Component({
  selector: 'formly-type-input',
  template: ` <input type="text" [formControl]="control" [formlyAttributes]="fieldConfig" /> `,
  standalone: true,
  imports: [ReactiveFormsModule, FormlyModule],
})
export class FormlyFieldInput extends FieldType<FieldTypeConfig> {
  // Explicitly typed getters bypass the complex base-class type traversal
  get control(): FormControl {
    return this.formControl as FormControl;
  }

  get fieldConfig() {
    return this.field;
  }
}
