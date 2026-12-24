import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FieldGroupTypeConfig, FieldType, FormlyField } from '@ngx-formly/core';
import { HlmFieldGroup } from '@spartan-ng/helm/field';

@Component({
  selector: 'formly-spartan-group',
  imports: [FormlyField, HlmFieldGroup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div hlmFieldGroup [class]="field.fieldGroupClassName ?? ''">
      @for (f of field.fieldGroup; track $index) {
        <formly-field [field]="f" />
      }
      <ng-content />
    </div>
  `,
})
export class FormlySpartanGroup extends FieldType<FieldGroupTypeConfig> {}
