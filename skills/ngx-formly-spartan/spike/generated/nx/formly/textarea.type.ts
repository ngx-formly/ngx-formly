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
  selector: 'app-formly-spartan-textarea',
  imports: [FormlyAttributes, HlmTextarea, ReactiveFormsModule],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanTextarea)],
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
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlySpartanTextarea extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanFieldProps>
> {}
