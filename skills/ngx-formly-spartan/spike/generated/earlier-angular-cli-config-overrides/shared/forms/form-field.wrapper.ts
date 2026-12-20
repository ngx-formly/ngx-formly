import { AfterViewChecked, ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import {
  FieldWrapper,
  FormlyFieldConfig,
  FormlyFieldProps,
  FormlyValidationMessage,
} from '@ngx-formly/core';
import { BrnFieldA11yService } from '@spartan-ng/brain/field';
import {
  HlmField,
  HlmFieldDescription,
  HlmFieldError,
  HlmFieldLabel,
} from '@spartan-ng/helm/field';

export interface FormlySpartanFieldProps extends FormlyFieldProps {
  hideLabel?: boolean;
  hideRequiredMarker?: boolean;
}

@Component({
  selector: 'app-formly-spartan-form-field',
  imports: [HlmField, HlmFieldLabel, HlmFieldDescription, HlmFieldError, FormlyValidationMessage],
  // Reads `showError` and the control's state, which aren't signals.
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div
      hlmField
      [forceInvalid]="showError"
      [attr.data-disabled]="formControl.disabled ? 'true' : null"
    >
      @if (props.label && !props.hideLabel) {
        <label hlmFieldLabel [id]="id + '-label'" [for]="id">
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

      <ng-container #fieldComponent></ng-container>

      @if (props.description) {
        @if (props.allowHtml) {
          <p hlmFieldDescription [id]="id + '-description'" [innerHTML]="props.description"></p>
        } @else {
          <p hlmFieldDescription [id]="id + '-description'">{{ props.description }}</p>
        }
      }

      @if (showError) {
        <hlm-field-error forceShow [id]="errorId">
          <formly-validation-message [field]="field" />
        </hlm-field-error>
      }
    </div>
  `,
})
export class FormlySpartanFormField
  extends FieldWrapper<FormlyFieldConfig<FormlySpartanFieldProps>>
  implements AfterViewChecked
{
  private readonly a11y = viewChild.required(HlmField, { read: BrnFieldA11yService });
  private registeredErrorId?: string;

  protected get errorId(): string {
    return `${this.id}-formly-validation-error`;
  }

  /** Links the error to the control. spartan only links errors that its own validity check shows. */
  ngAfterViewChecked(): void {
    const errorId = this.showError ? this.errorId : undefined;
    if (this.registeredErrorId && this.registeredErrorId !== errorId) {
      this.a11y().unregisterError(this.registeredErrorId);
    }
    if (errorId) this.a11y().registerError(errorId);
    this.registeredErrorId = errorId;
  }
}
