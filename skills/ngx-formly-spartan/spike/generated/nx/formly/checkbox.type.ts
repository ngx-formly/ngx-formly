import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { HlmFieldLabel } from '@spartan-ng/helm/field';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';

@Component({
  selector: 'app-formly-spartan-checkbox',
  imports: [
    FormlyAttributes,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmCheckbox,
    HlmFieldLabel,
    ReactiveFormsModule,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanCheckbox)],
  template: `
    <div class="flex items-center gap-3">
      <hlm-checkbox
        [id]="id + '-container'"
        [inputId]="id"
        [required]="!!props.required"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [appFormlySpartanFocus]="field"
        [appFormlySpartanAttributes]="field"
        (checkedChange)="reportChange($event)"
      />
      <!-- With hideLabel: false, the wrapper shows the label instead. -->
      @if (props.label && props.hideLabel) {
        <label
          hlmFieldLabel
          class="font-normal"
          [id]="id + '-label'"
          [for]="id"
        >
          @if (props.allowHtml) {
            <span [innerHTML]="props.label"></span>
          } @else {
            {{ props.label }}
          }
          @if (props.required && !props.hideRequiredMarker) {
            <span aria-hidden="true">*</span>
          }
        </label>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlySpartanCheckbox extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanFieldProps>
> {
  override defaultOptions = { props: { hideLabel: true } };
}
