import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronsUpDown } from '@ng-icons/lucide';
import { FieldWrapper, FormlyFieldConfig } from '@ngx-formly/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCollapsible, HlmCollapsibleContent, HlmCollapsibleTrigger } from '@spartan-ng/helm/collapsible';
import { HlmFieldDescription } from '@spartan-ng/helm/field';
import {
  FormlySpartanSectionLabel,
  FormlySpartanSectionProps,
  FormlySpartanText,
  hasShownError,
} from './formly-spartan-section';

export interface FormlySpartanCollapsibleProps extends FormlySpartanSectionProps {
  /** Whether the group is open at first. */
  expanded?: boolean;
}

@Component({
  selector: 'formly-spartan-collapsible',
  imports: [
    FormlySpartanSectionLabel,
    FormlySpartanText,
    HlmButton,
    HlmCollapsible,
    HlmCollapsibleContent,
    HlmCollapsibleTrigger,
    HlmFieldDescription,
    NgIcon,
  ],
  providers: [provideIcons({ lucideChevronsUpDown })],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div hlmCollapsible [expanded]="!!props.expanded" [disabled]="!!props.disabled">
      <button
        hlmBtn
        variant="ghost"
        hlmCollapsibleTrigger
        class="w-full justify-between"
        [disabled]="!!props.disabled"
        [attr.aria-describedby]="props.description ? id + '-description' : null"
      >
        <formly-spartan-section-label
          [text]="props.label"
          [html]="props.allowHtml"
          [invalid]="hasShownError(field)"
          [errorText]="props.errorText"
        />
        <ng-icon name="lucideChevronsUpDown" />
      </button>
      @if (props.description) {
        <p
          hlmFieldDescription
          class="px-2.5 pt-1.5"
          [id]="id + '-description'"
          [formlySpartanText]="props.description"
          [html]="props.allowHtml"
        ></p>
      }
      <div hlmCollapsibleContent class="pt-4">
        <ng-container #fieldComponent />
      </div>
    </div>
  `,
})
export class FormlySpartanCollapsible extends FieldWrapper<FormlyFieldConfig<FormlySpartanCollapsibleProps>> {
  protected readonly hasShownError = hasShownError;
}
