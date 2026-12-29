import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySelectOption, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { BrnPopover } from '@spartan-ng/brain/popover';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { closeWhile } from './formly-spartan-list';
import { FormlySpartanOptionProps, FormlySpartanOptionsFieldType } from './formly-spartan-options';
import { FormlySpartanValue } from './formly-spartan-value';

export interface FormlySpartanSelectProps extends FormlySpartanOptionProps {
  multiple?: boolean;
}

@Component({
  selector: 'formly-spartan-select',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmSelectImports,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanSelect)],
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
      (focusLeft)="control.touch()"
      (picked)="reportChange($event)"
    >
      <!-- spartan finds the items with content queries, so both versions need their own. -->
      @if (props.multiple) {
        <hlm-select-multiple
          [value]="findOptions(list, control.value())"
          [disabled]="control.disabled()"
          [itemToString]="labelsOf"
          [isItemEqualToValue]="isSameOption"
          (valueChange)="control.pick(pickedValues(list, control.value(), $event), true)"
        >
          <hlm-select-trigger class="w-full" [buttonId]="id">
            <hlm-select-value [placeholder]="props.placeholder ?? ''" />
          </hlm-select-trigger>
          <hlm-select-content *hlmSelectPortal>
            @for (group of list.groups; track $index) {
              <hlm-select-group>
                @if (group.label) {
                  <hlm-select-label>{{ group.label }}</hlm-select-label>
                }
                @for (option of group.options; track option) {
                  <hlm-select-item [value]="option" [disabled]="!!option.disabled">{{ option.label }}</hlm-select-item>
                }
              </hlm-select-group>
            }
          </hlm-select-content>
        </hlm-select-multiple>
      } @else {
        <hlm-select
          [value]="findOption(list, control.value()) ?? null"
          [disabled]="control.disabled()"
          [itemToString]="labelOf"
          [isItemEqualToValue]="isSameOption"
          (valueChange)="control.pick($event?.value, true)"
        >
          <hlm-select-trigger class="w-full" [buttonId]="id">
            <hlm-select-value [placeholder]="props.placeholder ?? ''" />
          </hlm-select-trigger>
          <hlm-select-content *hlmSelectPortal>
            @for (group of list.groups; track $index) {
              <hlm-select-group>
                @if (group.label) {
                  <hlm-select-label>{{ group.label }}</hlm-select-label>
                }
                @for (option of group.options; track option) {
                  <hlm-select-item [value]="option" [disabled]="!!option.disabled">{{ option.label }}</hlm-select-item>
                }
              </hlm-select-group>
            }
          </hlm-select-content>
        </hlm-select>
      }
    </div>
  `,
})
export class FormlySpartanSelect extends FormlySpartanOptionsFieldType<FieldTypeConfig<FormlySpartanSelectProps>> {
  private readonly popover = viewChild(BrnPopover);

  constructor() {
    super();
    closeWhile(() => this.formControl.disabled, this.popover);
  }

  /** With `multiple`, spartan passes the whole list for the trigger, and a single option for each item. */
  protected readonly labelsOf = (options: FormlySelectOption | FormlySelectOption[]): string =>
    [options].flat().map(this.labelOf).join(', ');

  /** An app can set another comparator in spartan's config, for its own values. */
  protected readonly isSameOption = (a: FormlySelectOption, b: FormlySelectOption | null): boolean => a === b;
}
