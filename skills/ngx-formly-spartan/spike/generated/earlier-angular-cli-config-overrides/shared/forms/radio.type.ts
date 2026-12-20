import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlyFieldSelectProps, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmRadio, HlmRadioGroup, HlmRadioIndicator } from '@spartan-ng/helm/radio-group';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';

export interface FormlySpartanRadioProps extends FormlySpartanFieldProps, FormlyFieldSelectProps {}

@Component({
  selector: 'app-formly-spartan-radio',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmLabel,
    HlmRadio,
    HlmRadioGroup,
    HlmRadioIndicator,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanRadio)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-radio-group
      [id]="id"
      [attr.aria-labelledby]="props.label && !props.hideLabel ? id + '-label' : null"
      [attr.aria-required]="props.required ? 'true' : null"
      [formControl]="formControl"
      [formlyAttributes]="field"
      [appFormlySpartanAttributes]="field"
      [appFormlySpartanFocus]="field"
      (valueChange)="reportChange($event)"
    >
      @for (option of props.options | formlySelectOptions: field | async; track $index) {
        <div class="flex items-center gap-2">
          <hlm-radio
            [inputId]="id + '_' + $index"
            [value]="option.value"
            [disabled]="!!option.disabled"
          >
            <hlm-radio-indicator indicator />
          </hlm-radio>
          <label hlmLabel [for]="id + '_' + $index">{{ option.label }}</label>
        </div>
      }
    </hlm-radio-group>
  `,
})
export class FormlySpartanRadio extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanRadioProps>
> {}
