import { ChangeDetectionStrategy, Component, ElementRef, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FieldTypeConfig, FormlyAttributes } from '@ngx-formly/core';
import { HlmSlider } from '@spartan-ng/helm/slider';
import { FormlySpartanFieldProps } from './form-field.wrapper';
import { FormlySpartanAttributes } from './formly-spartan-attributes';
import { FormlySpartanFieldType, provideFormlySpartanErrorState } from './formly-spartan-error-state';
import { FormlySpartanFocus } from './formly-spartan-focus';
import { FormlySpartanValue } from './formly-spartan-value';

/** The model is a number, or with `range` a list of the lowest and the highest number. */
export interface FormlySpartanSliderProps extends FormlySpartanFieldProps {
  range?: boolean;
  inverted?: boolean;
  orientation?: 'horizontal' | 'vertical';
  showTicks?: boolean;
  maxTicks?: number;
  tickLabelInterval?: number;
  formatTick?: (tick: number) => string;
}

@Component({
  selector: 'formly-spartan-slider',
  imports: [
    ReactiveFormsModule,
    FormlyAttributes,
    FormlySpartanAttributes,
    FormlySpartanFocus,
    FormlySpartanValue,
    HlmSlider,
  ],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanSlider)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      formlySpartanValue
      #control="formlySpartanValue"
      [id]="id + '-container'"
      [formControl]="formControl"
      [formlyAttributes]="field"
      [formlySpartanAttributes]="field"
      linkErrors
      [formlySpartanFocus]="field"
      controls="[role=slider]"
      (focusLeft)="control.touch()"
      (picked)="reportChange($event)"
      (keydown)="$event.defaultPrevented && confirmShown(control)"
      (click)="isOnSlider($event) && confirmShown(control)"
    >
      <hlm-slider
        [id]="id"
        [aria-labelledby]="props.label && !props.hideLabel ? id + '-label' : null"
        [min]="min"
        [max]="max"
        [step]="step"
        [inverted]="!!props.inverted"
        [orientation]="props.orientation ?? 'horizontal'"
        [showTicks]="!!props.showTicks"
        [maxTicks]="props.maxTicks ?? 25"
        [tickLabelInterval]="props.tickLabelInterval ?? 2"
        [formatTick]="props.formatTick ?? formatTick"
        [value]="thumbs(control.value())"
        [disabled]="control.disabled()"
        (valueChange)="pickThumbs(control, $event)"
      />
    </div>
  `,
})
export class FormlySpartanSlider extends FormlySpartanFieldType<FieldTypeConfig<FormlySpartanSliderProps>> {
  private shown: number[] = [];
  /** Whether helm reported a value for the current key press or pointer gesture. */
  private reported = false;

  protected get min(): number {
    return this.props.min ?? 0;
  }

  protected get max(): number {
    return this.props.max ?? 100;
  }

  protected get step(): number {
    return typeof this.props.step === 'number' ? this.props.step : 1;
  }

  protected readonly formatTick = (tick: number): string => `${tick}`;

  constructor() {
    super();
    // Capture, so this runs before helm handles the event.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    for (const type of ['keydown', 'pointerdown']) {
      host.addEventListener(type, () => (this.reported = false), true);
    }
  }

  protected pickThumbs(control: FormlySpartanValue, thumbs: readonly number[]): void {
    this.reported = true;
    control.pick(this.props.range ? thumbs : thumbs[0]);
  }

  /**
   * spartan reports nothing when the user picks the number that an empty field already shows.
   * If it did report a value and the field is empty, the app rejected that value.
   */
  protected confirmShown(control: FormlySpartanValue): void {
    if (!this.reported && control.value() == null && !control.disabled()) {
      control.pick(this.props.range ? [...this.shown] : this.shown[0]);
    }
    this.reported = false;
  }

  protected isOnSlider({ target }: Event): boolean {
    return !!(target as Element).closest('[data-slot=slider-track], [data-slot=slider-thumb]');
  }

  /** helm draws a thumb per number, so an empty field shows the limits. The list stays the same until it changes. */
  protected thumbs(value: unknown): number[] {
    const empty = this.props.range ? [this.min, this.max] : [this.min];
    const values = Array.isArray(value) ? value : [value];
    const next = empty.map((limit, i) => values[i] ?? limit);
    if (next.length !== this.shown.length || next.some((number, i) => number !== this.shown[i])) {
      this.shown = next;
    }
    return this.shown;
  }
}
