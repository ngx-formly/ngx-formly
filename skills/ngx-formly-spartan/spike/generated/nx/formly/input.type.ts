import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { HlmInput } from '@spartan-ng/helm/input';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-error-state';

@Component({
  selector: 'app-formly-spartan-input',
  imports: [FormlyAttributes, HlmInput, ReactiveFormsModule],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanInput)],
  template: `
    <!-- Angular's number accessor only matches a static type. -->
    @if (props.type === 'number') {
      <input
        hlmInput
        type="number"
        [id]="id"
        [formControl]="formControl"
        [formlyAttributes]="field"
      />
    } @else {
      <input
        hlmInput
        [type]="props.type || 'text'"
        [id]="id"
        [formControl]="formControl"
        [formlyAttributes]="field"
      />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlySpartanInput extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanFieldProps>
> {}
