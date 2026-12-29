import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  inject,
  input,
  output,
  Renderer2,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes, FormlyFieldConfig } from '@ngx-formly/core';
import { HlmInput } from '@spartan-ng/helm/input';
import {
  HlmInputGroup,
  HlmInputGroupAddon,
  HlmInputGroupButton,
  HlmInputGroupInput,
  HlmInputGroupText,
} from '@spartan-ng/helm/input-group';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanFieldType, provideFormlySpartanErrorState } from './formly-spartan-error-state';

export interface FormlySpartanAddonConfig {
  text?: string;
  /** Classes for an icon. */
  class?: string;
  /** Names a button that only has an icon. */
  label?: string;
  /** Makes the add-on a button. */
  onClick?: (field: FormlyFieldConfig, event: Event) => void;
}

export interface FormlySpartanInputProps extends FormlySpartanFieldProps {
  addonLeft?: FormlySpartanAddonConfig;
  addonRight?: FormlySpartanAddonConfig;
}

/** Text, an icon or a button inside the input. */
@Component({
  selector: 'formly-spartan-addon',
  imports: [HlmInputGroupButton, HlmInputGroupText],
  hostDirectives: [{ directive: HlmInputGroupAddon, inputs: ['align'] }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (button()) {
      <button
        hlmInputGroupButton
        [disabled]="disabled()"
        [attr.aria-label]="label() || null"
        (click)="pressed.emit($event)"
      >
        @if (icon()) {
          <i [class]="icon()" aria-hidden="true"></i>
        }
        {{ text() }}
      </button>
    } @else {
      @if (icon()) {
        <i [class]="icon()" aria-hidden="true"></i>
      }
      @if (text()) {
        <span hlmInputGroupText>{{ text() }}</span>
      }
    }
  `,
})
export class FormlySpartanAddon {
  readonly text = input<string>();
  readonly icon = input<string>();
  readonly label = input<string>();
  readonly button = input(false);
  readonly disabled = input(false);
  readonly pressed = output<Event>();
}

/** Sets Formly's id on helm's group input, which has no `id` input and gives itself another one. */
@Directive({ selector: '[formlySpartanId]' })
export class FormlySpartanId implements AfterViewInit {
  readonly id = input.required<string>({ alias: 'formlySpartanId' });
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);

  ngAfterViewInit(): void {
    // spartan's own id is set by now, and it doesn't change.
    this.renderer.setAttribute(this.element, 'id', this.id());
  }
}

@Component({
  selector: 'formly-spartan-input',
  imports: [
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySpartanAddon,
    FormlySpartanId,
    HlmInput,
    HlmInputGroup,
    HlmInputGroupInput,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanInput)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Angular's number accessor only matches a static type. -->
    @if (props.addonLeft || props.addonRight) {
      <div hlmInputGroup [attr.data-disabled]="formControl.disabled ? 'true' : null">
        @if (props.type === 'number') {
          <input
            hlmInputGroupInput
            type="number"
            [formlySpartanId]="id"
            [formControl]="formControl"
            [formlyAttributes]="field"
          />
        } @else {
          <input
            hlmInputGroupInput
            [type]="props.type || 'text'"
            [formlySpartanId]="id"
            [formControl]="formControl"
            [formlyAttributes]="field"
          />
        }
        @if (shown(props.addonLeft); as addon) {
          <formly-spartan-addon
            align="inline-start"
            [text]="addon.text"
            [icon]="addon.class"
            [label]="addon.label"
            [button]="!!addon.onClick"
            [disabled]="formControl.disabled"
            (pressed)="addon.onClick?.(field, $event)"
          />
        }
        @if (shown(props.addonRight); as addon) {
          <formly-spartan-addon
            align="inline-end"
            [text]="addon.text"
            [icon]="addon.class"
            [label]="addon.label"
            [button]="!!addon.onClick"
            [disabled]="formControl.disabled"
            (pressed)="addon.onClick?.(field, $event)"
          />
        }
      </div>
    } @else if (props.type === 'number') {
      <input hlmInput type="number" [id]="id" [formControl]="formControl" [formlyAttributes]="field" />
    } @else {
      <input hlmInput [type]="props.type || 'text'" [id]="id" [formControl]="formControl" [formlyAttributes]="field" />
    }
  `,
})
export class FormlySpartanInput extends FormlySpartanFieldType<FieldTypeConfig<FormlySpartanInputProps>> {
  /** An empty add-on keeps the input in the group, for one that comes later, but shows nothing. */
  protected shown(addon?: FormlySpartanAddonConfig): FormlySpartanAddonConfig | null {
    return addon && (addon.text || addon.class || addon.onClick) ? addon : null;
  }
}
