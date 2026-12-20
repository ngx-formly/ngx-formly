import { AfterViewChecked, Directive, DOCUMENT, ElementRef, inject, input } from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';

/**
 * Connects `field.focus`, `props.focus` and `props.blur` to a helm control whose focusable element is
 * inside its host. Use it next to `[formlyAttributes]`, which only handles focus on the host itself.
 */
@Directive({
  selector: '[appFormlySpartanFocus]',
  host: {
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class FormlySpartanFocus implements AfterViewChecked {
  readonly field = input.required<FormlyFieldConfig>({ alias: 'appFormlySpartanFocus' });

  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private focused = false;
  /** `focus()` was called before any option was rendered. */
  private focusPending = false;

  constructor() {
    // `formlyAttributes` calls these on the host when `field.focus` is set in code.
    this.host.focus = (options) => {
      this.focusPending = !this.host.querySelector('input, button');
      this.focusTarget()?.focus(options);
    };
    this.host.blur = () => {
      this.focusPending = false;
      if (this.hasFocus()) (this.document.activeElement as HTMLElement).blur();
    };
  }

  ngAfterViewChecked(): void {
    if (!this.focusPending || !this.host.querySelector('input, button')) return;
    this.focusPending = false;
    // Focus events call user code, so wait until change detection is done.
    Promise.resolve().then(() => {
      if (this.field().focus) this.focusTarget()?.focus();
    });
  }

  protected onFocusIn(event: FocusEvent): void {
    if (this.focused) return;
    this.focused = true;
    this.field().focus = true;
    this.field().props?.focus?.(this.field(), event);
  }

  protected onFocusOut(event: FocusEvent): void {
    // Moving inside the field isn't a blur. Neither is the window losing focus, which keeps the active element.
    if (this.host.contains(event.relatedTarget as Node | null) || this.hasFocus()) return;
    this.focused = false;
    this.field().focus = false;
    this.field().props?.blur?.(this.field(), event);
  }

  private hasFocus(): boolean {
    return this.host.contains(this.document.activeElement);
  }

  private focusTarget(): HTMLElement | null {
    return (
      this.host.querySelector<HTMLElement>('input:checked:enabled') ??
      this.host.querySelector<HTMLElement>('input:enabled, button:enabled')
    );
  }
}
