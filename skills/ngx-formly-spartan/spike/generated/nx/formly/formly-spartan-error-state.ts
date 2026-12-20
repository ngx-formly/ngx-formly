import {
  Directive,
  DoCheck,
  forwardRef,
  inject,
  Provider,
  signal,
  Type,
} from '@angular/core';
import { FieldType, FormlyFieldConfig } from '@ngx-formly/core';
import { ErrorStateMatcher } from '@spartan-ng/brain/forms';

/** Base class for the field types that bind `[formControl]` to a helm control. */
@Directive()
export abstract class FormlySpartanFieldType<
  F extends FormlyFieldConfig = FormlyFieldConfig,
>
  extends FieldType<F>
  implements DoCheck
{
  /** Formly's `showError` as a signal, because spartan caches the invalid state until a signal changes. */
  readonly spartanInvalid = signal(false);

  ngDoCheck(): void {
    this.spartanInvalid.set(!!this.showError);
  }

  /** Calls `props.change` for composite controls, whose changes don't reach `formlyAttributes`. */
  protected reportChange(value: unknown): void {
    // helm emits before it updates the form control.
    Promise.resolve().then(() => this.props.change?.(this.field, value));
  }
}

/** Lets Formly's `showError` decide when spartan shows a control as invalid. */
export function provideFormlySpartanErrorState(
  type: () => Type<FormlySpartanFieldType>,
): Provider {
  return {
    provide: ErrorStateMatcher,
    useFactory: () => {
      const fieldType = inject(forwardRef(type));
      return { isInvalid: () => fieldType.spartanInvalid() };
    },
  };
}
