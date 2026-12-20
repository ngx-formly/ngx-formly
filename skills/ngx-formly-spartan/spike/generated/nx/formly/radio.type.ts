import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import {
  FormlyFieldSelectProps,
  FormlySelectOptionsPipe,
} from '@ngx-formly/core/select';
import { HlmFieldLabel } from '@spartan-ng/helm/field';
import { HlmRadioGroupImports } from '@spartan-ng/helm/radio-group';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';

interface RadioProps extends FormlySpartanFieldProps, FormlyFieldSelectProps {}

@Component({
  selector: 'app-formly-spartan-radio',
  imports: [
    AsyncPipe,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmFieldLabel,
    HlmRadioGroupImports,
    ReactiveFormsModule,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanRadio)],
  template: `
    <hlm-radio-group
      [attr.aria-labelledby]="
        props.label && !props.hideLabel ? id + '-label' : null
      "
      [formControl]="formControl"
      [formlyAttributes]="field"
      [appFormlySpartanFocus]="field"
      [appFormlySpartanAttributes]="field"
      (valueChange)="reportChange($event)"
    >
      @for (
        option of props.options | formlySelectOptions: field | async;
        track $index
      ) {
        <div class="flex items-center gap-3">
          <hlm-radio
            [inputId]="id + '_' + $index"
            [value]="option.value"
            [required]="!!props.required"
            [disabled]="!!option.disabled"
          >
            <hlm-radio-indicator indicator />
          </hlm-radio>
          <label hlmFieldLabel class="font-normal" [for]="id + '_' + $index">{{
            option.label
          }}</label>
        </div>
      }
    </hlm-radio-group>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlySpartanRadio extends FormlySpartanFieldType<
  FieldTypeConfig<RadioProps>
> {
  override defaultOptions = { props: { descriptionFirst: true } };
}
