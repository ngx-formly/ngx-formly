import {
  AfterViewChecked,
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  Renderer2,
} from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';

/**
 * Moves `props.tabindex` and the `aria-*` entries of `props.attributes` from the `formlyAttributes` host to the
 * controls inside it, where they take effect. On a group of options the `aria-*` attributes stay on the group.
 */
@Directive({ selector: '[formlySpartanAttributes]' })
export class FormlySpartanAttributes implements AfterViewChecked {
  readonly field = input.required<FormlyFieldConfig>({ alias: 'formlySpartanAttributes' });
  /** Whether the host is a group of options. */
  readonly optionGroup = input(false, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private applied: string[] = [];

  // Runs after each render, because options and attributes can change and helm can overwrite them.
  ngAfterViewChecked(): void {
    const controls = Array.from(this.host.querySelectorAll('button, input'));
    const attributes: Record<string, string | number | undefined> = this.controlAttributes();
    const names = Object.keys(attributes);

    for (const name of new Set([...names, ...this.applied])) {
      controls.forEach((control) => this.write(control, name, attributes[name]));
      this.write(this.host, name, undefined);
    }
    if (!this.optionGroup()) {
      this.write(this.host, 'aria-describedby', undefined);
    }
    this.applied = names;
  }

  private controlAttributes(): Record<string, string | number> {
    const { attributes = {}, tabindex } = this.field().props ?? {};
    const result: Record<string, string | number> = {};
    const controlTabindex = attributes['tabindex'] ?? tabindex;
    if (controlTabindex != null) {
      result['tabindex'] = controlTabindex;
    }
    if (!this.optionGroup()) {
      for (const [name, value] of Object.entries(attributes)) {
        // spartan manages aria-describedby itself.
        if (name.startsWith('aria-') && name !== 'aria-describedby' && value != null) {
          result[name] = value;
        }
      }
    }
    return result;
  }

  private write(element: Element, name: string, value: string | number | undefined): void {
    if (value === undefined) {
      this.renderer.removeAttribute(element, name);
    } else if (element.getAttribute(name) !== `${value}`) {
      this.renderer.setAttribute(element, name, `${value}`);
    }
  }
}
