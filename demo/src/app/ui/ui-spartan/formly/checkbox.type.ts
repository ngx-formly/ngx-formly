import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { HlmFieldLabel } from '@spartan-ng/helm/field';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { FormlySpartanFieldType, provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { FormlySpartanValue } from './formly-spartan-value';

@Component({
  selector: 'formly-spartan-checkbox',
  imports: [
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmCheckbox,
    HlmFieldLabel,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanCheckbox)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center gap-3">
      <!-- Bound directly, helm would keep showing a value that the app replaces. -->
      <div
        class="contents"
        formlySpartanValue
        #control="formlySpartanValue"
        [id]="id + '-container'"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        [formlySpartanFocus]="field"
        (focusLeft)="control.touch()"
        (picked)="reportChange($event)"
      >
        <hlm-checkbox
          [inputId]="id"
          [required]="!!props.required"
          [checked]="!!control.value()"
          [disabled]="control.disabled()"
          (checkedChange)="control.pick($event)"
        />
      </div>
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
export class FormlySpartanCheckbox extends FormlySpartanFieldType<FieldTypeConfig<FormlySpartanFieldProps>> {
  override defaultOptions = { props: { hideLabel: true } };
}
