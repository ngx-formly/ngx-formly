import { Component, ChangeDetectionStrategy, Type } from '@angular/core';
import { FieldType, FieldTypeConfig, FormlyFieldConfig } from '@ngx-formly/core';
import { action } from '@nativescript/core/ui/dialogs';
import { FormlyFieldProps } from '@ngx-formly/nativescript/form-field';
import { FormlyFieldSelectProps } from '@ngx-formly/core/select';

interface SelectProps extends FormlyFieldProps, FormlyFieldSelectProps {}

export interface FormlySelectFieldConfig extends FormlyFieldConfig<SelectProps> {
  type: 'select' | Type<FormlyFieldSelect>;
}

@Component({
  selector: 'formly-field-ns-select',
  template: `
    @if (props.options | formlySelectOptions: field | async; as options) {
      <Button (tap)="tap(options)" [text]="selectedItem(options)"></Button>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class FormlyFieldSelect extends FieldType<FieldTypeConfig<SelectProps>> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- The public select methods retain consumer-defined option objects.
  tap(options: any[]) {
    // Without a cancel button NativeScript's Android dialog resolves '' when dismissed, which would match
    // an option with an empty label. An explicit cancel text that no option uses makes a dismissal distinguishable.
    let cancelButtonText = 'Cancel';
    while (options.some((o) => o.label === cancelButtonText)) {
      cancelButtonText += ' ';
    }
    action({ title: this.props.label, cancelButtonText, actions: options.map((o) => o.label) }).then(
      (selectedAction) => {
        const selected = options.find((o) => o.label === selectedAction);
        if (selected) {
          this.formControl.patchValue(selected.value);
        }
      },
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- The public select methods retain consumer-defined option objects.
  selectedItem(options: any[]) {
    if (this.formControl.value) {
      return options.find((o) => o.value === this.formControl.value).label;
    }

    return this.props.placeholder;
  }
}
