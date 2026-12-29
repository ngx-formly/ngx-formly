import { Directive } from '@angular/core';
import { FormlyFieldConfig } from '@ngx-formly/core';
import { FormlyFieldSelectProps, FormlySelectOption } from '@ngx-formly/core/select';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanFieldType } from './formly-spartan-error-state';
import { FormlySpartanValue } from './formly-spartan-value';

export interface FormlySpartanOptionProps extends FormlySpartanFieldProps, FormlyFieldSelectProps {
  /** Decides whether an option is selected. Called only when both values are set. */
  compareWith?: (optionValue: any, value: any) => boolean;
}

export interface OptionGroup {
  label?: string;
  options: FormlySelectOption[];
}

export interface OptionList {
  source: FormlySelectOption[] | null;
  /** All options, without their groups. */
  options: FormlySelectOption[];
  groups: OptionGroup[];
}

/** Base class for types that give helm the option objects, or their indexes, instead of their values. */
@Directive()
export abstract class FormlySpartanOptionsFieldType<
  F extends FormlyFieldConfig<FormlySpartanOptionProps>,
> extends FormlySpartanFieldType<F> {
  protected list?: OptionList;
  private selected: FormlySelectOption[] = [];

  /** Always text: Formly's JSON Schema service uses the values of an enum as labels, which can be numbers. */
  protected readonly labelOf = (option: FormlySelectOption): string => `${option.label ?? ''}`;

  /** Prepares the options for the template. The result stays the same object until the options change. */
  protected optionList(source: FormlySelectOption[] | null): OptionList {
    if (this.list?.source !== source) {
      this.list = {
        source,
        options: flattenOptions(source),
        groups: groupOptions(source ?? []),
      };
    }
    return this.list!;
  }

  protected findOption({ options }: OptionList, value: unknown): FormlySelectOption | undefined {
    return options.find((option) => this.isEqual(option.value, value));
  }

  /** The options for a list of values. The result stays the same list until its content changes. */
  protected findOptions(list: OptionList, values: unknown): FormlySelectOption[] {
    const selected = (Array.isArray(values) ? values : [])
      .map((value) => this.findOption(list, value))
      .filter((option) => option !== undefined);
    if (selected.length !== this.selected.length || selected.some((option, i) => option !== this.selected[i])) {
      this.selected = selected;
    }
    return this.selected;
  }

  /** The new list of values. Keeps the values that have no option, because the user can't see or remove them. */
  protected pickedValues(
    list: OptionList,
    values: unknown,
    picked: FormlySelectOption[] | null | undefined,
  ): unknown[] {
    const added = new Set(picked);
    const kept = (Array.isArray(values) ? values : []).filter((value) => {
      const option = this.findOption(list, value);
      return !option || added.delete(option);
    });
    return [...kept, ...Array.from(added, (option) => option.value)];
  }

  /** Stores the value of the picked option, or an empty value when the user cleared it. */
  protected pickOption(
    control: FormlySpartanValue,
    list: OptionList,
    option: FormlySelectOption | null | undefined,
  ): void {
    const value = option ? option.value : this.emptyValue(list);
    if (!Object.is(value, control.value())) {
      control.pick(value, true);
    }
  }

  /** The value of a cleared field, which must not be the value of an option. */
  protected emptyValue({ options }: OptionList): null | undefined {
    return options.some(({ value }) => value === null) ? undefined : null;
  }

  private isEqual(optionValue: unknown, value: unknown): boolean {
    return isSameValue(this.props.compareWith, optionValue, value);
  }
}

const isEmpty = (value: unknown) => value === null || value === undefined || value === '';

/** Uses `compareWith` only when both values are set, because users write comparators that read their properties. */
function isSameValue(
  compareWith: FormlySpartanOptionProps['compareWith'],
  optionValue: unknown,
  value: unknown,
): boolean {
  return compareWith && !isEmpty(optionValue) && !isEmpty(value)
    ? compareWith(optionValue, value)
    : Object.is(optionValue, value);
}

/** All options, without their groups. */
export function flattenOptions(options: FormlySelectOption[] | null): FormlySelectOption[] {
  return (options ?? []).flatMap((option) => option.group ?? [option]);
}

/** Keeps the original order, and collects neighbouring ungrouped options in a group without a label. */
export function groupOptions(options: FormlySelectOption[]): OptionGroup[] {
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
