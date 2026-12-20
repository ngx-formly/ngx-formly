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

/**
 * Connects `field.focus`, `props.focus` and `props.blur` to a control whose focusable element is inside the host.
 * `formlyAttributes` only handles focus on the host itself.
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

  /** Focus moved out of the field. */
  readonly focusLeft = output<void>();

  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private focused = false;
  private focusPending = false;

  constructor() {
    // `formlyAttributes` calls these when `field.focus` is set in code.
    this.host.focus = () => this.focusControl();
    this.host.blur = () => this.blurControl();
  }

  ngAfterViewChecked(): void {
    if (this.focusPending && this.findControl()) {
      this.focusPending = false;
      Promise.resolve().then(() => {
        if (this.field().focus && !this.focused) {
          this.focusControl();
        }
      });
    }
  }

  protected onFocusIn(event: FocusEvent): void {
    // Already focused: a move inside the field, or the window getting its focus back.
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
    const movedInside = this.host.contains(event.relatedTarget as Node | null);
    // The control stays the active element when the whole window loses focus.
    const windowBlurred = this.document.activeElement === event.target;
    if (movedInside || windowBlurred) {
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
    const active = this.document.activeElement as HTMLElement | null;
    if (active && active !== this.host && this.host.contains(active)) {
      active.blur();
    }
  }

  private findControl(): HTMLElement | null {
    return (
      this.host.querySelector<HTMLElement>('input:checked:not(:disabled)') ??
      this.host.querySelector<HTMLElement>('input:not(:disabled), button:not(:disabled)')
    );
  }
}
