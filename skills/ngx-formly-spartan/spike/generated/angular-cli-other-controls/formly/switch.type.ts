import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { HlmFieldLabel } from '@spartan-ng/helm/field';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { FormlySpartanValue } from './formly-spartan-value';

export interface FormlySpartanSwitchProps extends FormlySpartanFieldProps {
  size?: 'default' | 'sm';
}

@Component({
  selector: 'formly-spartan-switch',
  imports: [
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmFieldLabel,
    HlmSwitch,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanSwitch)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center gap-3">
      <!-- helm marks the control as touched on every toggle, so it isn't bound to it directly. -->
      <div
        class="contents"
        formlySpartanValue
        #control="formlySpartanValue"
        [id]="id + '-container'"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        [formlySpartanFocus]="field"
        (focusLeft)="control.touch()"
        (picked)="reportChange($event)"
      >
        <hlm-switch
          [inputId]="id"
          [size]="props.size ?? 'default'"
          [checked]="!!control.value()"
          [disabled]="control.disabled()"
          (checkedChange)="control.pick($event)"
        />
      </div>
      <!-- With hideLabel set to false, the wrapper shows the label instead. -->
      @if (props.label && props.hideLabel) {
        <label hlmFieldLabel class="font-normal" [id]="id + '-label'" [for]="id">
          @if (props.allowHtml) {
            <span [innerHTML]="props.label"></span>
          } @else {
            {{ props.label }}
          }
          @if (props.required && !props.hideRequiredMarker) {
            <span aria-hidden="true">*</span>
          }
        </label>
      }
    </div>
  `,
})
export class FormlySpartanSwitch extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanSwitchProps>
> {
  override defaultOptions = { props: { hideLabel: true } };
}
