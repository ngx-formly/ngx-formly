import { Component, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmAutocompleteImports } from '@spartan-ng/helm/autocomplete';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputOtpImports } from '@spartan-ng/helm/input-otp';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmSliderImports } from '@spartan-ng/helm/slider';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmToggleGroupImports } from '@spartan-ng/helm/toggle-group';

export const langs = ['English', 'French', 'Welsh'];
export const rawForm = () =>
  new FormGroup({
    sw: new FormControl(false, Validators.requiredTrue),
    slider: new FormControl([40]),
    native: new FormControl('', Validators.required),
    toggle: new FormControl(null, Validators.required),
    otp: new FormControl('', Validators.required),
    combo: new FormControl(null, Validators.required),
    auto: new FormControl(null, Validators.required),
    date: new FormControl(null, Validators.required),
    range: new FormControl(null, Validators.required),
  } as Record<string, FormControl>);

@Component({
  selector: 'app-raw-form',
  imports: [
    ReactiveFormsModule,
    HlmAutocompleteImports,
    HlmComboboxImports,
    HlmDatePickerImports,
    HlmFieldImports,
    HlmInputOtpImports,
    HlmNativeSelectImports,
    HlmSliderImports,
    HlmSwitchImports,
    HlmToggleGroupImports,
  ],
  template: ` <form [formGroup]="form()">
    <hlm-field-group>
      <hlm-field orientation="horizontal"
        ><hlm-switch inputId="r-sw" formControlName="sw" /><label hlmFieldLabel class="font-normal" for="r-sw"
          >Notifications <span aria-hidden="true">*</span></label
        ></hlm-field
      >
      <hlm-field><label hlmFieldLabel>Volume</label><hlm-slider formControlName="slider" /></hlm-field>
      <hlm-field
        ><label hlmFieldLabel for="r-native">Native select <span aria-hidden="true">*</span></label>
        <hlm-native-select class="w-full" selectId="r-native" formControlName="native"
          ><option hlmNativeSelectOption value="">Pick one</option>
          @for (l of langs; track l) {
            <option hlmNativeSelectOption [value]="l">{{ l }}</option>
          }
        </hlm-native-select>
        <hlm-field-error>This field is required</hlm-field-error></hlm-field
      >
      <hlm-field
        ><label hlmFieldLabel>Toggle group <span aria-hidden="true">*</span></label>
        <div>
          <div hlmToggleGroup type="single" formControlName="toggle">
            @for (l of langs; track l) {
              <button hlmToggleGroupItem [value]="l">{{ l }}</button>
            }
          </div>
        </div>
        <hlm-field-error>This field is required</hlm-field-error></hlm-field
      >
      <hlm-field
        ><label hlmFieldLabel for="r-otp">Code <span aria-hidden="true">*</span></label>
        <hlm-input-otp inputId="r-otp" [length]="6" formControlName="otp"
          ><hlm-input-otp-group>
            @for (i of [0, 1, 2, 3, 4, 5]; track i) {
              <hlm-input-otp-slot [index]="i" />
            }</hlm-input-otp-group
        ></hlm-input-otp>
        <hlm-field-error>This field is required</hlm-field-error></hlm-field
      >
      <hlm-field
        ><label hlmFieldLabel for="r-combo">Combobox <span aria-hidden="true">*</span></label>
        <hlm-combobox formControlName="combo"
          ><hlm-combobox-input inputId="r-combo" placeholder="Pick one" /><hlm-combobox-content *hlmComboboxPortal
            ><div hlmComboboxList>
              @for (l of langs; track l) {
                <hlm-combobox-item [value]="l">{{ l }}</hlm-combobox-item>
              }
            </div></hlm-combobox-content
          ></hlm-combobox
        >
        <hlm-field-error>This field is required</hlm-field-error></hlm-field
      >
      <hlm-field
        ><label hlmFieldLabel for="r-auto">Autocomplete <span aria-hidden="true">*</span></label>
        <hlm-autocomplete formControlName="auto"
          ><hlm-autocomplete-input inputId="r-auto" placeholder="Type here" /><hlm-autocomplete-content
            *hlmAutocompletePortal
            ><div hlmAutocompleteList>
              @for (l of langs; track l) {
                <hlm-autocomplete-item [value]="l">{{ l }}</hlm-autocomplete-item>
              }
            </div></hlm-autocomplete-content
          ></hlm-autocomplete
        >
        <hlm-field-error>This field is required</hlm-field-error></hlm-field
      >
      <hlm-field
        ><label hlmFieldLabel for="r-date">Date <span aria-hidden="true">*</span></label>
        <hlm-date-picker formControlName="date"
          ><hlm-date-picker-trigger class="w-full" buttonId="r-date"
            >Pick a date</hlm-date-picker-trigger
          ></hlm-date-picker
        >
        <hlm-field-error>This field is required</hlm-field-error></hlm-field
      >
      <hlm-field
        ><label hlmFieldLabel for="r-range">Date range <span aria-hidden="true">*</span></label>
        <hlm-date-range-picker formControlName="range"
          ><hlm-date-picker-trigger class="w-full" buttonId="r-range"
            >Pick dates</hlm-date-picker-trigger
          ></hlm-date-range-picker
        >
        <hlm-field-error>This field is required</hlm-field-error></hlm-field
      >
    </hlm-field-group>
  </form>`,
})
export class RawForm {
  readonly form = input.required<FormGroup>();
  readonly langs = langs;
}
