import { ChangeDetectionStrategy, Component, ElementRef, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { HlmInputOtpImports } from '@spartan-ng/helm/input-otp';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { FormlySpartanFieldType, provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { FormlySpartanValue } from './formly-spartan-value';

export interface FormlySpartanInputOtpProps extends FormlySpartanFieldProps {
  /** The number of characters. 6 by default. */
  length?: number;
  /** Which characters are allowed, for example `[0-9]`. */
  slotPattern?: string | RegExp;
  /** Hides the characters. */
  mask?: boolean;
  /** The keyboard that phones show. `numeric` by default. */
  inputMode?: 'numeric' | 'text';
}

@Component({
  selector: 'formly-spartan-input-otp',
  imports: [
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmInputOtpImports,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanInputOtp)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      formlySpartanValue
      #control="formlySpartanValue"
      [id]="id + '-container'"
      [formControl]="formControl"
      [formlyAttributes]="field"
      [formlySpartanAttributes]="field"
      [formlySpartanFocus]="field"
      controls="input"
      (focusLeft)="control.touch()"
      (picked)="reportChange($event)"
    >
      <hlm-input-otp
        [inputId]="id"
        [length]="length"
        [slotPattern]="props.slotPattern ?? null"
        [mask]="!!props.mask"
        [inputMode]="props.inputMode ?? 'numeric'"
        [value]="textOf(control.value())"
        [disabled]="control.disabled()"
        (valueChange)="control.pick($event || null)"
        (change)="$event.stopPropagation()"
      >
        <div hlmInputOtpGroup>
          @for (slot of slots; track $index) {
            <hlm-input-otp-slot [index]="$index" />
          }
        </div>
      </hlm-input-otp>
    </div>
  `,
})
export class FormlySpartanInputOtp extends FormlySpartanFieldType<FieldTypeConfig<FormlySpartanInputOtpProps>> {
  constructor() {
    super();
    // spartan handles a paste itself, also when the input is read-only. Capture, so this runs first.
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener(
      'paste',
      (event) => this.props.readonly && event.stopPropagation(),
      true,
    );
  }

  protected get length(): number {
    return this.props.length ?? 6;
  }

  protected get slots(): unknown[] {
    return Array.from({ length: this.length });
  }

  protected textOf(value: unknown): string {
    return `${value ?? ''}`;
  }
}
