import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { HlmTextarea } from '@acme/ui/textarea';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-field-type';

@Component({
  selector: 'formly-spartan-textarea',
  imports: [FormlyAttributes, HlmTextarea, ReactiveFormsModule],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanTextarea)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <textarea
      hlmTextarea
      [id]="id"
      [rows]="props.rows ?? 1"
      [cols]="props.cols ?? 1"
      [formControl]="formControl"
      [formlyAttributes]="field"
    ></textarea>
  `,
})
export class FormlySpartanTextarea extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanFieldProps>
> {}
