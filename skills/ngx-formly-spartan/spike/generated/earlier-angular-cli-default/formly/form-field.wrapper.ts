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
import { HlmField, HlmFieldImports } from '@spartan-ng/helm/field';

export interface FormlySpartanFieldProps extends FormlyFieldProps {
  hideLabel?: boolean;
  hideRequiredMarker?: boolean;
}

@Component({
  selector: 'formly-spartan-form-field',
  imports: [FormlyValidationMessage, HlmFieldImports],
  // Not OnPush, like Formly's other wrappers. Angular 22 needs this spelled out.
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div
      hlmField
      [forceInvalid]="showError"
      [attr.data-disabled]="field.formControl?.disabled ? 'true' : null"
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
  implements DoCheck
{
  private readonly a11y = viewChild(HlmField, { read: BrnFieldA11yService });
  private readonly shownErrorId = signal<string | null>(null);

  constructor() {
    super();
    // spartan only links errors it shows itself, so link Formly's error to the controls here.
    effect((onCleanup) => {
      const a11y = this.a11y();
      const errorId = this.shownErrorId();
      if (!a11y || !errorId) return;
      a11y.registerError(errorId);
      onCleanup(() => a11y.unregisterError(errorId));
    });
  }

  protected get errorId(): string {
    return `${this.id}-formly-validation-error`;
  }

  ngDoCheck(): void {
    this.shownErrorId.set(this.showError ? this.errorId : null);
  }
}
