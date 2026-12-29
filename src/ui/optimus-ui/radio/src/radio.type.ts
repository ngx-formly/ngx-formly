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
import { NgControl, UntypedFormControl } from '@angular/forms';
import {
  FieldType,
  FieldTypeConfig,
  FormlyFieldConfig,
  ɵcreateDisabledControl as createDisabledControl,
} from '@ngx-formly/core';
import { FormlyFieldProps } from '@ngx-formly/optimus-ui/form-field';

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
    @for (option of props.options | formlySelectOptions: field | async; track option; let index = $index) {
      <div class="p-field-radiobutton field-radiobutton">
        <p-radiobutton
          [name]="field.name || id"
          [formlyAttributes]="field"
          [id]="id + index + '-container'"
          [formControl]="option.disabled ? disabledControl : formControl"
          [value]="option.value"
          [formlyRadioValue]="option.value"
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
  private readonly _disabledControl = createDisabledControl(() => this.formControl);

  get disabledControl(): UntypedFormControl {
    return this._disabledControl();
  }
}

// Optimus UI updates the checked state only on control writes, so write again when the option value changes.
@Directive({
  selector: '[formlyRadioValue]',
  standalone: false,
})
export class RadioValueRefresh implements OnChanges {
  @Input() formlyRadioValue: unknown;

  private readonly control = inject(NgControl);

  ngOnChanges({ formlyRadioValue }: SimpleChanges): void {
    if (!formlyRadioValue.firstChange) {
      this.control.valueAccessor.writeValue(this.control.value);
    }
  }
}
