import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FieldWrapper } from '@ngx-formly/core';
import { HlmCard, HlmCardContent, HlmCardDescription, HlmCardHeader, HlmCardTitle } from '@spartan-ng/helm/card';
import { FormlySpartanText } from './formly-spartan-section';

@Component({
  selector: 'formly-spartan-card',
  imports: [FormlySpartanText, HlmCard, HlmCardContent, HlmCardDescription, HlmCardHeader, HlmCardTitle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      hlmCard
      [attr.role]="props.label ? 'group' : null"
      [attr.aria-labelledby]="props.label ? id + '-label' : null"
      [attr.aria-describedby]="props.description ? id + '-description' : null"
    >
      @if (props.label || props.description) {
        <div hlmCardHeader>
          @if (props.label) {
            <div hlmCardTitle [id]="id + '-label'" [formlySpartanText]="props.label" [html]="props.allowHtml"></div>
          }
          @if (props.description) {
            <p
              hlmCardDescription
              [id]="id + '-description'"
              [formlySpartanText]="props.description"
              [html]="props.allowHtml"
            ></p>
          }
        </div>
      }
      <div hlmCardContent>
        <ng-container #fieldComponent />
      </div>
    </div>
  `,
})
export class FormlySpartanCard extends FieldWrapper {}
