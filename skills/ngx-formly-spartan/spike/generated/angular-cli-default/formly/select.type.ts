import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
import { BrnSelectBaseToken } from '@spartan-ng/brain/select';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';

export interface FormlySpartanSelectProps extends FormlyFieldSelectProps, FormlySpartanFieldProps {
  multiple?: boolean;
  /** Decides whether an option is selected. Called only when both values are set. */
  compareWith?: (optionValue: any, value: any) => boolean;
}

interface OptionGroup {
  label?: string;
  options: FormlySelectOption[];
}

interface OptionList {
  source: FormlySelectOption[] | null;
  options: FormlySelectOption[];
  groups: OptionGroup[];
  itemToString: (value: unknown) => string;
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
    HlmSelectImports,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanSelect)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let list = optionList(props.options | formlySelectOptions: field | async);
    <!-- spartan finds the items with content queries, so both versions need their own. -->
    @if (props.multiple) {
      <hlm-select-multiple
        [id]="id + '-container'"
        [itemToString]="list.itemToString"
        [isItemEqualToValue]="isEqual"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        [formlySpartanFocus]="field"
        (focusLeft)="onFocusLeft()"
        (valueChange)="onValueChange($event)"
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
                <hlm-select-item [value]="option.value" [disabled]="!!option.disabled">{{
                  option.label
                }}</hlm-select-item>
              }
            </hlm-select-group>
          }
        </hlm-select-content>
      </hlm-select-multiple>
    } @else {
      <hlm-select
        [id]="id + '-container'"
        [itemToString]="list.itemToString"
        [isItemEqualToValue]="isEqual"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        [formlySpartanFocus]="field"
        (focusLeft)="onFocusLeft()"
        (valueChange)="onValueChange($event)"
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
                <hlm-select-item [value]="option.value" [disabled]="!!option.disabled">{{
                  option.label
                }}</hlm-select-item>
              }
            </hlm-select-group>
          }
        </hlm-select-content>
      </hlm-select>
    }
  `,
})
export class FormlySpartanSelect extends FormlySpartanFieldType<
  FieldTypeConfig<FormlySpartanSelectProps>
> {
  private readonly select = viewChild(BrnSelectBaseToken);
  private list?: OptionList;

  constructor() {
    super();
    // Capture, so that the key is handled before spartan's own listener on the trigger.
    const unlisten = inject(Renderer2).listen(
      inject(ElementRef).nativeElement,
      'keydown',
      (event: KeyboardEvent) => this.pickEmptyValue(event),
      { capture: true },
    );
    inject(DestroyRef).onDestroy(unlisten);
  }

  protected readonly isEqual = (optionValue: unknown, value: unknown): boolean => {
    const { compareWith } = this.props;
    return compareWith && optionValue != null && value != null
      ? compareWith(optionValue, value)
      : Object.is(optionValue, value);
  };

  /** Prepares the options for the template. The result stays the same object until the options change. */
  protected optionList(source: FormlySelectOption[] | null): OptionList {
    if (this.list?.source !== source) {
      const options = (source ?? []).flatMap((option) => option.group ?? [option]);
      this.list = {
        source,
        options,
        groups: groupOptions(source ?? []),
        itemToString: (value) => this.labelOf(options, value),
      };
    }
    return this.list!;
  }

  /** spartan treats empty values as "nothing selected", so the label of such an option is shown as placeholder. */
  protected placeholder({ options }: OptionList): string {
    const value = this.select()?.value();
    const selected =
      !this.props.multiple &&
      this.select() &&
      (value === null || value === undefined || value === '')
        ? options.find((option) => Object.is(option.value, value))
        : undefined;
    return selected?.label ?? this.props.placeholder ?? '';
  }

  protected onValueChange(value: unknown): void {
    // spartan also emits when the form writes a value. The user can only pick while the list is open.
    if (this.select()?.isExpanded()) {
      this.reportChange(value);
    }
  }

  protected onFocusLeft(): void {
    // spartan marks the control as touched only when the list closes.
    if (!this.select()?.isExpanded()) {
      this.formControl.markAsTouched();
    }
  }

  /** spartan passes the whole list for the trigger of a multiple select, and a single value for each item. */
  private labelOf(options: FormlySelectOption[], value: unknown): string {
    if (
      this.props.multiple &&
      Array.isArray(value) &&
      !options.some((option) => Object.is(option.value, value))
    ) {
      return value
        .map((item) => this.findOption(options, item)?.label)
        .filter((label) => label !== undefined)
        .join(', ');
    }
    return this.findOption(options, value)?.label ?? '';
  }

  private findOption(
    options: FormlySelectOption[],
    value: unknown,
  ): FormlySelectOption | undefined {
    return options.find((option) => this.isEqual(option.value, value));
  }

  /** With the keyboard, spartan closes the list without selecting an option whose value is null or undefined. */
  private pickEmptyValue(event: KeyboardEvent): void {
    const select = this.select();
    if ((event.key !== 'Enter' && event.key !== ' ') || !select?.isExpanded()) {
      return;
    }
    // While the user types an option name, a space is part of the search.
    if (event.key === ' ' && select.keyManager.isTyping()) {
      return;
    }
    const item = select.keyManager.activeItem;
    if (!item || item.disabled || (item.value() !== null && item.value() !== undefined)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    select.select(item.value());
    // formlyAttributes no longer sees the event.
    this.props.keydown?.(this.field, event);
  }
}

/** Keeps the original order, and collects neighbouring ungrouped options in a group without a label. */
function groupOptions(options: FormlySelectOption[]): OptionGroup[] {
  const groups: OptionGroup[] = [];
  let ungrouped: OptionGroup | undefined;
  for (const option of options) {
    if (option.group) {
      groups.push({ label: option.label, options: option.group });
      ungrouped = undefined;
    } else if (ungrouped) {
      ungrouped.options.push(option);
    } else {
      ungrouped = { options: [option] };
      groups.push(ungrouped);
    }
  }
  return groups;
}
