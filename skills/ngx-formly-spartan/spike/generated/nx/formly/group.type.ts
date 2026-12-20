import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FieldGroupTypeConfig, FieldType, FormlyField } from '@ngx-formly/core';
import { HlmFieldGroup } from '@spartan-ng/helm/field';

@Component({
  selector: 'app-formly-spartan-group',
  imports: [FormlyField, HlmFieldGroup],
  template: `
    <div hlmFieldGroup [class]="field.fieldGroupClassName ?? ''">
      @for (f of field.fieldGroup; track $index) {
        <formly-field [field]="f" />
      }
      <ng-content />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlySpartanGroup extends FieldType<FieldGroupTypeConfig> {}
