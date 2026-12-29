import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySelectOption, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { FormlySpartanOptionProps, FormlySpartanOptionsFieldType } from './formly-spartan-options';
import { FormlySpartanValue } from './formly-spartan-value';

export interface FormlySpartanComboboxProps extends FormlySpartanOptionProps {
  /** Shows a button that clears the value. */
  showClear?: boolean;
  /** Shown when no option matches the search. */
  emptyText?: string;
}

@Component({
  selector: 'formly-spartan-combobox',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmComboboxImports,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanCombobox)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let list = optionList(props.options | formlySelectOptions: field | async);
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
      <hlm-combobox
        [value]="findOption(list, control.value()) ?? null"
        [disabled]="control.disabled()"
        [itemToString]="labelOf"
        [isItemEqualToValue]="isSameOption"
        (valueChange)="pickOption(control, list, $event)"
        (change)="$event.stopPropagation()"
      >
        <hlm-combobox-input
          class="w-full"
          [inputId]="id"
          [placeholder]="props.placeholder ?? ''"
          [showClear]="!!props.showClear"
        />
        <hlm-combobox-content *hlmComboboxPortal>
          <hlm-combobox-empty>{{ emptyText }}</hlm-combobox-empty>
          <div hlmComboboxList>
            @for (group of list.groups; track $index) {
              <div hlmComboboxGroup>
                @if (group.label) {
                  <div hlmComboboxLabel>{{ group.label }}</div>
                }
                @for (option of group.options; track option) {
                  <hlm-combobox-item [value]="option" [disabled]="!!option.disabled">{{
                    option.label
                  }}</hlm-combobox-item>
                }
              </div>
            }
          </div>
        </hlm-combobox-content>
      </hlm-combobox>
    </div>
  `,
})
export class FormlySpartanCombobox extends FormlySpartanOptionsFieldType<FieldTypeConfig<FormlySpartanComboboxProps>> {
  /** An app can set another comparator in spartan's config, for its own values. */
  protected readonly isSameOption = (a: FormlySelectOption, b: FormlySelectOption | null): boolean => a === b;

  protected get emptyText(): string {
    return this.props.emptyText ?? 'No results found.';
  }
}
