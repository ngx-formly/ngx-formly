import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DoCheck,
  effect,
  signal,
  viewChild,
} from '@angular/core';
import { HlmField, HlmFieldDescription, HlmFieldError, HlmFieldLabel } from '@acme/ui/field';
import {
  FieldWrapper,
  FormlyFieldConfig,
  FormlyFieldProps,
  FormlyValidationMessage,
} from '@ngx-formly/core';
import { BrnFieldA11yService } from '@spartan-ng/brain/field';

export interface FormlySpartanFieldProps extends FormlyFieldProps {
  /** Don't show the field label. */
  hideLabel?: boolean;
  /** Don't show the `*` next to the label of a required field. */
  hideRequiredMarker?: boolean;
  /** Show the description above the control instead of below it. */
  descriptionFirst?: boolean;
}

@Component({
  selector: 'formly-spartan-form-field',
  imports: [
    FormlyValidationMessage,
    HlmField,
    HlmFieldDescription,
    HlmFieldError,
    HlmFieldLabel,
    NgTemplateOutlet,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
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
      <ng-container #fieldComponent></ng-container>
      @if (!props.descriptionFirst) {
        <ng-container [ngTemplateOutlet]="description" />
      }
      @if (showError) {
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
  private readonly fieldA11y = viewChild(HlmField, { read: BrnFieldA11yService });
  private readonly shownErrorId = signal<string | null>(null);

  protected get errorId(): string {
    return `${this.id}-formly-validation-error`;
  }

  constructor() {
    super();
    // spartan only links errors it shows itself, so link Formly's error to the controls here.
    effect((onCleanup) => {
      const id = this.shownErrorId();
      const fieldA11y = this.fieldA11y();
      if (id && fieldA11y) {
        fieldA11y.registerError(id);
        onCleanup(() => fieldA11y.unregisterError(id));
      }
    });
  }

  ngDoCheck(): void {
    this.shownErrorId.set(this.showError ? this.errorId : null);
  }
}
