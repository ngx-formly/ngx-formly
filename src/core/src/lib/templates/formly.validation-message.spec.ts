import { FormlyValueChangeEvent } from '@ngx-formly/core';
import { createFieldComponent } from '@ngx-formly/core/testing';
import {
  FormlyModule,
  FormlyFieldConfig,
  FormlyConfig,
  FormlyValidationMessage,
  FormlyValidationMessagesPipe,
  LegacyFormlyValidationMessage,
} from '../core';
import { defer, of, Subject } from 'rxjs';
import { delay, delayWhen } from 'rxjs/operators';
import { DebugElement } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { FormlyFieldConfigCache, FormlyFormOptionsCache } from '../models';

function validationMessageContent(query: (v: string) => DebugElement): string {
  return query('formly-validation-message').nativeElement.textContent;
}

const renderComponent = (field: FormlyFieldConfig) => {
  return createFieldComponent(field, {
    template: '<formly-validation-message [field]="field"></formly-validation-message>',
    imports: [
      FormlyModule.forChild({
        validationMessages: [
          { name: 'required', message: (err, field) => `${field.props.label} is required.` },
          { name: 'maxLength', message: 'Maximum Length Exceeded.' },
          { name: 'minLength', message: () => of('Minimum Length.') },
        ],
      }),
    ],
  });
};

describe('FormlyValidationMessage Component', () => {
  it.each([false, true])('refreshes a completed validation message with showAllErrors=%s', (showAllErrors) => {
    const control = new FormControl('a');
    const message = defer(() => of(`Too short: ${control.value}`));
    const { query, detectChanges } = renderComponent({
      key: 'title',
      formControl: control,
      defaultValue: 'a',
      props: { minLength: 3 },
      validation: { showAllErrors, messages: { minLength: () => message } },
    });
    expect(validationMessageContent(query)).toBe('Too short: a');

    control.setValue('ab');
    detectChanges();
    expect(validationMessageContent(query)).toBe('Too short: ab');
  });

  it.each([false, true])(
    'restarts a pending message after the control value changes with showAllErrors=%s',
    (showAllErrors) => {
      const control = new FormControl('a');
      const response = new Subject<void>();
      const message = defer(() => of(`Too short: ${control.value}`).pipe(delayWhen(() => response)));
      const { query, detectChanges } = renderComponent({
        key: 'title',
        formControl: control,
        defaultValue: 'a',
        props: { minLength: 3 },
        validation: { showAllErrors, messages: { minLength: () => message } },
      });
      expect(validationMessageContent(query)).toBe('');

      control.setValue('ab');
      response.next();
      detectChanges();
      expect(validationMessageContent(query)).toBe('Too short: ab');
    },
  );

  it.each([true, false])(
    'retains a translated message across props changes and rebuilds with showAllErrors=%s',
    (showAllErrors) => {
      const translation = new Subject<string>();
      const subscribe = vi.spyOn(translation, 'subscribe');
      let label = 'Title';
      const { field, query, detectChanges } = renderComponent({
        key: 'title',
        props: { required: true },
        expressions: { 'props.label': () => label },
        validation: { showAllErrors, messages: { required: () => translation } },
      });
      translation.next('Required');
      detectChanges();
      expect(validationMessageContent(query)).toBe('Required');
      subscribe.mockClear();

      label = 'City';
      field.options.checkExpressions(field);
      field.options.build();
      detectChanges();
      expect(validationMessageContent(query)).toBe('Required');
      expect(subscribe).not.toHaveBeenCalled();
      translation.next('Updated');
      detectChanges();
      expect(validationMessageContent(query)).toBe('Updated');
    },
  );

  it.each([false, true])('uses the latest label inline and in the summary with showAllErrors=%s', (showAllErrors) => {
    const response = new Subject<void>();
    let label = 'Title';
    const config: FormlyFieldConfig = {
      key: 'title',
      props: { required: true },
      expressions: { 'props.label': () => label },
      validation: { showAllErrors },
    };
    const message = defer(() => of(`${config.props.label} is required.`).pipe(delayWhen(() => response)));
    config.validation.messages = { required: () => message };
    const { query, detectChanges } = renderComponent(config);
    const summary = vi.fn();
    const subscription = new FormlyValidationMessagesPipe(TestBed.inject(FormlyConfig))
      .transform(config)
      .subscribe(summary);

    label = 'City';
    config.options.checkExpressions(config);
    expect(config.props.label).toBe('City');
    response.next();
    detectChanges();
    expect(validationMessageContent(query)).toBe('City is required.');
    expect(summary).toHaveBeenLastCalledWith([{ field: config, error: 'required', message: 'City is required.' }]);
    subscription.unsubscribe();
  });

  it.each([false, true])(
    'keeps an unrelated pending translation inline and in the summary with showAllErrors=%s',
    (showAllErrors) => {
      vi.useFakeTimers();
      const translate = vi.fn(() => of('Required').pipe(delay(30)));
      const message = defer(translate);
      let description = '';
      const { field, query, detectChanges } = renderComponent({
        key: 'name',
        props: { required: true },
        expressions: { 'props.description': () => description },
        validation: { showAllErrors, messages: { required: () => message } },
      });
      const summary = vi.fn();
      const subscription = new FormlyValidationMessagesPipe(TestBed.inject(FormlyConfig))
        .transform(field)
        .subscribe(summary);
      translate.mockClear();
      for (let step = 1; step <= 3; step++) {
        description = String(step);
        field.options.checkExpressions(field);
        vi.advanceTimersByTime(10);
      }
      detectChanges();
      expect(validationMessageContent(query)).toBe('Required');
      expect(summary).toHaveBeenLastCalledWith([{ field, error: 'required', message: 'Required' }]);
      expect(translate).not.toHaveBeenCalled();
      subscription.unsubscribe();
    },
  );

  it.each(['minLength', 'maxLength'])('keeps custom error messages separate from the built-in %s error', (name) => {
    const { field, query, detectChanges } = renderComponent({
      key: 'title',
      defaultValue: name === 'minLength' ? 'a' : 'abc',
      props: { [name]: 2 },
      validation: { messages: { [name.toLowerCase()]: 'Custom error' } },
    });
    expect(Object.keys(field.formControl.errors)).toEqual([name]);
    expect(validationMessageContent(query)).toBe(name === 'minLength' ? 'Minimum Length.' : 'Maximum Length Exceeded.');

    field.formControl.setErrors({ [name.toLowerCase()]: true });
    detectChanges();
    expect(validationMessageContent(query)).toBe('Custom error');
  });

  it('should refresh a contextual message after rebuilding an unchanged expression', () => {
    let text = 'Before';
    const message = () => text;
    const { field, query, detectChanges } = renderComponent({
      key: 'title',
      props: { required: true },
      expressions: { 'validation.messages.required': () => message },
    });
    expect(validationMessageContent(query)).toBe('Before');

    text = 'After';
    field.options.build();
    detectChanges();
    expect(validationMessageContent(query)).toBe('After');
  });

  it('should not display message error when form is valid', () => {
    const { query } = renderComponent({ key: 'title' });

    expect(validationMessageContent(query)).toEqual('');
  });

  describe('display message error when form is invalid', () => {
    it('with a string validation message', () => {
      const { query } = renderComponent({
        key: 'title',
        defaultValue: '1234567',
        props: { maxLength: 3 },
      });
      expect(validationMessageContent(query)).toEqual('Maximum Length Exceeded.');
    });

    it('with a function validation message', () => {
      const { query, detectChanges } = renderComponent({
        key: 'title',
        props: {
          required: true,
          label: 'Title',
        },
      });
      detectChanges();
      expect(validationMessageContent(query)).toEqual('Title is required.');
    });

    it('with an observable validation message', () => {
      const { query, detectChanges } = renderComponent({
        key: 'title',
        defaultValue: '1',
        props: { minLength: 5 },
      });
      detectChanges();
      expect(validationMessageContent(query)).toEqual('Minimum Length.');
    });

    it.each([() => false, 'false'])('with a `validator.message` property and expression %p', (expression) => {
      const { query } = renderComponent({
        key: 'title',
        validators: {
          required: {
            expression,
            message: 'Custom error message.',
          },
        },
      });

      expect(validationMessageContent(query)).toEqual('Custom error message.');
    });

    it('should handle expressions changes', () => {
      const { query } = renderComponent({
        key: 'title',
        validators: {
          required: {
            expression: () => false,
            message: 'Custom error message.',
          },
        },
      });

      expect(validationMessageContent(query)).toEqual('Custom error message.');
    });

    it('should handle expressions changes', () => {
      const { query, field, detectChanges } = renderComponent({
        key: 'title',
        options: { fieldChanges: new Subject<FormlyValueChangeEvent>() },
        validators: {
          required: {
            expression: () => false,
            message: 'Custom error message.',
          },
        },
      });

      // without emit expressionChanges
      field.validation.messages.required = 'edited required message';
      detectChanges();
      expect(validationMessageContent(query)).not.toMatch(/edited required message/);

      // emit expressionChanges from a different field
      field.options.fieldChanges.next({
        type: 'expressionChanges',
        property: 'validation.messages.required',
        field: field.parent,
        value: 'edit required message',
      });
      expect(validationMessageContent(query)).not.toMatch(/edited required message/);

      // emit expressionChanges from component field
      field.options.fieldChanges.next({
        type: 'expressionChanges',
        property: 'validation.messages.required',
        field: field,
        value: 'edit required message',
      });
      expect(validationMessageContent(query)).not.toMatch(/edited required message/);
    });
  });
});

describe.each([FormlyValidationMessage, LegacyFormlyValidationMessage])('%s compatibility', (MessageComponent) => {
  it('keeps the getter and stream limited to the first error by default', () => {
    const config = new FormlyConfig();
    config.addValidatorMessage('required', 'Required');
    const component = new MessageComponent(config);
    component.field = { formControl: new FormControl() };
    component.field.formControl.setErrors({ required: true, other: { message: 'Other' } });
    expect(component.errorMessage).toBe('Required');
    component.ngOnChanges();
    const next = vi.fn();
    const subscription = component.errorMessage$.subscribe(next);
    expect(next).toHaveBeenLastCalledWith('Required');

    component.field.formControl.setErrors({ missing: true, required: true });
    expect(component.errorMessage).toBeUndefined();
    expect(next).toHaveBeenLastCalledWith(undefined);
    component.field.formControl.setErrors({ forwarded: { errorPath: 'child' }, required: true });
    expect(component.errorMessage).toBeUndefined();
    expect(next).toHaveBeenLastCalledWith(undefined);
    subscription.unsubscribe();
  });

  it('refreshes the message on a canonical validator expression event', () => {
    const config = new FormlyConfig();
    config.addValidatorMessage('minLength', (_, field) => `${field.props.label}: minimum ${field.props.minLength}`);
    config.addValidatorMessage('minlength', 'Custom validator');
    const component = new MessageComponent(config);
    const fieldChanges = new Subject<FormlyValueChangeEvent>();
    const field = { formControl: new FormControl(), props: { label: 'Name', minLength: 2 }, options: { fieldChanges } };
    component.field = field;
    field.formControl.setErrors({ minLength: true });
    component.ngOnChanges();
    const next = vi.fn();
    const subscription = component.errorMessage$.subscribe(next);
    expect(next).toHaveBeenLastCalledWith('Name: minimum 2');

    field.props.minLength = 3;
    fieldChanges.next({ field, type: 'expressionChanges', property: 'props.minLength', value: 3 });
    expect(next).toHaveBeenLastCalledWith('Name: minimum 3');

    field.props.label = 'City';
    fieldChanges.next({ field: {}, type: 'expressionChanges', property: 'props.label', value: 'City' });
    expect(next).toHaveBeenCalledTimes(2);
    fieldChanges.next({ field, type: 'expressionChanges', property: 'props.label', value: 'City' });
    expect(next).toHaveBeenLastCalledWith('City: minimum 3');
    subscription.unsubscribe();
  });

  it('preserves observable getter values used by custom wrappers', () => {
    const config = new FormlyConfig();
    const translation = new Subject<string>();
    config.addValidatorMessage('required', () => translation);
    const component = new MessageComponent(config);
    component.field = { formControl: new FormControl() };
    component.field.formControl.setErrors({ required: true });

    expect(component.errorMessage).toBe(translation);
  });
});

describe.each([
  { name: 'standalone', MessageComponent: FormlyValidationMessage },
  { name: 'NgModule', MessageComponent: LegacyFormlyValidationMessage },
])('$name multiple messages', ({ MessageComponent }) => {
  function renderMessages(showAllErrors?: boolean) {
    TestBed.configureTestingModule({
      imports: [FormlyModule.forRoot()],
    });
    TestBed.inject(FormlyConfig).addValidatorMessage('first', 'First error.');
    const fixture = TestBed.createComponent(MessageComponent);
    const field: FormlyFieldConfigCache = {
      formControl: new FormControl(),
      validation: { showAllErrors },
      options: { fieldChanges: new Subject() },
    };
    field.formControl.setErrors({ first: true, second: { message: 'Second error.' } });
    fixture.componentRef.setInput('field', field);
    fixture.detectChanges();
    return { fixture, field, content: () => fixture.nativeElement.textContent };
  }

  it.each([undefined, false])('keeps first-error behavior when showAllErrors is %p', (showAllErrors) => {
    const { fixture, field, content } = renderMessages(showAllErrors);
    expect(content()).toBe('First error.');
    expect(fixture.nativeElement.style.whiteSpace).toBe('');

    for (const errors of [
      { missing: true, first: true },
      { forwarded: { errorPath: 'child' }, first: true },
    ]) {
      field.formControl.setErrors(errors);
      fixture.detectChanges();
      expect(content()).toBe('');
      expect(fixture.componentInstance.errorMessage).toBeUndefined();
    }
  });

  it('renders all messages on separate lines and updates as errors clear', () => {
    const { fixture, field, content } = renderMessages(true);
    expect(content()).toBe('First error.\nSecond error.');
    expect(fixture.nativeElement.style.whiteSpace).toBe('pre-line');

    field.formControl.setErrors({ second: { message: 'Second error.' } });
    fixture.detectChanges();
    expect(content()).toBe('Second error.');
    field.formControl.setErrors(null);
    fixture.detectChanges();
    expect(content()).toBe('');
  });

  it('switches to the current control and stops listening to the previous control', () => {
    const { fixture, field, content } = renderMessages();
    const previous = field.formControl;

    field.formControl = null;
    fixture.detectChanges();
    expect(content()).toBe('');

    const control = new FormControl();
    control.setErrors({ second: { message: 'Replacement error.' } });
    field.formControl = control;
    fixture.detectChanges();
    expect(content()).toBe('Replacement error.');

    field.validation.messages = { second: 'Updated error.' };
    previous.setErrors(null);
    fixture.detectChanges();
    expect(content()).toBe('Replacement error.');

    control.setErrors({ second: true });
    fixture.detectChanges();
    expect(content()).toBe('Updated error.');
    control.setErrors(null);
    fixture.detectChanges();
    expect(content()).toBe('');
  });

  it('skips unmapped, empty, inherited, and forwarded errors without suppressing later messages', () => {
    const { fixture, field, content } = renderMessages(true);
    field.validation.messages = { empty: () => '' };
    const errors = Object.assign(Object.create({ inherited: { message: 'Inherited' } }), {
      missing: true,
      empty: true,
      forwarded: { errorPath: 'child', message: 'Forwarded' },
      first: true,
      second: { message: 'Second error.' },
    });
    field.formControl.setErrors(errors);
    fixture.detectChanges();
    expect(content()).toBe('First error.\nSecond error.');
  });

  it('keeps message precedence and supplies the error and field to message functions', () => {
    const { fixture, field, content } = renderMessages(true);
    const error = { message: 'Error object' };
    const message = vi.fn(() => 'Async validator');
    field.validation.messages = { first: 'Field' };
    field.validators = { first: { message: 'Validator' } };
    field.asyncValidators = { first: { message } };
    field.formControl.setErrors({ first: error, second: { message: 'Second error.' } });
    fixture.detectChanges();
    expect(message).toHaveBeenCalledTimes(1);
    expect(message).toHaveBeenCalledWith(error, field);
    expect(content()).toBe('Async validator\nSecond error.');

    delete field.asyncValidators.first;
    field.formControl.setErrors({ first: error });
    fixture.detectChanges();
    expect(content()).toBe('Validator');
    delete field.validators.first;
    field.formControl.setErrors({ first: error });
    fixture.detectChanges();
    expect(content()).toBe('Field');
    delete field.validation.messages.first;
    field.formControl.setErrors({ first: error });
    fixture.detectChanges();
    expect(content()).toBe('Error object');
  });

  it('shows available messages while translations are pending and releases obsolete subscriptions', () => {
    const { fixture, field, content } = renderMessages(true);
    const translation = new Subject<string>();
    field.validation.messages = { first: () => translation, second: () => of('Second error.') };
    field.formControl.setErrors({ first: true, second: true });
    fixture.detectChanges();
    expect(content()).toBe('Second error.');

    translation.next('Translated first.');
    fixture.detectChanges();
    expect(content()).toBe('Translated first.\nSecond error.');
    translation.next('Updated first.');
    fixture.detectChanges();
    expect(content()).toBe('Updated first.\nSecond error.');

    field.formControl.setErrors({ second: true });
    fixture.detectChanges();
    expect(content()).toBe('Second error.');
    expect(translation.observers).toHaveLength(0);
    field.formControl.setErrors({ first: true });
    expect(translation.observers).toHaveLength(1);
    expect((field.options as FormlyFormOptionsCache)._afterBuild.size).toBe(1);
    fixture.destroy();
    expect(translation.observers).toHaveLength(0);
    expect((field.options as FormlyFormOptionsCache)._afterBuild.size).toBe(0);
  });

  it('retains a hot translation while a sibling message changes on rebuild', () => {
    const { fixture, field, content } = renderMessages(true);
    const translation = new Subject<string>();
    const subscribe = vi.spyOn(translation, 'subscribe');
    let second = 'Second';
    field.validation.messages = { first: () => translation, second: () => of(second) };
    field.formControl.setErrors({ first: true, second: true });
    translation.next('First');
    fixture.detectChanges();
    expect(content()).toBe('First\nSecond');

    second = 'Updated';
    field.options._afterBuild.forEach((afterBuild) => afterBuild());
    fixture.detectChanges();
    expect(content()).toBe('First\nUpdated');
    expect(subscribe).toHaveBeenCalledOnce();
    fixture.destroy();
    expect(translation.observers).toHaveLength(0);
  });

  it('updates the mode through expressions without replacing the field', () => {
    const { fixture, field, content } = renderMessages();
    for (const showAllErrors of [true, false]) {
      field.validation.showAllErrors = showAllErrors;
      field.options.fieldChanges.next({
        field,
        type: 'expressionChanges',
        property: 'validation.showAllErrors',
        value: showAllErrors,
      });
      fixture.detectChanges();
      expect(content()).toBe(showAllErrors ? 'First error.\nSecond error.' : 'First error.');
      expect(fixture.nativeElement.style.whiteSpace).toBe(showAllErrors ? 'pre-line' : '');
    }
  });
});
