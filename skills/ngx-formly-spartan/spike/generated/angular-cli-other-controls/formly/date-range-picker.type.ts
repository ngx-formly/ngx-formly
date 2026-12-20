import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import {
  HlmDatePickerTrigger,
  HlmDateRangePicker,
  injectHlmDateRangePickerConfig,
} from '@spartan-ng/helm/date-picker';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { FormlySpartanValue } from './formly-spartan-value';

/** The model is a list of the start and the end date. */
export interface FormlySpartanDateRangePickerProps extends FormlySpartanFieldProps {
  /** The limits of the calendar. Formly's own `min` and `max` are numbers. */
  minDate?: any;
  maxDate?: any;
  /** Shows dropdowns to choose the month or year. */
  captionLayout?: 'dropdown' | 'label' | 'dropdown-months' | 'dropdown-years';
  numberOfMonths?: number;
  autoCloseOnEndSelection?: boolean;
  /** The text on the button. The end is null until the user picks it. */
  formatDates?: (dates: [any, any]) => string;
}

@Component({
  selector: 'formly-spartan-date-range-picker',
  imports: [
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmDatePickerTrigger,
    HlmDateRangePicker,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanDateRangePicker)],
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
      (focusLeft)="dropIncompleteRange(control.value()); control.touch()"
      (picked)="reportChange($event)"
    >
      <hlm-date-range-picker
        [date]="control.value() ?? undefined"
        [disabled]="control.disabled()"
        [minDate]="props.minDate"
        [maxDate]="props.maxDate"
        [captionLayout]="props.captionLayout ?? 'label'"
        [numberOfMonths]="props.numberOfMonths ?? config.numberOfMonths"
        [autoCloseOnEndSelection]="props.autoCloseOnEndSelection ?? config.autoCloseOnEndSelection"
        [formatDates]="props.formatDates ?? config.formatDates"
        (dateChange)="control.pick($event)"
      >
        <hlm-date-picker-trigger class="w-full" [buttonId]="id">{{
          props.placeholder
        }}</hlm-date-picker-trigger>
      </hlm-date-range-picker>
    </div>
  `,
})
export class FormlySpartanDateRangePicker extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanDateRangePickerProps>
> {
  protected readonly config = injectHlmDateRangePickerConfig<any>();
  private readonly picker = viewChild.required(HlmDateRangePicker);

  /** helm keeps showing a start without an end, although the field is still empty. */
  protected dropIncompleteRange(value: unknown): void {
    if (value == null && this.picker().hasDate()) {
      this.picker().updateDate(null);
    }
  }
}
