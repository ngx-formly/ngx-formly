import { Component, ChangeDetectionStrategy, Type } from '@angular/core';
import { UntypedFormControl } from '@angular/forms';
import {
  FieldType,
  FieldTypeConfig,
  FormlyFieldConfig,
  ɵcreateDisabledControl as createDisabledControl,
} from '@ngx-formly/core';
import { FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { FormlyFieldProps } from '@ngx-formly/primeng/form-field';

type RadioProps = FormlyFieldProps;

export interface FormlyRadioFieldConfig extends FormlyFieldConfig<RadioProps> {
  type: 'radio' | Type<FormlyFieldRadio>;
}

@Component({
  selector: 'formly-field-primeng-radio',
  template: `
    @let options = props.options | formlySelectOptions: field | async;
    @for (choice of optionSources(options); track choice; let index = $index) {
      @let option = options[index];
      <div class="p-field-radiobutton field-radiobutton">
        <p-radiobutton
          [name]="field.name || id"
          [formControl]="option.disabled ? disabledControl : formControl"
          [value]="option.value"
          [inputId]="id + index"
        >
        </p-radiobutton>
        <label [for]="id + index" class="ml-2">{{ option.label }}</label>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class FormlyFieldRadio extends FieldType<FieldTypeConfig<RadioProps>> {
  protected readonly optionSources = FormlySelectOptionsPipe.ɵgetOptionSources;

  private readonly _disabledControl = createDisabledControl(() => this.formControl);

  get disabledControl(): UntypedFormControl {
    return this._disabledControl();
  }
}
