import { AfterViewChecked, Directive, ElementRef, inject, input } from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';

/**
 * Connects `field.focus`, `props.focus` and `props.blur` to a control that takes focus inside its host.
 * Goes on the same host as `formlyAttributes`, which only listens to and focuses the host itself.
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

  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private focusWhenRendered = false;
  private windowBlurred = false;

  constructor() {
    // formlyAttributes calls these when `field.focus` is set in code.
    this.host.focus = (options) => {
      const control = this.findControl();
      this.focusWhenRendered = !control;
      control?.focus(options);
    };
    this.host.blur = () => {
      this.focusWhenRendered = false;
      const active = this.host.ownerDocument.activeElement;
      if (active !== this.host && this.host.contains(active)) (active as HTMLElement).blur();
    };
  }

  ngAfterViewChecked(): void {
    if (!this.focusWhenRendered || !this.findControl()) return;
    this.focusWhenRendered = false;
    // Focusing changes the field, which isn't allowed during change detection.
    Promise.resolve().then(() => {
      if (this.field().focus) this.host.focus();
    });
  }

  protected onFocusIn(event: FocusEvent): void {
    const returning = this.windowBlurred;
    this.windowBlurred = false;
    if (returning || this.isInside(event.relatedTarget)) return;
    const field = this.field();
    field.focus = true;
    field.props?.focus?.(field, event);
  }

  protected onFocusOut(event: FocusEvent): void {
    if (this.isInside(event.relatedTarget)) return;
    // When the window loses focus, the control stays active and gets focus back later.
    if (this.isInside(this.host.ownerDocument.activeElement)) {
      this.windowBlurred = true;
      return;
    }
    const field = this.field();
    field.focus = false;
    field.props?.blur?.(field, event);
  }

  private isInside(target: EventTarget | null): boolean {
    return target instanceof Node && this.host.contains(target);
  }

  private findControl(): HTMLElement | null {
    return (
      this.host.querySelector<HTMLElement>('input:checked:enabled') ??
      this.host.querySelector<HTMLElement>('input:enabled, button:enabled')
    );
  }
}
