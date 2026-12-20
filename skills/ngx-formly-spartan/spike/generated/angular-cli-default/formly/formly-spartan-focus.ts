import {
  AfterViewChecked,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';

const ENABLED_CONTROL = ':is(button, input):not(:disabled)';

/**
 * Focus handling for controls whose focusable element is inside the `formlyAttributes` host: focus events don't
 * bubble, so `formlyAttributes` misses them, and it can only focus the host itself.
 */
@Directive({
  selector: '[formlySpartanFocus]',
  host: {
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class FormlySpartanFocus implements AfterViewChecked {
  readonly field = input.required<FormlyFieldConfig>({ alias: 'formlySpartanFocus' });
  /** Emits when focus leaves the whole control. */
  readonly focusLeft = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private focused = false;
  /** `focus()` was called before there was anything to focus. */
  private focusPending = false;

  constructor() {
    // formlyAttributes calls these when `field.focus` is set in code.
    this.host.focus = () => this.focusControl();
    this.host.blur = () => this.blurControl();
  }

  ngAfterViewChecked(): void {
    if (this.focusPending && this.findControl()) {
      this.focusPending = false;
      // Focus events change state, so wait until change detection is done.
      void Promise.resolve().then(() => {
        if (this.field().focus) {
          this.focusControl();
        }
      });
    }
  }

  protected onFocusIn(event: FocusEvent): void {
    if (this.focused) {
      return;
    }
    this.focused = true;
    this.focusPending = false;
    const field = this.field();
    field.focus = true;
    field.props?.focus?.(field, event);
  }

  protected onFocusOut(event: FocusEvent): void {
    // Focus moves within the field, or the window lost focus and the control keeps it for when it returns.
    if (this.contains(event.relatedTarget) || this.contains(this.document.activeElement)) {
      return;
    }
    this.focused = false;
    const field = this.field();
    field.focus = false;
    field.props?.blur?.(field, event);
    this.focusLeft.emit();
  }

  private focusControl(): void {
    const control = this.findControl();
    this.focusPending = !control;
    control?.focus();
  }

  private blurControl(): void {
    this.focusPending = false;
    const active = this.document.activeElement;
    if (this.contains(active)) {
      (active as HTMLElement).blur();
    }
  }

  private findControl(): HTMLElement | null {
    return (
      this.host.querySelector<HTMLElement>('input:checked:not(:disabled)') ??
      this.host.querySelector<HTMLElement>(ENABLED_CONTROL)
    );
  }

  private contains(target: EventTarget | null): boolean {
    return !!target && this.host.contains(target as Node);
  }
}
