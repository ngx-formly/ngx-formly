import {
  afterEveryRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Renderer2,
  viewChild,
} from '@angular/core';
import { FieldType, FormlyAttributes, FormlyExtension, FormlyFieldConfig } from '@ngx-formly/core';
import { ButtonVariants, HlmButton, injectBrnButtonConfig } from '@spartan-ng/helm/button';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { buttons } from './formly-spartan-disabled';

export interface FormlySpartanButtonProps extends FormlySpartanFieldProps {
  /** The text on the button. `label` is shown above it. */
  text?: string;
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
  onClick?: (field: FormlyFieldConfig, event: Event) => void;
}

@Component({
  selector: 'formly-spartan-button',
  imports: [FormlyAttributes, HlmButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- The label would replace the text of the button for screen readers, so name it with both. -->
    <button
      hlmBtn
      [type]="props.type || 'button'"
      [id]="id"
      [variant]="props.variant ?? defaults.variant"
      [size]="props.size ?? defaults.size"
      [disabled]="!!props.disabled"
      [formlyAttributes]="field"
      [attr.aria-labelledby]="props.label && !props.hideLabel ? id + '-label ' + id : null"
      [attr.aria-describedby]="props.description ? id + '-description' : null"
      (click)="props.onClick?.(field, $event)"
    >
      {{ props.text }}
    </button>
  `,
})
export class FormlySpartanButton
  extends FieldType<FormlyFieldConfig<FormlySpartanButtonProps>>
  implements FormlyExtension
{
  protected readonly defaults = injectBrnButtonConfig();
  private readonly button = viewChild.required(HlmButton, { read: ElementRef });

  /** Formly calls this before it builds the field, also for a type that extends this one. */
  prePopulate(field: FormlyFieldConfig): void {
    buttons.add(field);
  }

  constructor() {
    super();
    const renderer = inject(Renderer2);
    // helm's button removes the tabindex that formlyAttributes writes, at first and when it's enabled again.
    afterEveryRender(() => {
      const tabindex = this.props.attributes?.['tabindex'] ?? this.props.tabindex;
      if (tabindex != null) {
        renderer.setAttribute(this.button().nativeElement, 'tabindex', `${tabindex}`);
      }
    });
  }
}
