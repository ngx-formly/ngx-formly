import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Renderer2,
  viewChild,
  DestroyRef,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import {
  FormlyFieldSelectProps,
  FormlySelectOption,
  FormlySelectOptionsPipe,
} from '@ngx-formly/core/select';
import { BrnSelectBaseToken } from '@spartan-ng/brain/select';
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
  compareWith?: (optionValue: any, value: any) => boolean; // eslint-disable-line @typescript-eslint/no-explicit-any
}

interface OptionList {
  source: FormlySelectOption[] | null;
  /** Options in their original order. Ungrouped neighbours share a group without a label. */
  groups: { label?: string; options: FormlySelectOption[] }[];
  itemToString: (value: unknown) => string;
}

/** The values spartan treats as "nothing selected". */
const isEmpty = (value: unknown) =>
  value === null || value === undefined || value === '';

@Component({
  selector: 'app-formly-spartan-select',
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
  template: `
    @let list = optionList(props.options | formlySelectOptions: field | async);
    <!-- spartan finds the items with content queries, so both versions need their own markup. -->
    @if (props.multiple) {
      <hlm-select-multiple
        [id]="id + '-select'"
        [itemToString]="list.itemToString"
        [isItemEqualToValue]="isItemEqualToValue"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [appFormlySpartanFocus]="field"
        [appFormlySpartanAttributes]="field"
        (valueChange)="onValueChange($event)"
        (focusout)="onFocusOut()"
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
              @for (option of group.options; track $index) {
                <hlm-select-item
                  [value]="option.value"
                  [disabled]="!!option.disabled"
                  >{{ option.label }}</hlm-select-item
                >
              }
            </hlm-select-group>
          }
        </hlm-select-content>
      </hlm-select-multiple>
    } @else {
      <hlm-select
        [id]="id + '-select'"
        [itemToString]="list.itemToString"
        [isItemEqualToValue]="isItemEqualToValue"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [appFormlySpartanFocus]="field"
        [appFormlySpartanAttributes]="field"
        (valueChange)="onValueChange($event)"
        (focusout)="onFocusOut()"
      >
        <hlm-select-trigger class="w-full" [buttonId]="id">
          <hlm-select-value [placeholder]="placeholder(list)" />
        </hlm-select-trigger>
        <hlm-select-content *hlmSelectPortal>
          @for (group of list.groups; track $index) {
            <hlm-select-group>
              @if (group.label) {
                <hlm-select-label>{{ group.label }}</hlm-select-label>
              }
              @for (option of group.options; track $index) {
                <hlm-select-item
                  [value]="option.value"
                  [disabled]="!!option.disabled"
                  >{{ option.label }}</hlm-select-item
                >
              }
            </hlm-select-group>
          }
        </hlm-select-content>
      </hlm-select>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlySpartanSelect extends FormlySpartanFieldType<
  FieldTypeConfig<SelectProps>
> {
  private readonly select = viewChild(BrnSelectBaseToken);
  private currentList?: OptionList;

  constructor() {
    super();
    // Capture, to handle the key before spartan does.
    const unlisten = inject(Renderer2).listen(
      inject(ElementRef).nativeElement,
      'keydown',
      (event: KeyboardEvent) => this.selectEmptyOption(event),
      { capture: true },
    );
    inject(DestroyRef).onDestroy(unlisten);
  }

  protected readonly isItemEqualToValue = (
    optionValue: unknown,
    value: unknown,
  ): boolean =>
    this.props.compareWith && !isEmpty(optionValue) && !isEmpty(value)
      ? this.props.compareWith(optionValue, value)
      : Object.is(optionValue, value);

  /** Returns the same list, and so the same label function, until the options change. */
  protected optionList(source: FormlySelectOption[] | null): OptionList {
    if (!this.currentList || this.currentList.source !== source) {
      const groups: OptionList['groups'] = [];
      for (const option of source ?? []) {
        const last = groups.at(-1);
        if (option.group) {
          groups.push({ label: option.label, options: option.group });
        } else if (last && last.label === undefined) {
          last.options.push(option);
        } else {
          groups.push({ options: [option] });
        }
      }
      const options = groups.flatMap((group) => group.options);
      const labelOf = (value: unknown) =>
        options.find((option) => this.isItemEqualToValue(option.value, value))
          ?.label;
      this.currentList = {
        source,
        groups,
        itemToString: (value) => {
          // The trigger of a multiple select passes the whole list, each item a single value.
          const isWholeList =
            this.props.multiple &&
            Array.isArray(value) &&
            value === this.select()?.value();
          return isWholeList
            ? value
                .map(labelOf)
                .filter((label) => label !== undefined)
                .join(', ')
            : (labelOf(value) ?? '');
        },
      };
    }
    return this.currentList;
  }

  /** spartan shows the placeholder for an empty value, even when an option has that value. */
  protected placeholder(list: OptionList): string {
    const value = this.select()?.value();
    const label = isEmpty(value) ? list.itemToString(value) : '';
    return label || (this.props.placeholder ?? '');
  }

  protected onValueChange(value: unknown): void {
    // The select also emits when the form writes a value, but the user can only pick from an open list.
    if (this.select()?.isExpanded()) {
      this.reportChange(value);
    }
  }

  protected onFocusOut(): void {
    // spartan only marks the control as touched when the list closes.
    if (!this.select()?.isExpanded()) {
      this.formControl.markAsTouched();
    }
  }

  /** With Enter or Space, spartan closes the list without selecting a `null` or `undefined` option. */
  private selectEmptyOption(event: KeyboardEvent): void {
    const select = this.select();
    if (!select?.isExpanded() || !['Enter', ' '].includes(event.key)) {
      return;
    }
    const item = select.keyManager.activeItem;
    const isTyping = event.key === ' ' && select.keyManager.isTyping();
    if (!item || item.disabled || !isEmpty(item.value()) || isTyping) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    select.select(item.value());
    // The stopped event doesn't reach `formlyAttributes`.
    this.props.keydown?.(this.field, event);
  }
}
