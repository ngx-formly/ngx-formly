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
  /** Hides the label the wrapper renders. */
  hideLabel?: boolean;
  /** Hides the `*` after the label of a required field. */
  hideRequiredMarker?: boolean;
  /** Shows the description above the control instead of below it. */
  descriptionFirst?: boolean;
  /** Extra classes for the label the wrapper renders. */
  labelClass?: string;
}

@Component({
  selector: 'formly-spartan-form-field',
  imports: [
    NgTemplateOutlet,
    FormlyValidationMessage,
    HlmField,
    HlmFieldDescription,
    HlmFieldError,
    HlmFieldLabel,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      hlmField
      [forceInvalid]="errorShown()"
      [attr.data-disabled]="formControl.disabled ? 'true' : null"
    >
      @if (props.label && !props.hideLabel) {
        <label hlmFieldLabel [id]="id + '-label'" [for]="id" [class]="props.labelClass ?? ''">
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
      @if (errorShown()) {
        <hlm-field-error forceShow [id]="errorId">
          <formly-validation-message [field]="field" />
        </hlm-field-error>
      }

      <ng-template #description>
        @if (props.description) {
          @if (props.allowHtml) {
            <p hlmFieldDescription [id]="id + '-description'" [innerHTML]="props.description"></p>
          } @else {
            <p hlmFieldDescription [id]="id + '-description'">{{ props.description }}</p>
          }
        }
      </ng-template>
    </div>
  `,
})
export class FormlySpartanFormField
  extends FieldWrapper<FormlyFieldConfig<FormlySpartanFieldProps>>
  implements DoCheck
{
  protected readonly errorShown = signal(false);
  private readonly a11y = viewChild(HlmField, { read: BrnFieldA11yService });

  constructor() {
    super();
    // spartan links only the errors it shows itself, so link Formly's error to the controls here.
    effect((onCleanup) => {
      const a11y = this.a11y();
      if (!a11y || !this.errorShown()) {
        return;
      }
      const errorId = this.errorId;
      a11y.registerError(errorId);
      onCleanup(() => a11y.unregisterError(errorId));
    });
  }

  protected get errorId(): string {
    return `${this.id}-formly-validation-error`;
  }

  ngDoCheck(): void {
    this.errorShown.set(!!this.showError);
  }
}
