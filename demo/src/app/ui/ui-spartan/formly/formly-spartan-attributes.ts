import {
  afterEveryRender,
  booleanAttribute,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  Renderer2,
} from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';
import { BrnFieldA11yService } from '@spartan-ng/brain/field';
import { DISABLED_CONTROL, FOCUSABLE_CONTROLS } from './formly-spartan-focus';

/** Elements that take `aria-required`. The others, such as a slider or a group of checkboxes, have no required state. */
const ARIA_REQUIRED = '[role=radiogroup], [role=combobox], [role=checkbox], [role=switch], [role=listbox]';

/** Attributes that only work on the text box itself. */
const TEXT_BOX_ATTRIBUTES = [
  'autocapitalize',
  'autocorrect',
  'enterkeyhint',
  'inputmode',
  'maxlength',
  'minlength',
  'pattern',
  'readonly',
  'spellcheck',
];

/**
 * Moves `props.tabindex`, `props.readonly`, `props.required` and the `aria-*` and text box entries of
 * `props.attributes` from the `formlyAttributes` host to the controls inside it, where they take effect. On a group of
 * options, all but the tabindex are for the group.
 */
@Directive({ selector: '[formlySpartanAttributes]' })
export class FormlySpartanAttributes {
  readonly field = input.required<FormlyFieldConfig>({ alias: 'formlySpartanAttributes' });
  /** Whether the host is a group of options. */
  readonly optionGroup = input(false, { transform: booleanAttribute });
  /** Selector for the elements inside the host that take focus. */
  readonly controls = input(FOCUSABLE_CONTROLS);
  /** Links the description and the error, for helm controls that don't do it themselves. */
  readonly linkErrors = input(false, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private readonly a11y = inject(BrnFieldA11yService, { optional: true });
  private applied: string[] = [];
  /** The tabindex that helm gave a control, to put back when the user's is removed. */
  private readonly ownTabindex = new WeakMap<Element, string | null>();

  constructor() {
    effect(() => this.linkDescriptions());
    // Options and attributes can change, and helm can overwrite them when only its own view updates.
    afterEveryRender(() => this.moveAttributes());
  }

  private moveAttributes(): void {
    const controls = this.findControls();
    const attributes: Record<string, string | number | undefined> = this.controlAttributes();
    const names = Object.keys(attributes);

    for (const name of new Set([...names, ...this.applied])) {
      controls
        // A disabled element that isn't a form element must stay out of the tab order.
        .filter((control) => name !== 'tabindex' || !control.matches(DISABLED_CONTROL))
        .filter((control) => !TEXT_BOX_ATTRIBUTES.includes(name) || control.matches('input'))
        .forEach((control) =>
          name === 'tabindex'
            ? this.writeTabindex(control, attributes[name])
            : this.write(control, name, attributes[name]),
        );
      this.write(this.host, name, undefined);
    }
    if (!names.includes('tabindex')) {
      // A control that was disabled when the tabindex was removed gets its own back once it is enabled.
      controls
        .filter((control) => !control.matches(DISABLED_CONTROL))
        .forEach((control) => this.writeTabindex(control, undefined));
    }
    if (!this.optionGroup()) {
      this.write(this.host, 'aria-describedby', undefined);
    }
    this.applied = names;
    this.moveRequired(controls);
    this.linkDescriptions();
  }

  private moveRequired(controls: Element[]): void {
    const { attributes, required } = this.field().props ?? {};
    this.write(this.host, 'required', undefined);
    for (const element of this.optionGroup() ? [this.host] : controls) {
      if (element.matches('input:not([role]), select, textarea')) {
        this.write(element, 'required', required ? '' : undefined);
      } else if (element.matches(ARIA_REQUIRED) && attributes?.['aria-required'] == null) {
        this.write(element, 'aria-required', required ? 'true' : undefined);
      }
    }
  }

  private findControls(): Element[] {
    return Array.from(this.host.querySelectorAll(this.controls()));
  }

  private linkDescriptions(): void {
    if (!this.linkErrors()) {
      return;
    }
    const ids = this.a11y?.describedBy() ?? undefined;
    const elements = this.optionGroup() ? [this.host] : this.findControls();
    elements.forEach((element) => this.write(element, 'aria-describedby', ids));
  }

  private controlAttributes(): Record<string, string | number> {
    const { attributes = {}, readonly, tabindex } = this.field().props ?? {};
    const result: Record<string, string | number> = {};
    const controlTabindex = attributes['tabindex'] ?? tabindex;
    if (controlTabindex != null) {
      result['tabindex'] = controlTabindex;
    }
    if (!this.optionGroup()) {
      if (readonly) {
        result['readonly'] = '';
      }
      for (const [name, value] of Object.entries(attributes)) {
        // spartan manages aria-describedby itself.
        if (name.startsWith('aria-') && name !== 'aria-describedby' && value != null) {
          result[name] = value;
        } else if (TEXT_BOX_ATTRIBUTES.includes(name.toLowerCase()) && value != null) {
          result[name.toLowerCase()] = value;
        }
      }
    }
    return result;
  }

  private writeTabindex(control: Element, value: string | number | undefined): void {
    if (value !== undefined) {
      if (!this.ownTabindex.has(control)) {
        this.ownTabindex.set(control, control.getAttribute('tabindex'));
      }
      this.write(control, 'tabindex', value);
    } else if (this.ownTabindex.has(control)) {
      this.write(control, 'tabindex', this.ownTabindex.get(control) ?? undefined);
      this.ownTabindex.delete(control);
    }
  }

  private write(element: Element, name: string, value: string | number | undefined): void {
    if (value === undefined) {
      this.renderer.removeAttribute(element, name);
    } else if (element.getAttribute(name) !== `${value}`) {
      this.renderer.setAttribute(element, name, `${value}`);
    }
  }
}
