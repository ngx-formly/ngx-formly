import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DoCheck,
  effect,
  signal,
  viewChild,
} from '@angular/core';
import {
  FieldTypeConfig,
  FieldWrapper,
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
  /** Shows the description above the control instead of below it. */
  descriptionFirst?: boolean;
}

@Component({
  selector: 'app-formly-spartan-form-field',
  imports: [
    FormlyValidationMessage,
    HlmField,
    HlmFieldDescription,
    HlmFieldError,
    HlmFieldLabel,
    NgTemplateOutlet,
  ],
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
      @if (props.descriptionFirst) {
        <ng-container [ngTemplateOutlet]="description" />
      }
      <ng-container #fieldComponent />
      @if (!props.descriptionFirst) {
        <ng-container [ngTemplateOutlet]="description" />
      }
      @if (errorId(); as errorId) {
        <hlm-field-error forceShow [id]="errorId">
          <formly-validation-message [field]="field" />
        </hlm-field-error>
      }

      <ng-template #description>
        @if (props.description) {
          @if (props.allowHtml) {
            <p
              hlmFieldDescription
              [id]="id + '-description'"
              [innerHTML]="props.description"
            ></p>
          } @else {
            <p hlmFieldDescription [id]="id + '-description'">
              {{ props.description }}
            </p>
          }
        }
      </ng-template>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlySpartanFormField
  extends FieldWrapper<FieldTypeConfig<FormlySpartanFieldProps>>
  implements DoCheck
{
  /** The id of the error element while Formly shows an error. */
  protected readonly errorId = signal<string | null>(null);

  private readonly a11y = viewChild(HlmField, { read: BrnFieldA11yService });

  constructor() {
    super();
    // spartan only links the errors it shows itself, so link Formly's error to the control.
    effect((onCleanup) => {
      const a11y = this.a11y();
      const errorId = this.errorId();
      if (a11y && errorId) {
        a11y.registerError(errorId);
        onCleanup(() => a11y.unregisterError(errorId));
      }
    });
  }

  ngDoCheck(): void {
    this.errorId.set(
      this.showError ? `${this.id}-formly-validation-error` : null,
    );
  }
}
