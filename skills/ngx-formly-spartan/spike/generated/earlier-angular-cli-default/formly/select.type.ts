import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  Renderer2,
  viewChild,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import {
  FormlyFieldSelectProps,
  FormlySelectOption,
  FormlySelectOptionsPipe,
} from '@ngx-formly/core/select';
import { BrnSelect, BrnSelectMultiple } from '@spartan-ng/brain/select';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';

interface SelectProps extends FormlySpartanFieldProps, FormlyFieldSelectProps {
  multiple?: boolean;
  compareWith?: (optionValue: any, value: any) => boolean;
}

type ItemToString = (value: unknown) => string;

@Component({
  selector: 'formly-spartan-select',
  imports: [
    AsyncPipe,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    HlmSelectImports,
    ReactiveFormsModule,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanSelect)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The items are repeated because spartan only finds the ones declared inside its own select element.
  template: `
    @let options = (props.options | formlySelectOptions: field | async) ?? [];
    @if (props.multiple) {
      <hlm-select-multiple
        moveAria
        [id]="id + '-container'"
        [itemToString]="itemToStringFor(options)"
        [isItemEqualToValue]="isItemEqualToValue"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        [formlySpartanFocus]="field"
        (valueChange)="onValueChange($event)"
        (focusout)="onFocusOut()"
      >
        <hlm-select-trigger class="w-full" [buttonId]="id">
          <hlm-select-value [placeholder]="placeholderFor(options)" />
        </hlm-select-trigger>
        <hlm-select-content *hlmSelectPortal>
          @for (option of options; track $index) {
            @if (option.group) {
              <hlm-select-group>
                <hlm-select-label>{{ option.label }}</hlm-select-label>
                @for (item of option.group; track $index) {
                  <hlm-select-item [value]="item.value" [disabled]="!!item.disabled">{{
                    item.label
                  }}</hlm-select-item>
                }
              </hlm-select-group>
            } @else {
              <hlm-select-item [value]="option.value" [disabled]="!!option.disabled">{{
                option.label
              }}</hlm-select-item>
            }
          }
        </hlm-select-content>
      </hlm-select-multiple>
    } @else {
      <hlm-select
        moveAria
        [id]="id + '-container'"
        [itemToString]="itemToStringFor(options)"
        [isItemEqualToValue]="isItemEqualToValue"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        [formlySpartanFocus]="field"
        (valueChange)="onValueChange($event)"
        (focusout)="onFocusOut()"
      >
        <hlm-select-trigger class="w-full" [buttonId]="id">
          <hlm-select-value [placeholder]="placeholderFor(options)" />
        </hlm-select-trigger>
        <hlm-select-content *hlmSelectPortal>
          @for (option of options; track $index) {
            @if (option.group) {
              <hlm-select-group>
                <hlm-select-label>{{ option.label }}</hlm-select-label>
                @for (item of option.group; track $index) {
                  <hlm-select-item [value]="item.value" [disabled]="!!item.disabled">{{
                    item.label
                  }}</hlm-select-item>
                }
              </hlm-select-group>
            } @else {
              <hlm-select-item [value]="option.value" [disabled]="!!option.disabled">{{
                option.label
              }}</hlm-select-item>
            }
          }
        </hlm-select-content>
      </hlm-select>
    }
  `,
})
export class FormlySpartanSelect extends FormlySpartanFieldType<FieldTypeConfig<SelectProps>> {
  private readonly document = inject(DOCUMENT);
  private readonly single = viewChild(BrnSelect);
  private readonly multiple = viewChild(BrnSelectMultiple);
  private readonly select = computed(() => this.single() ?? this.multiple());
  private labels?: { options: FormlySelectOption[]; itemToString: ItemToString };

  constructor() {
    super();
    // In the capture phase, to run before spartan's own handler on the trigger.
    inject(Renderer2).listen(
      inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
      'keydown',
      (event: KeyboardEvent) => this.pickEmptyOption(event),
      { capture: true },
    );
  }

  protected readonly isItemEqualToValue = (optionValue: unknown, value: unknown): boolean =>
    this.props.compareWith && optionValue != null && value != null
      ? this.props.compareWith(optionValue, value)
      : Object.is(optionValue, value);

  /** Returns the same function until the options change, so spartan updates its labels only then. */
  protected itemToStringFor(options: FormlySelectOption[]): ItemToString {
    if (this.labels?.options !== options) {
      const labelOf = (value: unknown) => this.findOption(options, value)?.label;
      this.labels = {
        options,
        // With `multiple`, spartan passes the whole selection for the trigger and one value for an item.
        itemToString: (value) =>
          Array.isArray(value) && value === this.multiple()?.value()
            ? value.map(labelOf).filter(Boolean).join(', ')
            : (labelOf(value) ?? ''),
      };
    }
    return this.labels.itemToString;
  }

  /** spartan shows the placeholder for null, undefined and '', also when an option has that value. */
  protected placeholderFor(options: FormlySelectOption[]): string {
    const select = this.single();
    const option = select && !select.hasValue() && this.findOption(options, select.value());
    return (option ? option.label : this.props.placeholder) ?? '';
  }

  /** The form also emits here when it writes a value, but the user can only pick while the list is open. */
  protected onValueChange(value: unknown): void {
    if (this.select()?.isExpanded()) this.reportChange(value);
  }

  /** spartan marks the control as touched only when the list closes. */
  protected onFocusOut(): void {
    if (!this.select()?.isExpanded()) this.formControl.markAsTouched();
  }

  /** With Enter or Space, spartan closes the list without selecting a null or undefined option. */
  private pickEmptyOption(event: KeyboardEvent): void {
    const select = this.select();
    if (!select?.isExpanded() || (event.key !== 'Enter' && event.key !== ' ')) return;
    if (event.key === ' ' && select.keyManager.isTyping()) return;
    const item = select.keyManager.activeItem;
    if (!item || item.disabled || item.value() != null) return;
    event.preventDefault();
    event.stopPropagation();
    this.document.getElementById(item.id())?.click();
  }

  private findOption(
    options: FormlySelectOption[],
    value: unknown,
  ): FormlySelectOption | undefined {
    return options
      .flatMap((option) => option.group ?? [option])
      .find((option) => this.isItemEqualToValue(option.value, value));
  }
}
