import {
  Component,
  ChangeDetectionStrategy,
  Directive,
  inject,
  Input,
  OnChanges,
  SimpleChanges,
  Type,
} from '@angular/core';
import { UntypedFormControl } from '@angular/forms';
import { FieldType, FieldTypeConfig, FormlyFieldConfig } from '@ngx-formly/core';
import { FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { FormlyFieldProps } from '@ngx-formly/optimus-ui/form-field';
import { RadioButton } from '@openng/optimus-ui/radiobutton';

type RadioProps = FormlyFieldProps;

export interface FormlyRadioFieldConfig extends FormlyFieldConfig<RadioProps> {
  type: 'radio' | Type<FormlyFieldRadio>;
}

@Component({
  selector: 'formly-field-optimus-ui-radio',
  host: {
    role: 'radiogroup',
    '[attr.aria-labelledby]': "props.label && !props.hideLabel ? id + '-label' : null",
  },
  template: `
    @let options = props.options | formlySelectOptions: field | async;
    @for (choice of optionSources(options); track choice; let index = $index) {
      @let option = options[index];
      <div class="p-field-radiobutton field-radiobutton">
        <p-radiobutton
          [name]="field.name || id"
          [formlyAttributes]="field"
          [id]="id + index + '-container'"
          [formControl]="option.disabled ? disabledControl : formControl"
          [value]="option.value"
          [inputId]="id + index"
        />
        <label [for]="id + index">{{ option.label }}</label>
      </div>
    }
  `,
  styleUrl: '../../choice-row.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class FormlyFieldRadio extends FieldType<FieldTypeConfig<RadioProps>> {
  protected readonly optionSources = FormlySelectOptionsPipe.ɵgetOptionSources;

  get disabledControl() {
    return new UntypedFormControl({ value: this.formControl.value, disabled: true });
  }
}

@Directive({
  selector: 'p-radiobutton[formlyAttributes]',
  standalone: false,
})
export class FormlyRadioOption implements OnChanges {
  @Input() formControl: UntypedFormControl;
  @Input() value: unknown;

  private readonly radio = inject(RadioButton);

  ngOnChanges({ formControl, value }: SimpleChanges) {
    // Optimus computes checked on a control write. Angular skips the write if the control is unchanged.
    if (value && !formControl) {
      this.radio.writeValue(this.formControl.value);
    }

    // Legacy forms skip setDisabledState(false) when attaching an enabled control.
    if (formControl?.previousValue?.disabled && this.formControl.enabled) {
      this.radio.setDisabledState(false);
    }
  }
}
