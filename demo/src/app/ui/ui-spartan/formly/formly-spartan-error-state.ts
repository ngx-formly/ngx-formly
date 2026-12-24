import { Directive, DoCheck, forwardRef, inject, Provider, signal, Type } from '@angular/core';
import { FieldType, FormlyFieldConfig } from '@ngx-formly/core';
import { ErrorStateMatcher } from '@spartan-ng/brain/forms';

/**
 * Base class for the field types. It mirrors Formly's `showError` into a signal, because spartan caches the
 * invalid state and recomputes it only when a signal its matcher reads changes.
 */
@Directive()
export abstract class FormlySpartanFieldType<F extends FormlyFieldConfig = FormlyFieldConfig>
  extends FieldType<F>
  implements DoCheck
{
  readonly spartanInvalid = signal(false);

  ngDoCheck(): void {
    this.spartanInvalid.set(!!this.showError);
  }

  /** Calls `props.change` once the form control has the new value: helm emits before it updates the control. */
  protected reportChange(value: unknown): void {
    void Promise.resolve().then(() => this.props.change?.(this.field, value));
  }
}

/** Makes the helm controls inside a field type show as invalid exactly when Formly shows the error. */
export function provideFormlySpartanErrorState(type: () => Type<FormlySpartanFieldType>): Provider {
  return {
    provide: ErrorStateMatcher,
    useFactory: () => {
      const fieldType = inject<FormlySpartanFieldType>(forwardRef(type));
      return { isInvalid: () => fieldType.spartanInvalid() };
    },
  };
}
