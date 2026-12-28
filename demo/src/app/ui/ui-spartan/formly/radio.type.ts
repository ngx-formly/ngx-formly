import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlyFieldSelectProps, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { HlmFieldLabel } from '@spartan-ng/helm/field';
import { HlmRadio, HlmRadioGroup, HlmRadioIndicator } from '@spartan-ng/helm/radio-group';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { FormlySpartanFieldType, provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { flattenOptions } from './formly-spartan-options';
import { FormlySpartanValue } from './formly-spartan-value';

export interface FormlySpartanRadioProps extends FormlySpartanFieldProps, FormlyFieldSelectProps {}

@Component({
  selector: 'formly-spartan-radio',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmFieldLabel,
    HlmRadio,
    HlmRadioGroup,
    HlmRadioIndicator,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanRadio)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Bound directly, helm would keep showing a value that the app replaces. -->
    <div
      class="contents"
      formlySpartanValue
      #control="formlySpartanValue"
      [formControl]="formControl"
      (picked)="reportChange($event)"
    >
      <hlm-radio-group
        [id]="id"
        [attr.aria-labelledby]="props.label && !props.hideLabel ? id + '-label' : null"
        [value]="control.value()"
        [disabled]="control.disabled()"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        optionGroup
        [formlySpartanFocus]="field"
        (focusLeft)="control.touch()"
        (valueChange)="control.pick($event, true)"
      >
        @for (option of flattenOptions(props.options | formlySelectOptions: field | async); track $index) {
          <div class="flex items-center gap-3">
            <hlm-radio [inputId]="id + '_' + $index" [value]="option.value" [disabled]="!!option.disabled">
              <hlm-radio-indicator indicator />
            </hlm-radio>
            <label hlmFieldLabel class="font-normal" [for]="id + '_' + $index">{{ option.label }}</label>
          </div>
        }
      </hlm-radio-group>
    </div>
  `,
})
export class FormlySpartanRadio extends FormlySpartanFieldType<FieldTypeConfig<FormlySpartanRadioProps>> {
  override defaultOptions = {
    props: { descriptionFirst: true, labelClass: 'gap-1 text-foreground' },
  };

  protected readonly flattenOptions = flattenOptions;
}
