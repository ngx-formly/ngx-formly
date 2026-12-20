import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { HlmFieldLabel } from '@acme/ui/field';
import { HlmRadio, HlmRadioGroup, HlmRadioIndicator } from '@acme/ui/radio-group';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlyFieldSelectProps, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-field-type';
import { FormlySpartanFocus } from './formly-spartan-focus';

@Component({
  selector: 'formly-spartan-radio',
  imports: [
    AsyncPipe,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmFieldLabel,
    HlmRadio,
    HlmRadioGroup,
    HlmRadioIndicator,
    ReactiveFormsModule,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanRadio)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-radio-group
      [id]="id"
      [attr.aria-labelledby]="props.label && !props.hideLabel ? id + '-label' : null"
      [formControl]="formControl"
      [formlyAttributes]="field"
      [formlySpartanAttributes]="field"
      ariaTarget="group"
      [formlySpartanFocus]="field"
      (valueChange)="reportChange($event)"
    >
      @for (option of props.options | formlySelectOptions: field | async; track $index) {
        <div class="flex items-center gap-3">
          <hlm-radio
            [inputId]="id + '_' + $index"
            [value]="option.value"
            [required]="!!props.required"
            [disabled]="!!option.disabled"
          >
            <hlm-radio-indicator indicator />
          </hlm-radio>
          <label hlmFieldLabel class="font-normal" [for]="id + '_' + $index">
            {{ option.label }}
          </label>
        </div>
      }
    </hlm-radio-group>
  `,
})
export class FormlySpartanRadio extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanFieldProps & FormlyFieldSelectProps>
> {
  override defaultOptions = { props: { descriptionFirst: true } };
}
