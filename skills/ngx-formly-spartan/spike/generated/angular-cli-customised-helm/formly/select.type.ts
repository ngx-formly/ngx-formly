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
import { HlmSelectImports } from '@acme/ui/select';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import {
  FormlyFieldSelectProps,
  FormlySelectOption,
  FormlySelectOptionsPipe,
} from '@ngx-formly/core/select';
import { BrnSelectBaseToken } from '@spartan-ng/brain/select';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-field-type';
import { FormlySpartanFocus } from './formly-spartan-focus';

export interface FormlySpartanSelectProps extends FormlySpartanFieldProps, FormlyFieldSelectProps {
  multiple?: boolean;
  /** Decides whether an option is selected. Only called when both values are set. */
  compareWith?: (optionValue: any, value: any) => boolean;
}

/** What the template needs from the options, computed once per options list. */
interface SelectView {
  /** Option groups, and runs of ungrouped options as sections without a label. */
  sections: { label?: string; options: FormlySelectOption[] }[];
  options: FormlySelectOption[];
  itemToString: (value: unknown) => string;
}

/** What spartan treats as a selected value. */
const isSet = (value: unknown) => value !== null && value !== undefined && value !== '';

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
  // spartan finds the items with content queries, so both versions need their own item markup.
  template: `
    @let view = viewOf(props.options | formlySelectOptions: field | async);
    @if (props.multiple) {
      <hlm-select-multiple
        [id]="id + '-select'"
        [itemToString]="view.itemToString"
        [isItemEqualToValue]="isEqual"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        [formlySpartanFocus]="field"
        (focusLeft)="onFocusLeft()"
        (valueChange)="onValueChange($event)"
      >
        <hlm-select-trigger class="w-full" [buttonId]="id">
          <hlm-select-value [placeholder]="props.placeholder ?? ''" />
        </hlm-select-trigger>
        <hlm-select-content *hlmSelectPortal>
          @for (section of view.sections; track $index) {
            <hlm-select-group>
              @if (section.label) {
                <hlm-select-label>{{ section.label }}</hlm-select-label>
              }
              @for (option of section.options; track $index) {
                <hlm-select-item [value]="option.value" [disabled]="!!option.disabled">
                  {{ option.label }}
                </hlm-select-item>
              }
            </hlm-select-group>
          }
        </hlm-select-content>
      </hlm-select-multiple>
    } @else {
      <hlm-select
        [id]="id + '-select'"
        [itemToString]="view.itemToString"
        [isItemEqualToValue]="isEqual"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        [formlySpartanFocus]="field"
        (focusLeft)="onFocusLeft()"
        (valueChange)="onValueChange($event)"
      >
        <hlm-select-trigger class="w-full" [buttonId]="id">
          <hlm-select-value [placeholder]="placeholderFor(view.options)" />
        </hlm-select-trigger>
        <hlm-select-content *hlmSelectPortal>
          @for (section of view.sections; track $index) {
            <hlm-select-group>
              @if (section.label) {
                <hlm-select-label>{{ section.label }}</hlm-select-label>
              }
              @for (option of section.options; track $index) {
                <hlm-select-item [value]="option.value" [disabled]="!!option.disabled">
                  {{ option.label }}
                </hlm-select-item>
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
  private source?: FormlySelectOption[] | null;
  private view?: SelectView;

  constructor() {
    super();
    // Capture phase, to handle the key before spartan does.
    const unlisten = inject(Renderer2).listen(
      inject(ElementRef).nativeElement,
      'keydown',
      (event: KeyboardEvent) => this.pickEmptyOption(event),
      { capture: true },
    );
    inject(DestroyRef).onDestroy(unlisten);
  }

  protected readonly isEqual = (optionValue: unknown, value: unknown): boolean => {
    const { compareWith } = this.props;
    return compareWith && isSet(optionValue) && isSet(value)
      ? compareWith(optionValue, value)
      : Object.is(optionValue, value);
  };

  /** Returns the same view, and so the same label function, until the options change. */
  protected viewOf(source: FormlySelectOption[] | null): SelectView {
    if (!this.view || this.source !== source) {
      this.source = source;
      this.view = this.createView(source ?? []);
    }
    return this.view;
  }

  /** spartan shows the placeholder for empty values, even when an option has that value. */
  protected placeholderFor(options: FormlySelectOption[]): string {
    const value = this.select()?.value();
    const option = isSet(value) ? undefined : options.find((o) => Object.is(o.value, value));
    return option?.label ?? this.props.placeholder ?? '';
  }

  protected onValueChange(value: unknown): void {
    // Also emits when the form writes a value, but the user can only pick while the list is open.
    if (this.select()?.isExpanded()) {
      this.reportChange(value);
    }
  }

  protected onFocusLeft(): void {
    // With an open list, spartan marks the control as touched when the list closes.
    if (!this.select()?.isExpanded()) {
      this.formControl.markAsTouched();
    }
  }

  private createView(source: FormlySelectOption[]): SelectView {
    const sections: SelectView['sections'] = [];
    let ungrouped: FormlySelectOption[] | undefined;
    for (const option of source) {
      if (option.group) {
        sections.push({ label: option.label, options: option.group });
        ungrouped = undefined;
      } else if (ungrouped) {
        ungrouped.push(option);
      } else {
        ungrouped = [option];
        sections.push({ options: ungrouped });
      }
    }

    const options = sections.flatMap((section) => section.options);
    const labelOf = (value: unknown) => options.find((o) => this.isEqual(o.value, value))?.label;
    // The trigger of a multiple select passes the whole list, its items pass a single value.
    const itemToString = (value: unknown) =>
      this.props.multiple && Array.isArray(value) && !options.some((o) => o.value === value)
        ? value
            .map(labelOf)
            .filter((label) => label != null)
            .join(', ')
        : (labelOf(value) ?? '');

    return { sections, options, itemToString };
  }

  /** With Enter or Space, spartan closes the list without selecting a `null` or `undefined` option. */
  private pickEmptyOption(event: KeyboardEvent): void {
    const select = this.select();
    if (!select?.isExpanded() || (event.key !== 'Enter' && event.key !== ' ')) {
      return;
    }
    const item = select.keyManager.activeItem;
    const isSearching = event.key === ' ' && select.keyManager.isTyping();
    if (!item || item.disabled || isSearching || (item.value() ?? null) !== null) {
      return;
    }
    // Otherwise Enter opens the list again. This also keeps the event from `formlyAttributes`.
    event.preventDefault();
    event.stopPropagation();
    select.select(item.value());
    this.props.keydown?.(this.field, event);
  }
}
