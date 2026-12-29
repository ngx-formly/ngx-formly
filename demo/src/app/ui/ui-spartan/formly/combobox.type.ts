import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySelectOption, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { BrnCombobox } from '@spartan-ng/brain/combobox';
import { BrnPopover } from '@spartan-ng/brain/popover';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { closeWhile, guardList } from './formly-spartan-list';
import { FormlySpartanOptionProps, FormlySpartanOptionsFieldType, OptionList } from './formly-spartan-options';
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
        (valueChange)="pickItem(control, list, $event)"
        (change)="$event.stopPropagation()"
      >
        <hlm-combobox-input
          class="w-full"
          [inputId]="id"
          [placeholder]="props.placeholder ?? ''"
          [showClear]="!!props.showClear && !props.readonly"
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
                  <hlm-combobox-item [value]="option" [disabled]="!!option.disabled || !!props.readonly">{{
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
  private readonly combobox = viewChild.required(BrnCombobox);
  private readonly popover = viewChild.required(BrnPopover);

  /** An app can set another comparator in spartan's config, for its own values. */
  protected readonly isSameOption = (a: FormlySelectOption, b: FormlySelectOption | null): boolean => a === b;

  constructor() {
    super();
    guardList(this.combobox, () => this.field);
    closeWhile(() => !!this.props.readonly || this.formControl.disabled, this.popover);
    // A click opens the list, also when the field is read-only. Capture, so this runs before spartan's listener.
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener(
      'click',
      (event) => {
        if (this.props.readonly) {
          event.stopPropagation();
          this.props.click?.(this.field, event);
        }
      },
      true,
    );
  }

  protected pickItem(control: FormlySpartanValue, list: OptionList, option: FormlySelectOption | null): void {
    if (this.props.readonly) {
      // An option can still be clicked until the next render after the field became read-only.
      this.combobox().value.set(this.findOption(list, control.value()) ?? null);
    } else {
      this.pickOption(control, list, option);
    }
  }

  protected get emptyText(): string {
    return this.props.emptyText ?? 'No results found.';
  }
}
