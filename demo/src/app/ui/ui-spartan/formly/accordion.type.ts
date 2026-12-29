import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormlyField, FormlyFieldConfig } from '@ngx-formly/core';
import { HlmAccordion, HlmAccordionContent, HlmAccordionItem, HlmAccordionTrigger } from '@spartan-ng/helm/accordion';
import { FormlySpartanSectionLabel, FormlySpartanSectionProps, FormlySpartanSections } from './formly-spartan-section';

export interface FormlySpartanAccordionProps extends FormlySpartanSectionProps {
  /** Lets several sections be open at the same time. */
  multiple?: boolean;
}

@Component({
  selector: 'formly-spartan-accordion',
  imports: [
    FormlyField,
    FormlySpartanSectionLabel,
    HlmAccordion,
    HlmAccordionContent,
    HlmAccordionItem,
    HlmAccordionTrigger,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div hlmAccordion [type]="props.multiple ? 'multiple' : 'single'">
      @for (section of sections; track section) {
        <!-- A hidden section keeps its trigger, disabled, because spartan orders the arrow keys by creation. -->
        <div
          hlmAccordionItem
          [isOpened]="isExpanded(section)"
          [disabled]="!!section.hide || !!section.props?.disabled"
          [class]="section.hide ? 'hidden' : ''"
        >
          <hlm-accordion-trigger>
            <formly-spartan-section-label
              [text]="section.props?.label"
              [html]="section.props?.allowHtml"
              [invalid]="hasShownError(section)"
              [errorText]="props.errorText"
            />
          </hlm-accordion-trigger>
          <!-- The content hides its overflow, so leave room for the focus ring of the controls. -->
          <hlm-accordion-content class="-mx-1 px-1" (keydown)="keepFromAccordion($event)">
            <!-- Every section stays rendered: Formly connects a field to the model only once it's rendered. -->
            <formly-field [field]="section" />
          </hlm-accordion-content>
        </div>
      }
    </div>
  `,
})
export class FormlySpartanAccordion extends FormlySpartanSections<FormlySpartanAccordionProps> {
  private readonly expanded = new WeakSet<FormlyFieldConfig>();

  /**
   * Whether `props.expanded` opens the section. spartan ignores that while the section is disabled, so it waits for the
   * first time the user can use it. After that it stays the same, or the section would open again and close another one.
   */
  protected isExpanded(section: FormlyFieldConfig): boolean {
    if (!section.props?.['expanded']) {
      this.expanded.delete(section);
    } else if (!section.hide && !section.props.disabled) {
      this.expanded.add(section);
    }
    return this.expanded.has(section);
  }

  /** spartan's accordion also handles these keys inside a section, where buttons and checkboxes need them. */
  protected keepFromAccordion(event: KeyboardEvent): void {
    if (['Enter', ' ', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      event.stopPropagation();
    }
  }
}
