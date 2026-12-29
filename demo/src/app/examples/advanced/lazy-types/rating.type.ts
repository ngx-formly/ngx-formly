import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldType, FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';

@Component({
  selector: 'formly-field-rating',
  template: `
    <input type="range" class="form-range" [formControl]="formControl" [formlyAttributes]="field" />
    <output [attr.for]="id">{{ formControl.value }} of {{ props.max }}</output>
  `,
  imports: [ReactiveFormsModule, FormlyAttributes],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RatingTypeComponent extends FieldType<FieldTypeConfig> {
  override defaultOptions = {
    defaultValue: 3,
    props: { min: 1, max: 5 },
  };
}
