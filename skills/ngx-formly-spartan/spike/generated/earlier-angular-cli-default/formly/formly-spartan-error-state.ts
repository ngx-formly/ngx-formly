import { Directive, DoCheck, forwardRef, inject, Provider, signal, Type } from '@angular/core';
import { FieldType, FormlyFieldConfig } from '@ngx-formly/core';
import { ErrorStateMatcher } from '@spartan-ng/brain/forms';

/** Base class for the field types that bind their form control to a helm control. */
@Directive()
export abstract class FormlySpartanFieldType<F extends FormlyFieldConfig = FormlyFieldConfig>
  extends FieldType<F>
  implements DoCheck
{
  /** Formly's `showError` as a signal, because spartan caches what the matcher returns. */
  readonly spartanInvalid = signal(false);

  ngDoCheck(): void {
    this.spartanInvalid.set(!!this.showError);
  }

  /** Calls `props.change`. Helm emits before it updates the form control, so wait for that first. */
  protected reportChange(value: unknown): void {
    Promise.resolve().then(() => this.props.change?.(this.field, value));
  }
}

/** Makes spartan show the invalid state exactly when Formly shows the error. */
export function provideFormlySpartanErrorState(type: () => Type<FormlySpartanFieldType>): Provider {
  return {
    provide: ErrorStateMatcher,
    useFactory: (): ErrorStateMatcher => {
      const fieldType = inject(forwardRef(type));
      return { isInvalid: () => fieldType.spartanInvalid() };
    },
  };
}
