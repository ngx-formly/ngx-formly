import { AfterViewChecked, Directive, ElementRef, inject, input, Renderer2 } from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';

/**
 * Moves `props.tabindex` and the `aria-*` entries of `props.attributes` from the host, where `formlyAttributes`
 * writes them, to the elements they are meant for.
 */
@Directive({ selector: '[formlySpartanAttributes]' })
export class FormlySpartanAttributes implements AfterViewChecked {
  readonly field = input.required<FormlyFieldConfig>({ alias: 'formlySpartanAttributes' });

  /** `control` puts `aria-*` on the inner control, `group` keeps it on the host. The tabindex always goes inside. */
  readonly ariaTarget = input<'control' | 'group'>('control');

  private readonly renderer = inject(Renderer2);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private applied = new Set<string>();

  // Every render, because options and attributes can change and helm can overwrite them.
  ngAfterViewChecked(): void {
    const { attributes = {}, tabindex } = this.field().props ?? {};
    const controls = Array.from(this.host.querySelectorAll('input, button'));
    const ariaElements = this.ariaTarget() === 'group' ? [this.host] : controls;
    const applied = new Set<string>();

    const apply = (name: string, value: unknown, elements: Element[]) => {
      applied.add(name);
      elements.forEach((element) => this.write(element, name, `${value}`));
      if (!elements.includes(this.host)) {
        this.write(this.host, name, null);
      }
    };

    for (const [name, value] of Object.entries(attributes)) {
      // spartan manages aria-describedby.
      if (value != null && name.startsWith('aria-') && name !== 'aria-describedby') {
        apply(name, value, ariaElements);
      }
    }
    const tab = attributes['tabindex'] ?? tabindex;
    if (tab != null) {
      apply('tabindex', tab, controls);
    }

    for (const name of this.applied) {
      if (!applied.has(name)) {
        (name === 'tabindex' ? controls : ariaElements).forEach((element) =>
          this.write(element, name, null),
        );
      }
    }
    this.applied = applied;
  }

  private write(element: Element, name: string, value: string | null): void {
    if (element.getAttribute(name) === value) {
      return;
    }
    if (value === null) {
      this.renderer.removeAttribute(element, name);
    } else {
      this.renderer.setAttribute(element, name, value);
    }
  }
}
