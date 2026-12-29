import { describe, expect, it } from 'vitest';
import { FormControlDirective } from '@angular/forms';
import { FormlyFieldConfig } from '@ngx-formly/core';
import { createFieldComponent, ɵCustomEvent } from '@ngx-formly/core/testing';
import { FormlyRadioModule } from '@ngx-formly/optimus-ui/radio';

const renderComponent = (field: FormlyFieldConfig) => {
  return createFieldComponent(field, {
    imports: [FormlyRadioModule],
  });
};

describe('ui-optimus-ui: Radio Type', () => {
  it('should render radio type', () => {
    const { query, queryAll } = renderComponent({
      key: 'name',
      type: 'radio',
      props: {
        options: [
          { value: 1, label: 'label 1' },
          { value: 2, label: 'label 2' },
          { value: 3, label: 'label 3' },
        ],
      },
    });

    expect(query('formly-wrapper-optimus-ui-form-field')).not.toBeNull();
    expect(queryAll('p-radiobutton')).toHaveLength(3);
  });

  it('should add "ng-invalid" class on invalid', () => {
    const { query } = renderComponent({
      key: 'name',
      type: 'radio',
      validation: { show: true },
      props: {
        options: [{ value: 1, label: 'label 1' }],
        required: true,
      },
    });

    expect(query('p-radiobutton').classes['ng-invalid']).toBe(true);
  });

  it('should bind control value on change', () => {
    const { query, field, detectChanges } = renderComponent({
      key: 'name',
      type: 'radio',
      props: {
        options: [
          { value: 1, label: 'label 1' },
          { value: 2, label: 'label 2' },
        ],
      },
    });

    query('input[type="radio"]').triggerEventHandler('change', ɵCustomEvent());
    detectChanges();
    expect(field.formControl.value).toEqual(1);
  });

  it('should reuse the disabled option control across change detections', () => {
    const { field, queryAll, detectChanges } = renderComponent({
      key: 'name',
      type: 'radio',
      props: {
        options: [
          { value: 1, label: 'label 1' },
          { value: 2, label: 'label 2', disabled: true },
        ],
      },
    });
    const disabledRadio = () => queryAll('input[type="radio"]')[1];
    const boundControl = () => queryAll('p-radiobutton')[1].injector.get(FormControlDirective).form;
    const control = boundControl();

    field.formControl.setValue(2);
    detectChanges();
    expect(boundControl()).toBe(control);
    expect(disabledRadio().nativeElement.checked).toBe(true);
    expect(disabledRadio().nativeElement.disabled).toBe(true);

    field.formControl.setValue(1);
    detectChanges();
    expect(disabledRadio().nativeElement.checked).toBe(false);
  });

  it.each([true, false])('should update the checked option when values change in place (disabled: %s)', (disabled) => {
    const options = [
      { value: 1, label: 'label 1', disabled },
      { value: 2, label: 'label 2', disabled },
    ];
    const { field, queryAll, detectChanges } = renderComponent({
      key: 'name',
      type: 'radio',
      defaultValue: 1,
      props: { options, mapProp: (option) => option },
    });
    const inputs = () => queryAll('input[type="radio"]').map(({ nativeElement }) => nativeElement);
    const initial = inputs();
    expect(initial.map(({ checked }) => checked)).toEqual([true, false]);

    options[0].value = 2;
    options[1].value = 1;
    field.options.build();
    detectChanges();
    expect(inputs()[0]).toBe(initial[0]);
    expect(inputs().map(({ checked }) => checked)).toEqual([false, true]);
  });
});
