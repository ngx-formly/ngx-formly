import {
  AfterViewChecked,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';

/**
 * Keeps `field.focus`, `props.focus` and `props.blur` working on a control whose focusable element is inside the host.
 * Goes on the same element as `formlyAttributes`.
 */
@Directive({
  selector: '[appFormlySpartanFocus]',
  host: {
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class FormlySpartanFocus implements AfterViewChecked {
  readonly field = input.required<FormlyFieldConfig>({
    alias: 'appFormlySpartanFocus',
  });

  private readonly document = inject(DOCUMENT);
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private focused = false;
  private focusWhenRendered = false;

  constructor() {
    // `formlyAttributes` calls these on the host when `field.focus` is set in code.
    this.host.focus = () => this.focusControl();
    this.host.blur = () => {
      const active = this.document.activeElement as HTMLElement | null;
      if (active !== this.host && this.host.contains(active)) {
        active?.blur();
      }
    };
  }

  ngAfterViewChecked(): void {
    if (!this.focusWhenRendered || !this.controls().length) {
      return;
    }
    this.focusWhenRendered = false;
    Promise.resolve().then(() => {
      if (this.field().focus) {
        this.focusControl();
      }
    });
  }

  protected onFocusIn(event: FocusEvent): void {
    if (this.focused) {
      return;
    }
    this.focused = true;
    const field = this.field();
    field.focus = true;
    field.props?.focus?.(field, event);
  }

  protected onFocusOut(event: FocusEvent): void {
    const movesWithinField = this.host.contains(event.relatedTarget as Node);
    // The control stays the active element when the whole window loses focus.
    const windowLostFocus = this.host.contains(this.document.activeElement);
    if (movesWithinField || windowLostFocus) {
      return;
    }
    this.focused = false;
    const field = this.field();
    field.focus = false;
    field.props?.blur?.(field, event);
  }

  private focusControl(): void {
    const controls = this.controls();
    this.focusWhenRendered = !controls.length;
    const enabled = controls.filter((control) => !control.disabled);
    const checked = enabled.find(
      (control) =>
        control.matches('[type=radio]') &&
        'checked' in control &&
        control.checked,
    );
    (checked ?? enabled[0])?.focus();
  }

  private controls(): (HTMLInputElement | HTMLButtonElement)[] {
    return Array.from(this.host.querySelectorAll('input, button'));
  }
}
