import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { HlmCheckbox } from '@acme/ui/checkbox';
import { HlmFieldLabel } from '@acme/ui/field';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-field-type';
import { FormlySpartanFocus } from './formly-spartan-focus';

@Component({
  selector: 'formly-spartan-checkbox',
  imports: [
    FormlyAttributes,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmCheckbox,
    HlmFieldLabel,
    ReactiveFormsModule,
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
      <!-- With hideLabel: false the wrapper shows the label. -->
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
