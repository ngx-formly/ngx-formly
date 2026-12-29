import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FieldWrapper } from '@ngx-formly/core';
import { HlmFieldDescription, HlmFieldLegend, HlmFieldSet } from '@spartan-ng/helm/field';
import { FormlySpartanText } from './formly-spartan-section';

@Component({
  selector: 'formly-spartan-fieldset',
  imports: [FormlySpartanText, HlmFieldDescription, HlmFieldLegend, HlmFieldSet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset hlmFieldSet [attr.aria-describedby]="props.description ? id + '-description' : null">
      @if (props.label) {
        <legend hlmFieldLegend [formlySpartanText]="props.label" [html]="props.allowHtml"></legend>
      }
      @if (props.description) {
        <p
          hlmFieldDescription
          [id]="id + '-description'"
          [formlySpartanText]="props.description"
          [html]="props.allowHtml"
        ></p>
      }
      <ng-container #fieldComponent />
    </fieldset>
  `,
})
export class FormlySpartanFieldset extends FieldWrapper {}
