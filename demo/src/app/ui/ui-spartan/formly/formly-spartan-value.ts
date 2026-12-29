import { ChangeDetectorRef, Directive, forwardRef, inject, output, Signal, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Connects the form control to a helm control that can't be bound to it directly, because it has another value
 * shape or marks the control as touched too early. Put it with `[formControl]` on an element around the helm
 * control, bind helm's inputs to `value()` and `disabled()`, and pass helm's output to `pick()`.
 */
@Directive({
  selector: '[formlySpartanValue]',
  exportAs: 'formlySpartanValue',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormlySpartanValue),
      multi: true,
    },
  ],
})
export class FormlySpartanValue implements ControlValueAccessor {
  /** Emits the values the user picks, after the form control is updated. */
  readonly picked = output<any>();

  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly current = signal<any>(null);
  private readonly isDisabled = signal(false);
  private onChange?: (value: any) => void;
  private onTouched?: () => void;

  readonly value: Signal<any> = this.current.asReadonly();
  readonly disabled: Signal<boolean> = this.isDisabled.asReadonly();

  /** Set `always` when helm only emits what the user picks. An option with the value null then works in an empty field. */
  pick(value: any, always = false): void {
    // helm can also emit the value it was given. That isn't a change by the user.
    if (!always && Object.is(value ?? null, this.current() ?? null)) {
      return;
    }
    if (this.isDisabled()) {
      // A popup can still be open. Render the picked value first, or helm sees no change and keeps showing it.
      const current = this.current();
      this.current.set(value);
      this.changeDetector.detectChanges();
      this.current.set(current);
      return;
    }
    this.current.set(value);
    // The app can replace the value while the form control updates. helm sees that only if it had the picked one.
    this.changeDetector.detectChanges();
    this.onChange?.(value);
    this.picked.emit(value);
  }

  touch(): void {
    this.onTouched?.();
  }

  writeValue(value: any): void {
    this.current.set(value);
  }

  registerOnChange(fn: (value: any) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}
