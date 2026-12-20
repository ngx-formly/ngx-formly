import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FieldType, FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlyFieldSelectProps, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { HlmLabel } from '@spartan-ng/helm/label';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { FormlySpartanFocus } from './formly-spartan-focus';

interface MultiCheckboxProps extends FormlySpartanFieldProps, FormlyFieldSelectProps {}

@Component({
  selector: 'formly-spartan-multicheckbox',
  imports: [
    AsyncPipe,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmCheckbox,
    HlmLabel,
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
      [formlySpartanFocus]="field"
      (focusout)="onFocusOut($event)"
    >
      @for (option of props.options | formlySelectOptions: field | async; track $index) {
        <div class="flex items-center gap-2">
          <hlm-checkbox
            [inputId]="id + '_' + $index"
            [checked]="isChecked(option.value)"
            [disabled]="formControl.disabled || !!option.disabled"
            [forceInvalid]="showError"
            (checkedChange)="onChange(option.value, $event)"
          />
          <label hlmLabel [for]="id + '_' + $index">{{ option.label }}</label>
        </div>
      }
    </div>
  `,
})
export class FormlySpartanMultiCheckbox extends FieldType<FieldTypeConfig<MultiCheckboxProps>> {
  protected isChecked(value: any): boolean {
    const current = this.formControl.value;
    return this.props.type === 'array' ? !!current?.includes(value) : !!current?.[value];
  }

  protected onChange(value: any, checked: boolean): void {
    const current = this.formControl.value;
    this.formControl.markAsDirty();
    if (this.props.type === 'array') {
      const others = (current ?? []).filter((selected: unknown) => selected !== value);
      this.formControl.setValue(checked ? [...others, value] : others);
    } else {
      this.formControl.setValue({ ...current, [value]: checked });
    }
    this.formControl.markAsTouched();
    this.props.change?.(this.field, this.formControl.value);
  }

  /** No control value accessor marks the control as touched here, so do it when focus leaves the group. */
  protected onFocusOut(event: FocusEvent): void {
    const group = event.currentTarget as HTMLElement;
    if (!group.contains(event.relatedTarget as Node | null)) this.formControl.markAsTouched();
  }
}
