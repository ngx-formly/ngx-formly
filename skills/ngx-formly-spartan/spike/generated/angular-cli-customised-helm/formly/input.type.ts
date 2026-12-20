import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { HlmInput } from '@acme/ui/input';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-field-type';

@Component({
  selector: 'formly-spartan-input',
  imports: [FormlyAttributes, HlmInput, ReactiveFormsModule],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanInput)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Angular's number accessor only matches a static type.
  template: `
    @if (props.type === 'number') {
      <input
        uiInput
        type="number"
        [id]="id"
        [formControl]="formControl"
        [formlyAttributes]="field"
      />
    } @else {
      <input
        uiInput
        [type]="props.type || 'text'"
        [id]="id"
        [formControl]="formControl"
        [formlyAttributes]="field"
      />
    }
  `,
})
export class FormlySpartanInput extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanFieldProps>
> {}
