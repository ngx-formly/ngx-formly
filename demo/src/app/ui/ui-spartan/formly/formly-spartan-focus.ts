import { AfterViewChecked, Directive, DOCUMENT, ElementRef, inject, input, output } from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';

export const FOCUSABLE_CONTROLS = 'button, input';
export const DISABLED_CONTROL = ':is(:disabled, [data-disabled=""], [data-disabled="true"])';

/**
 * Focus handling for controls whose focusable element is inside the `formlyAttributes` host: focus events don't
 * bubble, so `formlyAttributes` misses them, and it can only focus the host itself. A popup the control opens
 * counts as part of the control, although it renders at the end of the page.
 */
@Directive({
  selector: '[formlySpartanFocus]',
  host: {
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
    '(document:focusin)': 'onDocumentFocusIn($event)',
  },
})
export class FormlySpartanFocus implements AfterViewChecked {
  readonly field = input.required<FormlyFieldConfig>({ alias: 'formlySpartanFocus' });
  /** Selector for the elements inside the host that take focus. */
  readonly controls = input(FOCUSABLE_CONTROLS);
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
    if (!event.relatedTarget && this.isPopupOpen()) {
      // For example a click on a group label. spartan focuses the trigger again when the popup closes.
      return;
    }
    this.leave(event);
  }

  /** The host gets no event when focus moves on from its popup, or when the focused element was removed. */
  protected onDocumentFocusIn(event: FocusEvent): void {
    if (this.focused && !this.contains(event.target)) {
      this.leave(event);
    }
  }

  private leave(event: FocusEvent): void {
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
    const enabled = Array.from(this.host.querySelectorAll<HTMLElement>(this.controls())).filter(
      (control) => !control.matches(DISABLED_CONTROL),
    );
    return enabled.find((control) => control.matches('input:checked')) ?? enabled[0] ?? null;
  }

  private isPopupOpen(): boolean {
    return !!this.host.querySelector('[aria-controls][aria-expanded="true"]');
  }

  private contains(target: EventTarget | null): boolean {
    return !!target && this.owns(this.host, target as Node);
  }

  /** Also looks in the popups that elements inside `root` open. */
  private owns(root: Element, target: Node): boolean {
    return (
      root.contains(target) ||
      Array.from(root.querySelectorAll('[aria-controls]')).some((trigger) => {
        const popup = this.document.getElementById(trigger.getAttribute('aria-controls')!);
        return !!popup && !root.contains(popup) && this.owns(popup, target);
      })
    );
  }
}
