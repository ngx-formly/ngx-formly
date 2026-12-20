import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { HlmInputOtp, HlmInputOtpGroup, HlmInputOtpSlot } from '@spartan-ng/helm/input-otp';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';

export interface FormlySpartanInputOtpProps extends FormlySpartanFieldProps {
  /** The number of characters, 6 by default. */
  length?: number;
  /** Hides the characters. */
  mask?: boolean;
  /** The characters the user can type, for example `[0-9]`. */
  slotPattern?: string | RegExp;
  /** The keyboard on mobile devices, `numeric` by default. */
  inputMode?: 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search';
}

@Component({
  selector: 'formly-spartan-input-otp',
  imports: [
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmInputOtp,
    HlmInputOtpGroup,
    HlmInputOtpSlot,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanInputOtp)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      [id]="id + '-container'"
      [formlyAttributes]="field"
      [formlySpartanAttributes]="field"
      [formlySpartanFocus]="field"
    >
      <!-- The input's own change event would call props.change a second time. -->
      <hlm-input-otp
        [inputId]="id"
        [length]="length"
        [mask]="!!props.mask"
        [slotPattern]="props.slotPattern ?? null"
        [inputMode]="props.inputMode ?? 'numeric'"
        [formControl]="formControl"
        (valueChange)="reportChange($event)"
        (change)="$event.stopPropagation()"
      >
        <hlm-input-otp-group>
          @for (slot of [].constructor(length); track $index) {
            <hlm-input-otp-slot [index]="$index" />
          }
        </hlm-input-otp-group>
      </hlm-input-otp>
    </div>
  `,
})
export class FormlySpartanInputOtp extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanInputOtpProps>
> {
  protected get length(): number {
    return this.props.length ?? 6;
  }
}
