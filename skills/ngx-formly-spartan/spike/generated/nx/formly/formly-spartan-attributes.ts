import {
  AfterViewChecked,
  Directive,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';

/**
 * Moves the `tabindex` and `aria-*` attributes that `formlyAttributes` writes to the host to the control inside.
 * Goes on the same element as `formlyAttributes`. A host with a role is a group, which keeps its `aria-*` attributes.
 */
@Directive({ selector: '[appFormlySpartanAttributes]' })
export class FormlySpartanAttributes implements AfterViewChecked {
  readonly field = input.required<FormlyFieldConfig>({
    alias: 'appFormlySpartanAttributes',
  });

  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private applied: string[] = [];

  // Runs after each render, because options and attributes can change.
  ngAfterViewChecked(): void {
    const controls = Array.from(
      this.host.querySelectorAll<HTMLElement>('input, button'),
    );
    const isGroup = this.host.hasAttribute('role');
    const values = this.values(isGroup);

    this.applied
      .filter((name) => !values.has(name))
      .forEach((name) =>
        controls.forEach((control) => control.removeAttribute(name)),
      );
    this.applied = [...values.keys()];

    values.forEach((value, name) => {
      this.host.removeAttribute(name);
      controls
        .filter((control) => control.getAttribute(name) !== value)
        .forEach((control) => control.setAttribute(name, value));
    });
  }

  private values(isGroup: boolean): Map<string, string> {
    const { attributes = {}, tabindex } = this.field().props ?? {};
    const values = new Map<string, string>();
    if (tabindex != null) {
      values.set('tabindex', `${tabindex}`);
    }
    for (const [key, value] of Object.entries(attributes)) {
      const name = key.toLowerCase();
      // spartan manages `aria-describedby` itself.
      const isMovedAria =
        !isGroup && name.startsWith('aria-') && name !== 'aria-describedby';
      if (value != null && (name === 'tabindex' || isMovedAria)) {
        values.set(name, `${value}`);
      }
    }
    return values;
  }
}
