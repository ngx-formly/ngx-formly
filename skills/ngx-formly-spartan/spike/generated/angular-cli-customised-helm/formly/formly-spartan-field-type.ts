import { Directive, DoCheck, forwardRef, inject, Provider, signal, Type } from '@angular/core';
import { FieldType, FormlyFieldConfig } from '@ngx-formly/core';
import { ErrorStateMatcher } from '@spartan-ng/brain/forms';

/** Base for the types that bind `[formControl]`: mirrors Formly's `showError` for spartan. */
@Directive()
export abstract class FormlySpartanFieldType<F extends FormlyFieldConfig = FormlyFieldConfig>
  extends FieldType<F>
  implements DoCheck
{
  readonly spartanInvalid = signal(false);

  ngDoCheck(): void {
    this.spartanInvalid.set(!!this.showError);
  }

  /** helm emits before it updates the form control, so wait until the control has the new value. */
  protected reportChange(value: unknown): void {
    Promise.resolve().then(() => this.props.change?.(this.field, value));
  }
}

/** Lets Formly, not spartan, decide when the controls of a field type look invalid. */
export function provideFormlySpartanErrorState(type: () => Type<FormlySpartanFieldType>): Provider {
  return {
    provide: ErrorStateMatcher,
    useFactory: () => {
      const fieldType = inject(forwardRef(type));
      return { isInvalid: () => fieldType.spartanInvalid() };
    },
  };
}
