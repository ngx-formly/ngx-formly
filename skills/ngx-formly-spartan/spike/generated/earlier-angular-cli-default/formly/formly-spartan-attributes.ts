import {
  AfterViewChecked,
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';

/**
 * Moves what `formlyAttributes` writes to the host of a composite control to the controls inside:
 * the tabindex, and with `moveAria` also the `aria-*` attributes.
 */
@Directive({ selector: '[formlySpartanAttributes]' })
export class FormlySpartanAttributes implements AfterViewChecked {
  readonly field = input.required<FormlyFieldConfig>({ alias: 'formlySpartanAttributes' });
  /** Set it when the host has a single control, not on a group of options. */
  readonly moveAria = input(false, { transform: booleanAttribute });

  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private moved: string[] = [];

  /** Runs after each render, because options and attributes can change. */
  ngAfterViewChecked(): void {
    const attributes = this.attributesToMove();
    const names = Object.keys(attributes);
    const removed = this.moved.filter((name) => !names.includes(name));
    this.moved = names;
    if (!names.length && !removed.length) return;

    names.forEach((name) => this.host.removeAttribute(name));
    this.host.querySelectorAll('input, button').forEach((control) => {
      removed.forEach((name) => control.removeAttribute(name));
      names
        .filter((name) => control.getAttribute(name) !== attributes[name])
        .forEach((name) => control.setAttribute(name, attributes[name]));
    });
  }

  private attributesToMove(): Record<string, string> {
    const { attributes = {}, tabindex } = this.field().props ?? {};
    const result: Record<string, string> = {};
    if (tabindex != null) result['tabindex'] = `${tabindex}`;
    for (const [name, value] of Object.entries(attributes)) {
      if (value != null && this.isMoved(name.toLowerCase()))
        result[name.toLowerCase()] = `${value}`;
    }
    return result;
  }

  private isMoved(name: string): boolean {
    if (name === 'tabindex') return true;
    // spartan manages aria-describedby itself.
    return this.moveAria() && name.startsWith('aria-') && name !== 'aria-describedby';
  }
}
