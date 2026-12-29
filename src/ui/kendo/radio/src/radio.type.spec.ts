import { FormControlDirective } from '@angular/forms';
import { FormlyFieldConfig } from '@ngx-formly/core';
import { createFieldComponent, ɵCustomEvent } from '@ngx-formly/core/testing';
import { FormlyRadioModule } from '@ngx-formly/kendo/radio';

const renderComponent = (field: FormlyFieldConfig) => {
  return createFieldComponent(field, {
    imports: [FormlyRadioModule],
  });
};

describe('ui-kendo: Radio Type', () => {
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

    expect(query('formly-wrapper-kendo-form-field')).not.toBeNull();
    expect(queryAll('input[type="radio"]')).toHaveLength(3);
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

    expect(query('input[type="radio"]').classes['ng-invalid']).toBe(true);
  });

  it('should bind control value on change', () => {
    const changeSpy = vi.fn();
    const { query, field, detectChanges } = renderComponent({
      key: 'name',
      type: 'radio',
      props: {
        change: changeSpy,
        options: [{ value: 1, label: 'label 1' }],
      },
    });

    query('input[type="radio"]').triggerEventHandler('change', ɵCustomEvent());
    detectChanges();
    expect(field.formControl.value).toEqual(1);
    expect(changeSpy).toHaveBeenCalledTimes(1);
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
    const control = disabledRadio().injector.get(FormControlDirective).form;

    field.formControl.setValue(2);
    detectChanges();
    expect(disabledRadio().injector.get(FormControlDirective).form).toBe(control);
    expect(disabledRadio().nativeElement.checked).toBe(true);
    expect(disabledRadio().nativeElement.disabled).toBe(true);

    field.formControl.setValue(1);
    detectChanges();
    expect(disabledRadio().nativeElement.checked).toBe(false);
  });

  it.each(['submit', 'blur'] as const)('should restore a disabled choice on reset with updateOn "%s"', (updateOn) => {
    const { field, queryAll, detectChanges } = renderComponent({
      key: 'name',
      type: 'radio',
      defaultValue: 1,
      modelOptions: { updateOn },
      props: {
        options: [
          { value: 1, label: 'label 1', disabled: true },
          { value: 2, label: 'label 2' },
          { value: 3, label: 'label 3' },
        ],
      },
    });
    const checked = () => queryAll('input[type="radio"]').map(({ nativeElement }) => nativeElement.checked);
    expect(checked()).toEqual([true, false, false]);

    queryAll('input[type="radio"]')[2].nativeElement.click();
    detectChanges();
    expect(field.formControl.value).toBe(1);
    expect(checked()).toEqual([false, false, true]);

    field.options.resetModel();
    detectChanges();
    expect(field.formControl.value).toBe(1);
    expect(checked()).toEqual([true, false, false]);
  });
});
