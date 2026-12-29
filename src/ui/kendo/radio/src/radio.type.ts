import { Component, ChangeDetectionStrategy, ViewEncapsulation, Type } from '@angular/core';
import { UntypedFormControl } from '@angular/forms';
import { FieldTypeConfig, FormlyFieldConfig, ɵcreateDisabledControl as createDisabledControl } from '@ngx-formly/core';
import { FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { FieldType } from '@ngx-formly/kendo/form-field';
import { FormlyFieldProps } from '@ngx-formly/kendo/form-field';

type RadioProps = FormlyFieldProps;

export interface FormlyRadioFieldConfig extends FormlyFieldConfig<RadioProps> {
  type: 'radio' | Type<FormlyFieldRadio>;
}

@Component({
  selector: 'formly-field-kendo-radio',
  template: `
    @let options = props.options | formlySelectOptions: field | async;
    @for (choice of optionSources(options); track choice; let i = $index) {
      @let option = options[i];
      <input
        type="radio"
        #radioInput
        kendoRadioButton
        [id]="id + '_' + i"
        [name]="field.name || id"
        [value]="option.value"
        [formControl]="option.disabled ? disabledControl : formControl"
        [formlyAttributes]="field"
      />
      <label class="k-radio-label" [for]="id + '_' + i">
        {{ option.label }}
      </label>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['./radio.type.scss'],
  standalone: false,
})
export class FormlyFieldRadio extends FieldType<FieldTypeConfig<RadioProps>> {
  protected readonly optionSources = FormlySelectOptionsPipe.ɵgetOptionSources;

  private readonly _disabledControl = createDisabledControl(() => this.formControl);

  get disabledControl(): UntypedFormControl {
    return this._disabledControl();
  }
}
