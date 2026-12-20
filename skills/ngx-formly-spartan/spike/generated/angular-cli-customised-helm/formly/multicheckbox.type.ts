import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmCheckbox } from '@acme/ui/checkbox';
import { HlmFieldGroup, HlmFieldLabel } from '@acme/ui/field';
import { FieldType, FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlyFieldSelectProps, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { FormlySpartanFocus } from './formly-spartan-focus';

@Component({
  selector: 'formly-spartan-multicheckbox',
  imports: [
    AsyncPipe,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmCheckbox,
    HlmFieldGroup,
    HlmFieldLabel,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      hlmFieldGroup
      data-slot="checkbox-group"
      role="group"
      [id]="id"
      [attr.aria-labelledby]="props.label && !props.hideLabel ? id + '-label' : null"
      [formlyAttributes]="field"
      [formlySpartanAttributes]="field"
      ariaTarget="group"
      [formlySpartanFocus]="field"
      (focusLeft)="formControl.markAsTouched()"
    >
      @for (option of props.options | formlySelectOptions: field | async; track $index) {
        <div class="flex items-center gap-3">
          <hlm-checkbox
            [inputId]="id + '_' + $index"
            [checked]="isChecked(option.value)"
            [disabled]="formControl.disabled || !!option.disabled"
            [forceInvalid]="showError"
            (checkedChange)="onChange(option.value, $event)"
          />
          <label hlmFieldLabel class="font-normal" [for]="id + '_' + $index">
            {{ option.label }}
          </label>
        </div>
      }
    </div>
  `,
})
export class FormlySpartanMulticheckbox extends FieldType<
  FieldTypeConfig<FormlySpartanFieldProps & FormlyFieldSelectProps>
> {
  override defaultOptions = { props: { descriptionFirst: true } };

  protected isChecked(value: any): boolean {
    const current = this.formControl.value;
    return this.props.type === 'array' ? !!current?.includes(value) : !!current?.[value];
  }

  protected onChange(value: any, checked: boolean): void {
    const current = this.formControl.value;
    this.formControl.markAsDirty();
    this.formControl.markAsTouched();
    if (this.props.type === 'array') {
      const others = (current ?? []).filter((selected: unknown) => selected !== value);
      this.formControl.setValue(checked ? [...others, value] : others);
    } else {
      this.formControl.setValue({ ...current, [value]: checked });
    }
    this.props.change?.(this.field, this.formControl.value);
  }
}
