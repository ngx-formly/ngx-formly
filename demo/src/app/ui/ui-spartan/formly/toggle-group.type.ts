import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySelectOption, FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { FormlySpartanOptionProps, FormlySpartanOptionsFieldType, OptionList } from './formly-spartan-options';
import { FormlySpartanValue } from './formly-spartan-value';

export interface FormlySpartanToggleGroupProps extends FormlySpartanOptionProps {
  /** Lets the user pick several options. The model is then a list. */
  multiple?: boolean;
  /** Whether the user can turn off the last option. True by default. */
  nullable?: boolean;
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm' | 'lg';
  spacing?: number;
}

@Component({
  selector: 'formly-spartan-toggle-group',
  imports: [
    AsyncPipe,
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySelectOptionsPipe,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmToggleGroupImports,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanToggleGroup)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let list = optionList(props.options | formlySelectOptions: field | async);
    <div
      class="contents"
      formlySpartanValue
      #control="formlySpartanValue"
      [formControl]="formControl"
      (picked)="reportChange($event)"
    >
      <hlm-toggle-group
        [id]="id"
        [attr.aria-labelledby]="props.label && !props.hideLabel ? id + '-label' : null"
        [type]="props.multiple ? 'multiple' : 'single'"
        [nullable]="props.nullable ?? true"
        [variant]="props.variant ?? 'default'"
        [size]="props.size ?? 'default'"
        [spacing]="props.spacing ?? 0"
        [value]="props.multiple ? findOptions(list, control.value()) : findOption(list, control.value())"
        [disabled]="control.disabled()"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        optionGroup
        linkErrors
        [formlySpartanFocus]="field"
        (focusLeft)="control.touch()"
        (valueChange)="pick(control, list, $event)"
      >
        @for (option of list.options; track $index) {
          <button
            hlmToggleGroupItem
            [id]="id + '_' + $index"
            [value]="option"
            [disabled]="!!option.disabled"
            [attr.data-matches-spartan-invalid]="spartanInvalid() ? 'true' : null"
          >
            {{ option.label }}
          </button>
        }
      </hlm-toggle-group>
    </div>
  `,
})
export class FormlySpartanToggleGroup extends FormlySpartanOptionsFieldType<
  FieldTypeConfig<FormlySpartanToggleGroupProps>
> {
  override defaultOptions = {
    props: { descriptionFirst: true, labelClass: 'gap-1 text-foreground' },
  };

  protected pick(control: FormlySpartanValue, list: OptionList, picked: unknown): void {
    if (this.props.multiple) {
      control.pick(this.pickedValues(list, control.value(), picked as FormlySelectOption[] | null));
    } else {
      this.pickOption(control, list, picked as FormlySelectOption | null);
    }
  }
}
