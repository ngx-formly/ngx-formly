import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import {
  HlmNativeSelect,
  HlmNativeSelectOptGroup,
  HlmNativeSelectOption,
} from '@spartan-ng/helm/native-select';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import {
  FormlySpartanOptionProps,
  FormlySpartanOptionsFieldType,
  OptionList,
} from './formly-spartan-options';
import { FormlySpartanValue } from './formly-spartan-value';

export interface FormlySpartanNativeSelectProps extends FormlySpartanOptionProps {
  size?: 'default' | 'sm';
}

@Component({
  selector: 'formly-spartan-native-select',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmNativeSelect,
    HlmNativeSelectOptGroup,
    HlmNativeSelectOption,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanNativeSelect)],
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
      linkErrors
      [formlySpartanFocus]="field"
      controls="select"
      (focusLeft)="control.touch()"
      (picked)="reportChange($event)"
    >
      <!-- A native select holds strings, so its values are the indexes of the options. -->
      @let selected = indexOf(list, control.value());
      <hlm-native-select
        class="w-full"
        [selectId]="id"
        [size]="props.size ?? 'default'"
        [value]="selected"
        [disabled]="control.disabled()"
        (valueChange)="control.pick($event ? list.options[+$event].value : null)"
        (change)="$event.stopPropagation()"
      >
        <!-- Without an empty option, the browser would show the first option for an empty field. -->
        @if (props.placeholder || !selected) {
          <option hlmNativeSelectOption value="" [selected]="!selected">
            {{ props.placeholder }}
          </option>
        }
        @for (group of list.groups; track $index) {
          @if (group.label) {
            <optgroup hlmNativeSelectOptGroup [label]="group.label">
              @for (option of group.options; track $index) {
                @let index = '' + list.options.indexOf(option);
                <option
                  hlmNativeSelectOption
                  [value]="index"
                  [selected]="index === selected"
                  [disabled]="!!option.disabled"
                >
                  {{ option.label }}
                </option>
              }
            </optgroup>
          } @else {
            @for (option of group.options; track $index) {
              @let index = '' + list.options.indexOf(option);
              <option
                hlmNativeSelectOption
                [value]="index"
                [selected]="index === selected"
                [disabled]="!!option.disabled"
              >
                {{ option.label }}
              </option>
            }
          }
        }
      </hlm-native-select>
    </div>
  `,
})
export class FormlySpartanNativeSelect extends FormlySpartanOptionsFieldType<
  FieldTypeConfig<FormlySpartanNativeSelectProps>
> {
  protected indexOf(list: OptionList, value: unknown): string {
    const option = this.findOption(list, value);
    return option ? `${list.options.indexOf(option)}` : '';
  }
}
