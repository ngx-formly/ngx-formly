import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FieldType, FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import {
  FormlyFieldSelectProps,
  FormlySelectOption,
  FormlySelectOptionsPipe,
} from '@ngx-formly/core/select';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { HlmFieldLabel } from '@spartan-ng/helm/field';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { FormlySpartanFocus } from './formly-spartan-focus';

interface MultiCheckboxProps
  extends FormlySpartanFieldProps, FormlyFieldSelectProps {}

@Component({
  selector: 'app-formly-spartan-multicheckbox',
  imports: [
    AsyncPipe,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmCheckbox,
    HlmFieldLabel,
  ],
  template: `
    <div
      role="group"
      class="grid gap-3"
      [attr.aria-labelledby]="
        props.label && !props.hideLabel ? id + '-label' : null
      "
      [formlyAttributes]="field"
      [appFormlySpartanFocus]="field"
      [appFormlySpartanAttributes]="field"
      (focusout)="onFocusOut($event)"
    >
      @for (
        option of props.options | formlySelectOptions: field | async;
        track $index
      ) {
        <div class="flex items-center gap-3">
          <hlm-checkbox
            [inputId]="id + '_' + $index"
            [checked]="isChecked(option)"
            [disabled]="formControl.disabled || !!option.disabled"
            [forceInvalid]="showError"
            (checkedChange)="onChange(option, $event)"
          />
          <label hlmFieldLabel class="font-normal" [for]="id + '_' + $index">{{
            option.label
          }}</label>
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlySpartanMultiCheckbox extends FieldType<
  FieldTypeConfig<MultiCheckboxProps>
> {
  override defaultOptions = { props: { descriptionFirst: true } };

  protected isChecked({ value }: FormlySelectOption): boolean {
    const selected = this.formControl.value;
    return this.props.type === 'array'
      ? !!selected?.includes(value)
      : !!selected?.[value];
  }

  protected onChange({ value }: FormlySelectOption, checked: boolean): void {
    const selected = this.formControl.value;
    let next: unknown;
    if (this.props.type === 'array') {
      const others = (selected ?? []).filter((v: unknown) => v !== value);
      next = checked ? [...others, value] : others;
    } else {
      next = { ...selected, [value]: checked };
    }
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    this.formControl.setValue(next);
    this.props.change?.(this.field, next);
  }

  protected onFocusOut(event: FocusEvent): void {
    const group = event.currentTarget as HTMLElement;
    if (!group.contains(event.relatedTarget as Node)) {
      this.formControl.markAsTouched();
    }
  }
}
