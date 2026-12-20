import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { FormlySelectOptionsPipe } from '@ngx-formly/core/select';
import { HlmToggleGroup, HlmToggleGroupItem } from '@spartan-ng/helm/toggle-group';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { FormlySpartanOptionProps, FormlySpartanOptionsFieldType } from './formly-spartan-options';
import { FormlySpartanValue } from './formly-spartan-value';

/** The model is the value of the pressed option, or with `multiple` a list of values. */
export interface FormlySpartanToggleGroupProps extends FormlySpartanOptionProps {
  multiple?: boolean;
  /** Whether the user can release the last pressed option. True by default. */
  nullable?: boolean;
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm' | 'lg';
  spacing?: number;
  orientation?: 'horizontal' | 'vertical';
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
    HlmToggleGroup,
    HlmToggleGroupItem,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanToggleGroup)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let list = optionList(props.options | formlySelectOptions: field | async);
    <div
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
        [orientation]="props.orientation ?? 'horizontal'"
        [value]="
          props.multiple
            ? findOptions(list, control.value())
            : (findOption(list, control.value()) ?? null)
        "
        [disabled]="control.disabled()"
        [formlyAttributes]="field"
        [formlySpartanAttributes]="field"
        optionGroup
        linkErrors
        [formlySpartanFocus]="field"
        (focusLeft)="control.touch()"
        (valueChange)="
          control.pick(
            props.multiple ? pickedValues(list, control.value(), $any($event)) : $any($event)?.value
          )
        "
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
}
