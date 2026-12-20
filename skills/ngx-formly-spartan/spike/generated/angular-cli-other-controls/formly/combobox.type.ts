import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { injectBrnComboboxConfig } from '@spartan-ng/brain/combobox';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { FormlySpartanOptionProps, FormlySpartanOptionsFieldType } from './formly-spartan-options';
import { FormlySpartanValue } from './formly-spartan-value';

/** The model is the value of the selected option, or with `multiple` a list of values. */
export interface FormlySpartanComboboxProps extends FormlySpartanOptionProps {
  multiple?: boolean;
  /** Highlights the first match while the user types. */
  autoHighlight?: boolean;
  /** Shows a button that clears the value. Not used with `multiple`. */
  showClear?: boolean;
  /** Shown when no option matches the search. */
  emptyText?: string;
  /** Accessible names of the buttons. Not used with `multiple`. */
  triggerAriaLabel?: string;
  clearAriaLabel?: string;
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
      linkErrors
      [formlySpartanFocus]="field"
      controls="input"
      (focusLeft)="control.touch()"
      (picked)="reportChange($event)"
    >
      <!-- spartan finds the items with content queries, so both versions need their own. -->
      @if (props.multiple) {
        @let selected = findOptions(list, control.value());
        <hlm-combobox-multiple
          [autoHighlight]="autoHighlight"
          [itemToString]="labelOf"
          [isItemEqualToValue]="isSame"
          [value]="selected"
          [disabled]="control.disabled()"
          (valueChange)="control.pick(pickedValues(list, control.value(), $any($event)))"
          (change)="$event.stopPropagation()"
        >
          <hlm-combobox-chips>
            <ng-container *hlmComboboxValues>
              @for (option of selected; track option) {
                <hlm-combobox-chip [value]="option">{{ option.label }}</hlm-combobox-chip>
              }
            </ng-container>
            <input
              hlmComboboxChipInput
              [id]="id"
              [placeholder]="selected.length ? '' : (props.placeholder ?? '')"
            />
          </hlm-combobox-chips>
          <hlm-combobox-content *hlmComboboxPortal>
            <hlm-combobox-empty>{{ emptyText }}</hlm-combobox-empty>
            <div hlmComboboxList>
              @for (group of list.groups; track $index) {
                <div hlmComboboxGroup>
                  @if (group.label) {
                    <div hlmComboboxLabel>{{ group.label }}</div>
                  }
                  @for (option of group.options; track $index) {
                    <hlm-combobox-item [value]="option" [disabled]="!!option.disabled">{{
                      option.label
                    }}</hlm-combobox-item>
                  }
                </div>
              }
            </div>
          </hlm-combobox-content>
        </hlm-combobox-multiple>
      } @else {
        <hlm-combobox
          [autoHighlight]="autoHighlight"
          [itemToString]="labelOf"
          [isItemEqualToValue]="isSame"
          [value]="findOption(list, control.value()) ?? null"
          [disabled]="control.disabled()"
          (valueChange)="control.pick($any($event)?.value)"
          (change)="$event.stopPropagation()"
        >
          <hlm-combobox-input
            [inputId]="id"
            [placeholder]="props.placeholder ?? ''"
            [showClear]="!!props.showClear"
            [triggerAriaLabel]="props.triggerAriaLabel ?? 'Toggle options'"
            [clearAriaLabel]="props.clearAriaLabel ?? 'Clear selection'"
          />
          <hlm-combobox-content *hlmComboboxPortal>
            <hlm-combobox-empty>{{ emptyText }}</hlm-combobox-empty>
            <div hlmComboboxList>
              @for (group of list.groups; track $index) {
                <div hlmComboboxGroup>
                  @if (group.label) {
                    <div hlmComboboxLabel>{{ group.label }}</div>
                  }
                  @for (option of group.options; track $index) {
                    <hlm-combobox-item [value]="option" [disabled]="!!option.disabled">{{
                      option.label
                    }}</hlm-combobox-item>
                  }
                </div>
              }
            </div>
          </hlm-combobox-content>
        </hlm-combobox>
      }
    </div>
  `,
})
export class FormlySpartanCombobox extends FormlySpartanOptionsFieldType<
  FieldTypeConfig<FormlySpartanComboboxProps>
> {
  private readonly config = injectBrnComboboxConfig();

  protected readonly isSame = Object.is;

  protected get autoHighlight(): boolean {
    return this.props.autoHighlight ?? this.config.autoHighlight;
  }

  protected get emptyText(): string {
    return this.props.emptyText ?? 'No results found.';
  }
}
