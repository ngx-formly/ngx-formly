import { Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { SignalFormControl } from '@angular/forms/signals/compat';
import { FormlyFieldConfig } from '@ngx-formly/core';
import { clearControl, registerControl, unregisterControl } from './utils';
import { FormlySignalFormControl } from './signal-form-control';

describe('registerControl', () => {
  it('FormArray', () => {
    const field = {
      key: '0',
      formControl: new FormControl(),
      form: new FormArray([]),
      parent: {
        model: {},
      },
    };

    registerControl(field);
    expect(field.formControl.parent).not.toBeNull();
    expect(field.form.controls).toHaveLength(1);
    expect(field.form.get('0')).toEqual(field.formControl);
  });

  it('FormGroup', () => {
    const field = {
      key: '0',
      formControl: new FormControl(),
      form: new FormGroup({}),
      parent: {
        model: {},
      },
    };

    registerControl(field);
    expect(field.form.get('0')).toEqual(field.formControl);
    expect(field.formControl.parent).not.toBeNull();
  });

  it('FormGroup with nested field key', () => {
    const field = {
      key: 'test.0',
      formControl: new FormControl(),
      form: new FormGroup({ test: new FormGroup({}) }),
      parent: {
        model: {},
      },
    };

    registerControl(field);
    expect(field.form.get('test.0')).toEqual(field.formControl);
    expect(field.formControl.parent).not.toBeNull();
  });

  it('FormGroup with field array key', () => {
    const field = {
      key: ['test.0', '111'],
      formControl: new FormControl(),
      form: new FormGroup({}),
    };

    registerControl(field);
    expect(field.formControl.parent).not.toBeNull();
  });

  it('should keep disabled state in sync with "props.disabled"', () => {
    const field: FormlyFieldConfig = {
      key: 'test',
      props: { disabled: false },
      parent: {},
    };

    registerControl(field, new FormControl());
    field.props.disabled = true;
    expect(field.formControl.disabled).toBe(true);

    field.props.disabled = false;
    expect(field.formControl.disabled).toBe(false);

    field.formControl.disable();
    expect(field.props.disabled).toBe(true);

    field.formControl.enable();
    expect(field.props.disabled).toBe(false);
  });

  it.each([false, true])(
    'should stop syncing "props.disabled" from a detached control with signalForms=%s',
    (signalForms) => {
      const field: FormlyFieldConfig = { key: 'test', props: { disabled: false }, parent: {} };
      const control = signalForms
        ? new FormlySignalFormControl('', false, () => {}, TestBed.inject(Injector))
        : new FormControl('');
      registerControl(field, control);

      field.formControl = null;
      control.disable();
      TestBed.tick();

      expect(field.props.disabled).toBe(false);
    },
  );

  it('should replace existing control with the field one', () => {
    const field = {
      key: '0',
      formControl: new FormControl(),
      form: new FormArray([new FormControl()]),
      parent: {
        model: {},
      },
    };

    registerControl(field);
    expect(field.form.get('0')).toEqual(field.formControl);
  });

  it('should take account of model changes', () => {
    const field = {
      key: '0',
      formControl: new FormControl(),
      form: new FormGroup({}),
      parent: {
        model: { '0': 'test' },
      },
    };

    registerControl(field);
    expect(field.formControl.value).toEqual('test');
  });

  describe('emit event', () => {
    it('should not emit valueChanges on register by default', () => {
      const form = new FormGroup({});
      const field = {
        key: 'foo',
        form,
        formControl: new FormControl(),
        parent: { model: {} },
      };

      const spy = vi.fn();
      const subscription = form.valueChanges.subscribe(spy);

      registerControl(field);

      expect(spy).not.toHaveBeenCalled();
      subscription.unsubscribe();
    });

    it('should emit valueChanges on register', () => {
      const form = new FormGroup({});
      const field = {
        key: 'foo',
        form,
        formControl: new FormControl(),
        parent: { model: {} },
      };

      const spy = vi.fn();
      const subscription = form.valueChanges.subscribe(spy);

      registerControl(field, null, true);

      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith({ foo: null });
      subscription.unsubscribe();
    });

    it('should emit valueChanges when FormControl value changes', () => {
      const field = {
        key: 'foo',
        form: new FormGroup({}),
        formControl: new FormControl(),
        parent: { model: { foo: 'test' } },
      };

      const spy = vi.fn();
      const subscription = field.formControl.valueChanges.subscribe(spy);

      registerControl(field);

      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith('test');
      subscription.unsubscribe();
    });
  });
});

describe('unregisterControl', () => {
  it('FormArray', () => {
    const field = { key: '0', formControl: new FormControl() };
    const parent = new FormArray([new FormControl(), field.formControl]);

    unregisterControl(field);
    expect(field.formControl.parent).toBeNull();
    expect(parent.controls).toHaveLength(1);
    expect(parent.controls[0]).not.toEqual(field.formControl);
  });

  it('FormGroup', () => {
    const field = { key: '0', formControl: new FormControl() };
    const parent = new FormGroup({ '0': field.formControl });

    unregisterControl(field);
    expect(parent.get('0')).toBeNull();
    expect(field.formControl.parent).toBeNull();
  });

  it('FormGroup control != field control', () => {
    const field = { key: '0', formControl: new FormControl() };
    const parent = new FormGroup({ '0': new FormControl() });

    unregisterControl(field);
    expect(parent.get('0')).not.toBeNull();
  });

  it('FormGroup with nested field key', () => {
    const field = { key: 'test.0', formControl: new FormControl() };
    const parent = new FormGroup({ test: new FormGroup({ '0': field.formControl }) });

    unregisterControl(field);
    expect(parent.get('test.0')).toBeNull();
    expect(field.formControl.parent).toBeNull();
  });
});

describe('clearControl', () => {
  it('should clear child validation silently and preserve errors set on the parent', () => {
    const name = new FormControl('', Validators.required);
    const form = new FormGroup({ name });
    form.setErrors({ server: true });
    const onEvent = vi.fn();
    form.events.subscribe(onEvent);
    name.events.subscribe(onEvent);

    clearControl(form);

    expect(name.errors).toBeNull();
    expect(form.errors).toEqual({ server: true });
    expect(onEvent).not.toHaveBeenCalled();
  });

  it('should not call the imperative validator setters on a SignalFormControl', () => {
    const name = TestBed.runInInjectionContext(() => new SignalFormControl(''));
    const form = new FormGroup({ name, age: new FormControl(25, Validators.required) });

    // Would throw NG01920 if setValidators/setAsyncValidators were called on `name`.
    clearControl(form as any);

    expect(form.get('age').validator).toBeNull();
  });
});
