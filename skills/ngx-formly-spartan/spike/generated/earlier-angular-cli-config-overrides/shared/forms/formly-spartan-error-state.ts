import { Directive, DoCheck, forwardRef, inject, Provider, signal, Type } from '@angular/core';
import { FieldType, FormlyFieldConfig } from '@ngx-formly/core';
import { ErrorStateMatcher } from '@spartan-ng/brain/forms';

/** Base class for field types that bind `[formControl]` to a helm control. */
@Directive()
export abstract class FormlySpartanFieldType<F extends FormlyFieldConfig = FormlyFieldConfig>
  extends FieldType<F>
  implements DoCheck
{
  /** Formly's `showError` as a signal, because spartan caches the matcher's result. */
  readonly spartanInvalid = signal(false);

  ngDoCheck(): void {
    this.spartanInvalid.set(!!this.showError);
  }

  /** Calls `props.change` for controls without a native `change` event, once the form control is updated. */
  protected reportChange(value: unknown): void {
    Promise.resolve().then(() => this.props.change?.(this.field, value));
  }
}

/** Makes Formly's `showError` decide when the helm controls inside a field type look invalid. */
export function provideFormlySpartanErrorState(type: () => Type<FormlySpartanFieldType>): Provider {
  return {
    provide: ErrorStateMatcher,
    useFactory: () => {
      const fieldType = inject<FormlySpartanFieldType>(forwardRef(type));
      return { isInvalid: () => fieldType.spartanInvalid() };
    },
  };
}
