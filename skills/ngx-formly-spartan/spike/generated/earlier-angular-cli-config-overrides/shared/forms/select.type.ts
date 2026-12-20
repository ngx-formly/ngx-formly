import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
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
import { BrnSelectBaseToken } from '@spartan-ng/brain/select';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import {
  FormlySpartanFieldType,
  provideFormlySpartanErrorState,
} from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';

export interface FormlySpartanSelectProps extends FormlySpartanFieldProps, FormlyFieldSelectProps {
  multiple?: boolean;
  compareWith?: (optionValue: any, value: any) => boolean;
}

/** The options as the template needs them, rebuilt only when Formly emits new options. */
interface SelectOptions {
  source: FormlySelectOption[] | null;
  /** Option groups, and runs of ungrouped options (without a label), in the original order. */
  sections: { label?: string; options: FormlySelectOption[] }[];
  itemToString: (value: unknown) => string;
}

@Component({
  selector: 'app-formly-spartan-select',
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
  // spartan finds the items with a content query, so each variant needs its own copy of the list.
  template: `
    @let options = prepare(props.options | formlySelectOptions: field | async);
    @if (props.multiple) {
      <hlm-select-multiple
        [id]="id + '-container'"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [appFormlySpartanAttributes]="field"
        [appFormlySpartanFocus]="field"
        [itemToString]="options.itemToString"
        [isItemEqualToValue]="isItemEqualToValue"
        (valueChange)="onValueChange($event)"
        (focusout)="onFocusOut()"
      >
        <hlm-select-trigger class="w-full" [buttonId]="id">
          <hlm-select-value [placeholder]="props.placeholder ?? ''" />
        </hlm-select-trigger>
        <hlm-select-content *hlmSelectPortal>
          @for (section of options.sections; track $index) {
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
        [id]="id + '-container'"
        [formControl]="formControl"
        [formlyAttributes]="field"
        [appFormlySpartanAttributes]="field"
        [appFormlySpartanFocus]="field"
        [itemToString]="options.itemToString"
        [isItemEqualToValue]="isItemEqualToValue"
        (valueChange)="onValueChange($event)"
        (focusout)="onFocusOut()"
      >
        <hlm-select-trigger class="w-full" [buttonId]="id">
          <hlm-select-value [placeholder]="emptyLabel(options) || props.placeholder || ''" />
        </hlm-select-trigger>
        <hlm-select-content *hlmSelectPortal>
          @for (section of options.sections; track $index) {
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
  private readonly document = inject(DOCUMENT);
  private readonly select = viewChild(BrnSelectBaseToken);
  private prepared?: SelectOptions;

  constructor() {
    super();
    // In the capture phase, to run before spartan's own handler on the trigger.
    inject(Renderer2).listen(
      inject(ElementRef).nativeElement,
      'keydown',
      (event: KeyboardEvent) => this.selectEmptyOption(event),
      { capture: true },
    );
  }

  /** Only calls `compareWith` with real values: comparators such as `a.id === b.id` throw on empty ones. */
  protected readonly isItemEqualToValue = (optionValue: unknown, value: unknown): boolean => {
    const { compareWith } = this.props;
    return compareWith && optionValue != null && value != null
      ? compareWith(optionValue, value)
      : Object.is(optionValue, value);
  };

  protected prepare(source: FormlySelectOption[] | null): SelectOptions {
    if (this.prepared?.source === source) return this.prepared;
    return (this.prepared = this.toSelectOptions(source));
  }

  /** spartan shows the placeholder for `null`, `undefined` and `''`, even when an option has that value. */
  protected emptyLabel({ sections }: SelectOptions): string | undefined {
    const select = this.select();
    if (!select || select.hasValue()) return undefined;
    const value = select.value();
    return sections
      .flatMap(({ options }) => options)
      .find((option) => Object.is(option.value, value))?.label;
  }

  /** The value also changes when the form writes it. The user can only pick while the list is open. */
  protected onValueChange(value: unknown): void {
    if (this.select()?.isExpanded()) this.reportChange(value);
  }

  /** spartan only marks the control as touched when the list closes. */
  protected onFocusOut(): void {
    if (!this.select()?.isExpanded()) this.formControl.markAsTouched();
  }

  /** With Enter or Space, spartan closes the list without selecting a `null` or `undefined` option. */
  private selectEmptyOption(event: KeyboardEvent): void {
    const select = this.select();
    if (!select?.isExpanded() || (event.key !== 'Enter' && event.key !== ' ')) return;
    if (event.key === ' ' && select.keyManager.isTyping()) return;

    const item = select.keyManager.activeItem;
    if (!item || item.disabled || item.value() != null) return;

    event.preventDefault();
    event.stopPropagation();
    this.props.keydown?.(this.field, event);
    this.document.getElementById(item.id())?.click();
  }

  private toSelectOptions(source: FormlySelectOption[] | null): SelectOptions {
    const sections: SelectOptions['sections'] = [];
    for (const option of source ?? []) {
      const previous = sections.at(-1);
      if (option.group) {
        sections.push({ label: option.label, options: option.group });
      } else if (previous && previous.label === undefined) {
        previous.options.push(option);
      } else {
        sections.push({ options: [option] });
      }
    }

    const options = sections.flatMap((section) => section.options);
    const labelOf = (value: unknown) =>
      options.find((option) => this.isItemEqualToValue(option.value, value))?.label ?? '';
    // With `multiple`, spartan passes the whole array for the trigger and single values for the items.
    const itemToString = (value: unknown) =>
      this.props.multiple && Array.isArray(value) && !options.some((o) => Object.is(o.value, value))
        ? value.map(labelOf).filter(Boolean).join(', ')
        : labelOf(value);

    return { source, sections, itemToString };
  }
}
