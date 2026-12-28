import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySelectOption, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { injectBrnAutocompleteConfig } from '@spartan-ng/brain/autocomplete';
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
      <hlm-autocomplete-search
        [autoHighlight]="autoHighlight"
        [itemToString]="itemToString"
        [value]="text"
        [search]="text"
        [disabled]="control.disabled()"
        (valueChange)="control.pick(valueForText(list, $event ?? ''))"
        (closed)="search.set('')"
        (change)="$event.stopPropagation()"
      >
        <hlm-autocomplete-input
          [inputId]="id"
          [placeholder]="props.placeholder ?? ''"
          [showSearch]="props.showSearch ?? true"
          [showClear]="!!props.showClear"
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
                  <hlm-autocomplete-item [value]="option" [disabled]="!!option.disabled">{{
                    option.label
                  }}</hlm-autocomplete-item>
                }
              </div>
            }
          </div>
        </hlm-autocomplete-content>
      </hlm-autocomplete-search>
    </div>
  `,
})
export class FormlySpartanAutocomplete extends FormlySpartanOptionsFieldType<
  FieldTypeConfig<FormlySpartanAutocompleteProps>
> {
  private readonly config = injectBrnAutocompleteConfig();
  /** What the user typed, with the value it stands for, and the options when it is the label of one. */
  private typed?: { text: string; value: unknown; labelIn?: OptionList };

  /** Filters the options while the list is open. */
  protected readonly search = signal('');

  protected get autoHighlight(): boolean {
    return this.props.autoHighlight ?? this.config.autoHighlight;
  }

  protected get emptyText(): string {
    return this.props.emptyText ?? 'No results found.';
  }

  /** spartan passes an option for each item, and the text for the input. */
  protected readonly itemToString = (item: unknown): string =>
    typeof item === 'string' ? item : this.labelOf(item as FormlySelectOption);

  protected textForValue(list: OptionList, value: unknown): string {
    // Keep the text as typed: another option can have it as its value, or an empty text can stand for "None".
    if (this.typed && Object.is(this.typed.value, value)) {
      const { text, labelIn } = this.typed;
      // New options can have another label for the value, for example in another language.
      return !labelIn || labelIn === list ? text : (this.optionLabel(list, value) ?? text);
    }
    return this.optionLabel(list, value) ?? `${value ?? ''}`;
  }

  private optionLabel(list: OptionList, value: unknown): string | undefined {
    const option = this.findOption(list, value);
    return option && this.labelOf(option);
  }

  protected valueForText(list: OptionList, text: string): unknown {
    const option = list.options.find((item) => this.labelOf(item) === text && !item.disabled);
    const value = option ? option.value : text || null;
    this.typed = { text, value, labelIn: option && list };
    this.search.set(text);
    return value;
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
