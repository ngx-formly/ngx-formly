import { AfterViewChecked, Directive, ElementRef, inject, input } from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';

/**
 * Moves the attributes that `[formlyAttributes]` writes to the host of a helm control to the elements
 * inside it: the tabindex always, and ARIA attributes unless the host is itself a group with a role.
 */
@Directive({ selector: '[appFormlySpartanAttributes]' })
export class FormlySpartanAttributes implements AfterViewChecked {
  readonly field = input.required<FormlyFieldConfig>({ alias: 'appFormlySpartanAttributes' });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private movedNames: string[] = [];

  ngAfterViewChecked(): void {
    const moved = this.attributesToMove();
    const removed = this.movedNames.filter((name) => !moved.has(name));
    this.movedNames = [...moved.keys()];

    this.movedNames.forEach((name) => this.host.removeAttribute(name));
    this.host.querySelectorAll('input, button').forEach((control) => {
      removed.forEach((name) => control.removeAttribute(name));
      moved.forEach((value, name) => {
        if (control.getAttribute(name) !== value) control.setAttribute(name, value);
      });
    });
  }

  private attributesToMove(): Map<string, string> {
    const { attributes = {}, tabindex, required } = this.field().props ?? {};
    const isGroup = this.host.hasAttribute('role');
    const moved = new Map<string, string>();

    if (tabindex != null) moved.set('tabindex', `${tabindex}`);
    // helm's own `required` input would also match Angular's required validator and add it to the control.
    if (required && !isGroup) moved.set('aria-required', 'true');
    for (const [name, value] of Object.entries(attributes)) {
      const isAria = name.startsWith('aria-') && name !== 'aria-describedby';
      if (value != null && (name === 'tabindex' || (isAria && !isGroup)))
        moved.set(name, `${value}`);
    }

    return moved;
  }
}
