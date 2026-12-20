import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-error-state';

@Component({
  selector: 'formly-spartan-textarea',
  imports: [ReactiveFormsModule, FormlyAttributes, HlmTextarea],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanTextarea)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <textarea
      hlmTextarea
      [id]="id"
      [rows]="props.rows"
      [cols]="props.cols"
      [formControl]="formControl"
      [formlyAttributes]="field"
    ></textarea>
  `,
})
export class FormlySpartanTextarea extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanFieldProps>
> {
  override defaultOptions = { props: { rows: 1, cols: 1 } };
}
