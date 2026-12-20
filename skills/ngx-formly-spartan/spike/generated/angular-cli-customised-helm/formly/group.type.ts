import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmFieldGroup } from '@acme/ui/field';
import { FieldGroupTypeConfig, FieldType, FormlyField } from '@ngx-formly/core';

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
