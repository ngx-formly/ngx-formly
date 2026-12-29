import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormlyField } from '@ngx-formly/core';
import { HlmTabs, HlmTabsContent, HlmTabsList, HlmTabsTrigger } from '@spartan-ng/helm/tabs';
import { FormlySpartanSectionLabel, FormlySpartanSectionProps, FormlySpartanSections } from './formly-spartan-section';

export interface FormlySpartanTabsProps extends FormlySpartanSectionProps {
  orientation?: 'horizontal' | 'vertical';
}

@Component({
  selector: 'formly-spartan-tabs',
  imports: [FormlyField, FormlySpartanSectionLabel, HlmTabs, HlmTabsContent, HlmTabsList, HlmTabsTrigger],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div hlmTabs [tab]="activeTab" [orientation]="props.orientation ?? 'horizontal'" (tabActivated)="openTab = $event">
      <div hlmTabsList [attr.aria-label]="props.label || null">
        @for (tab of sections; track tab) {
          @if (!tab.hide) {
            <button [hlmTabsTrigger]="tab.id!" [disabled]="!!tab.props?.disabled">
              <formly-spartan-section-label
                [text]="tab.props?.label"
                [html]="tab.props?.allowHtml"
                [invalid]="hasShownError(tab)"
                [errorText]="props.errorText"
              />
            </button>
          }
        }
      </div>
      <!-- Every tab stays rendered: Formly connects a field to the model only once it's rendered. -->
      @for (tab of sections; track tab) {
        <div [hlmTabsContent]="tab.id!" class="group-data-[orientation=horizontal]/tabs:pt-4">
          <formly-field [field]="tab" />
        </div>
      }
    </div>
  `,
})
export class FormlySpartanTabs extends FormlySpartanSections<FormlySpartanTabsProps> {
  protected openTab?: string;

  /** The open tab, or the first one the user can use when that one is hidden or disabled. */
  protected get activeTab(): string {
    const visible = this.sections.filter((tab) => !tab.hide);
    const usable = visible.filter((tab) => !tab.props?.disabled);
    // While every tab is disabled, for example during a save, the open one stays.
    const tabs = usable.length ? usable : visible;
    if (tabs.length && !tabs.some((tab) => tab.id === this.openTab)) {
      // Remembered, so that the user stays here when another tab is shown or enabled.
      this.openTab = tabs[0].id;
    }
    return this.openTab ?? '';
  }
}
