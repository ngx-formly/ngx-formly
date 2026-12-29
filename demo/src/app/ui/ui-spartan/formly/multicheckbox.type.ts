import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject } from '@angular/core';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlyFieldSelectProps, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { HlmFieldLabel } from '@spartan-ng/helm/field';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { FormlySpartanFieldType } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { flattenOptions } from './formly-spartan-options';

/** With `type: 'array'` the model is a list of the selected values, otherwise an object with a boolean per value. */
export interface FormlySpartanMulticheckboxProps extends FormlySpartanFieldProps, FormlyFieldSelectProps {}

@Component({
  selector: 'formly-spartan-multicheckbox',
  imports: [
    AsyncPipe,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmCheckbox,
    HlmFieldLabel,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      role="group"
      class="grid gap-3"
      [id]="id"
      [attr.aria-labelledby]="props.label && !props.hideLabel ? id + '-label' : null"
      [formlyAttributes]="field"
      [formlySpartanAttributes]="field"
      optionGroup
      [formlySpartanFocus]="field"
      (focusLeft)="formControl.markAsTouched()"
    >
      @for (option of flattenOptions(props.options | formlySelectOptions: field | async); track $index) {
        <div class="flex items-center gap-3">
          <hlm-checkbox
            [inputId]="id + '_' + $index"
            [checked]="isChecked(option.value)"
            [disabled]="formControl.disabled || !!option.disabled"
            [forceInvalid]="spartanInvalid()"
            (checkedChange)="toggle(option.value, $event)"
          />
          <label hlmFieldLabel class="font-normal" [for]="id + '_' + $index">{{ option.label }}</label>
        </div>
      }
    </div>
  `,
})
export class FormlySpartanMulticheckbox extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanMulticheckboxProps>
> {
  override defaultOptions = {
    props: { descriptionFirst: true, labelClass: 'gap-1 text-foreground' },
  };

  protected readonly flattenOptions = flattenOptions;

  private readonly changeDetector = inject(ChangeDetectorRef);
  /** What the user just picked, until the form control has it. */
  private picked?: Pick<FieldTypeConfig['formControl'], 'value'>;

  protected isChecked(optionValue: any): boolean {
    const { value } = this.picked ?? this.formControl;
    return this.props.type === 'array' ? Array.isArray(value) && value.includes(optionValue) : !!value?.[optionValue];
  }

  protected toggle(optionValue: any, checked: boolean): void {
    const { value } = this.formControl;
    if (this.props.type === 'array') {
      const others = (Array.isArray(value) ? value : []).filter((v) => v !== optionValue);
      this.picked = { value: checked ? [...others, optionValue] : others };
    } else {
      this.picked = { value: { ...value, [optionValue]: checked } };
    }
    // The app can replace the value while the form control updates. helm sees that only if it had the picked one.
    this.changeDetector.detectChanges();
    const next = this.picked.value;
    this.picked = undefined;
    this.formControl.setValue(next);
    // No ControlValueAccessor is bound to the control, so report the interaction here.
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    this.props.change?.(this.field, this.formControl.value);
  }
}
