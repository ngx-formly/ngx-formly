import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { HlmDatePicker, HlmDatePickerTrigger, injectHlmDatePickerConfig } from '@spartan-ng/helm/date-picker';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { FormlySpartanFieldType, provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { closeWhile } from './formly-spartan-list';
import { FormlySpartanValue } from './formly-spartan-value';

/** The model is a `Date`, or the date type of the app's spartan date adapter. */
export interface FormlySpartanDatePickerProps extends FormlySpartanFieldProps {
  /** The limits of the calendar. Formly's own `min` and `max` are numbers. */
  minDate?: any;
  maxDate?: any;
  /** The date the calendar opens at while the field is empty. */
  defaultFocusedDate?: any;
  /** Shows dropdowns to choose the month or year. */
  captionLayout?: 'dropdown' | 'label' | 'dropdown-months' | 'dropdown-years';
  autoCloseOnSelect?: boolean;
  /** The text on the button for a date. */
  formatDate?: (date: any) => string;
}

@Component({
  selector: 'formly-spartan-date-picker',
  imports: [
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmDatePicker,
    HlmDatePickerTrigger,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanDatePicker)],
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
      (focusLeft)="control.touch()"
      (picked)="reportChange($event)"
    >
      <hlm-date-picker
        [date]="control.value() ?? undefined"
        [disabled]="control.disabled()"
        [minDate]="props.minDate"
        [maxDate]="props.maxDate"
        [defaultFocusedDate]="props.defaultFocusedDate"
        [captionLayout]="props.captionLayout ?? 'label'"
        [autoCloseOnSelect]="props.autoCloseOnSelect ?? config.autoCloseOnSelect"
        [formatDate]="props.formatDate ?? config.formatDate"
        (dateChange)="control.pick($event)"
      >
        <hlm-date-picker-trigger class="w-full" [buttonId]="id">{{ props.placeholder }}</hlm-date-picker-trigger>
      </hlm-date-picker>
    </div>
  `,
})
export class FormlySpartanDatePicker extends FormlySpartanFieldType<FieldTypeConfig<FormlySpartanDatePickerProps>> {
  protected readonly config = injectHlmDatePickerConfig<any>();
  private readonly datePicker = viewChild.required(HlmDatePicker);

  constructor() {
    super();
    closeWhile(
      () => this.formControl.disabled,
      () => this.datePicker().popover(),
    );
  }
}
