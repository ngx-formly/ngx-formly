import { describe, expect, it } from 'vitest';
import { ReactiveFormsModule } from '@angular/forms';
import { FormlyFieldConfig } from '@ngx-formly/core';
import { createComponent, createFieldComponent, ɵCustomEvent } from '@ngx-formly/core/testing';
import { FormlyRadioModule } from '@ngx-formly/optimus-ui/radio';

const renderComponent = (field: FormlyFieldConfig) => {
  return createFieldComponent(field, {
    imports: [FormlyRadioModule],
  });
};

describe('ui-optimus-ui: Radio Type', () => {
  it('keeps focus on the source choice when mapped radios rebuild and reorder', () => {
    const options = [
      { id: 1, name: 'One' },
      { id: 1, name: 'Other' },
    ];
    const field: FormlyFieldConfig = {
      key: 'choice',
      type: 'radio',
      props: { options, mapProp: (option) => ({ value: option.id, label: option.name }) },
    };
    const { queryAll, detectChanges } = createComponent({
      template: '<formly-form [fields]="fields"></formly-form>',
      inputs: { fields: [field] },
      imports: [FormlyRadioModule],
    });
    const inputs = () => queryAll<HTMLInputElement>('input[type="radio"]').map(({ nativeElement }) => nativeElement);
    const first = inputs()[0];
    first.focus();
    expect(document.activeElement).toBe(first);

    field.options.build();
    detectChanges();
    expect(inputs()[0]).toBe(first);
    expect(document.activeElement).toBe(first);

    options.reverse();
    field.options.build();
    detectChanges();
    expect(inputs()[1]).toBe(first);
    expect(document.activeElement).toBe(first);
  });

  it('updates the checked radio when mapProp swaps values without reordering the choices', () => {
    let values = [1, 2];
    const { field, queryAll, detectChanges } = renderComponent({
      key: 'choice',
      type: 'radio',
      model: { choice: 1 },
      props: {
        options: [{ index: 0 }, { index: 1 }],
        mapProp: ({ index }) => ({ value: values[index], label: String(index) }),
      },
    });
    const inputs = queryAll<HTMLInputElement>('input[type="radio"]').map(({ nativeElement }) => nativeElement);
    expect(inputs.map((input) => input.checked)).toEqual([true, false]);

    values = [2, 1];
    field.options.build();
    detectChanges();

    expect(inputs.map((input) => input.checked)).toEqual([false, true]);
    expect(inputs.map((input) => input.getAttribute('aria-checked'))).toEqual(['false', 'true']);
    expect(field.formControl.value).toBe(1);
  });

  it('re-enables a mapped choice with legacy disabled-state handling', () => {
    let disabled = true;
    const { field, query, detectChanges } = createFieldComponent(
      {
        key: 'choice',
        type: 'radio',
        props: {
          options: [{ id: 1 }],
          mapProp: ({ id }) => ({ value: id, label: 'One', disabled }),
        },
      },
      {
        imports: [
          FormlyRadioModule,
          ReactiveFormsModule.withConfig({ callSetDisabledState: 'whenDisabledForLegacyCode' }),
        ],
      },
    );
    const input = query<HTMLInputElement>('input[type="radio"]').nativeElement;
    expect(input.disabled).toBe(true);

    disabled = false;
    field.options.build();
    detectChanges();

    expect(input.disabled).toBe(false);
    input.click();
    detectChanges();
    expect(field.formControl.value).toBe(1);
  });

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
});
