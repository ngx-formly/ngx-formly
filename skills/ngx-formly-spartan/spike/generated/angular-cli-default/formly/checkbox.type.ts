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
  selector: 'formly-spartan-checkbox',
  imports: [
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmCheckbox,
    HlmFieldLabel,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanCheckbox)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center gap-3">
      <hlm-checkbox
        [id]="id + '-container'"
        [inputId]="id"
        [required]="!!props.required"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        [formlySpartanFocus]="field"
        (checkedChange)="reportChange($event)"
      />
      <!-- With hideLabel set to false, the wrapper shows the label instead. -->
      @if (props.label && props.hideLabel) {
        <label hlmFieldLabel class="font-normal" [id]="id + '-label'" [for]="id">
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
})
export class FormlySpartanCheckbox extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanFieldProps>
> {
  override defaultOptions = { props: { hideLabel: true } };
}
