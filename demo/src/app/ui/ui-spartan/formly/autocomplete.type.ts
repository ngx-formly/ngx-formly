import { AsyncPipe } from '@angular/common';
import {
  afterEveryRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySelectOption, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { BrnAutocomplete, injectBrnAutocompleteConfig } from '@spartan-ng/brain/autocomplete';
import { HlmAutocompleteImports } from '@spartan-ng/helm/autocomplete';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import {
  FormlySpartanOptionProps,
  FormlySpartanOptionsFieldType,
  OptionGroup,
  OptionList,
} from './formly-spartan-options';
import { FormlySpartanValue } from './formly-spartan-value';

/** The model is the value of the option with the typed label, otherwise the typed text. */
export interface FormlySpartanAutocompleteProps extends FormlySpartanOptionProps {
  /** Highlights the first match while the user types. */
  autoHighlight?: boolean;
  /** Shows the search icon. True by default. */
  showSearch?: boolean;
  /** Shows a button that clears the value. */
  showClear?: boolean;
  /** Shown when no option matches the text. */
  emptyText?: string;
}

@Component({
  selector: 'formly-spartan-autocomplete',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmAutocompleteImports,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanAutocomplete)],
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
      <!-- spartan shows the search in the input, so it needs the text as well. -->
      @let text = textForValue(list, control.value());
      <hlm-autocomplete
        [autoHighlight]="autoHighlight"
        [itemToString]="itemToString"
        [isItemEqualToValue]="isSameItem"
        [value]="shownItem(list, control.value(), text)"
        [search]="text"
        [disabled]="control.disabled()"
        (searchChange)="enterText(list, $event)"
        (valueChange)="enterItem(list, $event)"
        (closed)="search.set('')"
        (change)="$event.stopPropagation()"
      >
        <hlm-autocomplete-input
          [inputId]="id"
          [placeholder]="props.placeholder ?? ''"
          [showSearch]="props.showSearch ?? true"
          [showClear]="!!props.showClear && !props.readonly"
        />
        <hlm-autocomplete-content *hlmAutocompletePortal>
          <hlm-autocomplete-empty>{{ emptyText }}</hlm-autocomplete-empty>
          <div hlmAutocompleteList>
            @for (group of matches(list, search()); track $index) {
              <div hlmAutocompleteGroup>
                @if (group.label) {
                  <div hlmAutocompleteLabel>{{ group.label }}</div>
                }
                @for (option of group.options; track option) {
                  <hlm-autocomplete-item [value]="option" [disabled]="!!option.disabled || !!props.readonly">{{
                    option.label
                  }}</hlm-autocomplete-item>
                }
              </div>
            }
          </div>
        </hlm-autocomplete-content>
      </hlm-autocomplete>
    </div>
  `,
})
export class FormlySpartanAutocomplete extends FormlySpartanOptionsFieldType<
  FieldTypeConfig<FormlySpartanAutocompleteProps>
> {
  private readonly config = injectBrnAutocompleteConfig();
  private readonly control = viewChild.required(FormlySpartanValue);
  private readonly autocomplete = viewChild.required(BrnAutocomplete);
  /** The text the user typed or picked, and the value and options it was for. */
  private typed?: { text: string; value: unknown; list: OptionList; isOption: boolean };

  /** Filters the options while the list is open. */
  protected readonly search = signal('');

  protected get autoHighlight(): boolean {
    return this.props.autoHighlight ?? this.config.autoHighlight;
  }

  protected get emptyText(): string {
    return this.props.emptyText ?? 'No results found.';
  }

  protected readonly isSameItem = Object.is;

  /** spartan passes an option for each item, and for the input also the typed text. */
  protected readonly itemToString = (item: unknown): string =>
    typeof item === 'string' ? item : this.labelOf(item as FormlySelectOption);

  constructor() {
    super();
    afterEveryRender(() => {
      this.matchLateOptions();
      this.updateSearch();
      this.dropRemovedHighlight();
      // The field can become read-only while its list is open.
      if (this.props.readonly) {
        this.autocomplete().close();
      }
    });
    // spartan opens the list and clears the value from the keyboard, also when the input is read-only.
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener(
      'keydown',
      (event) => {
        if (!this.props.readonly) {
          return;
        }
        const isOpen = (event.target as Element).getAttribute('aria-expanded') === 'true';
        if (event.key === 'Enter' && isOpen) {
          // The list closes with the next render. Until then, Enter picks nothing and doesn't submit the form.
          event.preventDefault();
          event.stopPropagation();
        } else if (['ArrowDown', 'ArrowUp', 'Escape'].includes(event.key)) {
          event.stopPropagation();
        }
      },
      true,
    );
  }

  protected textForValue(list: OptionList, value: unknown): string {
    if (this.typed && !Object.is(this.typed.value, value)) {
      this.typed = undefined;
    }
    const option = this.findOption(list, value);
    const label = option && this.labelOf(option);
    if (this.typed) {
      // Keep the text as typed: another option can have it as its value, or an empty text can stand for "None".
      // New options can have another label for the value, for example in another language.
      const { text, isOption } = this.typed;
      return isOption && this.typed.list !== list ? (label ?? text) : text;
    }
    return label ?? (typeof value === 'string' || typeof value === 'number' ? `${value}` : '');
  }

  /** The option whose label is shown, otherwise the text. spartan then reports every option that differs from it. */
  protected shownItem(list: OptionList, value: unknown, text: string): FormlySelectOption | string | null {
    const option = this.findOption(list, value);
    return option && this.labelOf(option) === text ? option : text || null;
  }

  protected enterText(list: OptionList, text: string): void {
    if (this.props.readonly) {
      this.restoreShown(list);
      return;
    }
    this.search.set(text);
    this.storeText(list, text);
  }

  protected enterItem(list: OptionList, item: unknown): void {
    if (this.props.readonly) {
      this.restoreShown(list);
    } else if (item) {
      const option = item as FormlySelectOption;
      this.store(list, this.labelOf(option), option);
    } else {
      this.enterText(list, '');
    }
  }

  /** The list and the clear button still work until the next render after the field became read-only. */
  private restoreShown(list: OptionList): void {
    const value = this.control().value();
    const text = this.textForValue(list, value);
    this.autocomplete().value.set(this.shownItem(list, value, text));
    this.autocomplete().search.set(text);
  }

  /** The app can replace the text while the list is open. The list must not stay filtered by the old text. */
  private updateSearch(): void {
    if (this.search() && this.list) {
      const value = this.control().value();
      const text = this.textForValue(this.list, value);
      if (!this.typed) {
        this.search.set(this.findOption(this.list, value) ? '' : text);
      }
    }
  }

  /** spartan keeps an option highlighted after it left the list, and Enter would still pick it. */
  private dropRemovedHighlight(): void {
    const { keyManager, items } = this.autocomplete();
    if (keyManager.activeItem && !items().includes(keyManager.activeItem)) {
      keyManager.setActiveItem(-1);
    }
  }

  /** Options can load after the user typed the label of one. A field that is locked by then keeps its value. */
  private matchLateOptions(): void {
    const { typed, list } = this;
    if (this.props.readonly || this.control().disabled()) {
      return;
    }
    if (typed?.text && !typed.isOption && list && typed.list !== list) {
      this.storeText(list, typed.text);
    }
  }

  private storeText(list: OptionList, text: string): void {
    const option = list.options.find((item) => this.labelOf(item) === text && !item.disabled);
    this.store(list, text, option);
  }

  private store(list: OptionList, text: string, option: FormlySelectOption | undefined): void {
    const value = option ? option.value : text || this.emptyValue(list);
    this.typed = { text, value, list, isOption: !!option };
    const control = this.control();
    const current = control.value();
    if (!Object.is(value, current)) {
      // An option with the value null is a change in an empty field. An empty text isn't.
      control.pick(value, !!option || current !== undefined);
    }
  }

  protected matches({ groups }: OptionList, search: string): OptionGroup[] {
    const text = search.toLowerCase();
    if (!text) {
      return groups;
    }
    const isMatch = (option: FormlySelectOption) => this.labelOf(option).toLowerCase().includes(text);
    return groups
      .map((group) => ({ ...group, options: group.options.filter(isMatch) }))
      .filter((group) => group.options.length > 0);
  }
}
