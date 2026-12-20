import { Component, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmRadioGroupImports } from '@spartan-ng/helm/radio-group';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { languages, plans, topics } from './data';

/** Written by hand, following spartan's own reactive form examples. */
@Component({
  selector: 'app-raw-form',
  imports: [
    ReactiveFormsModule,
    HlmCheckbox,
    HlmFieldImports,
    HlmInput,
    HlmRadioGroupImports,
    HlmSelectImports,
    HlmTextarea,
  ],
  template: `
    <form [formGroup]="form()">
      <hlm-field-group>
        <hlm-field data-compare="name">
          <label hlmFieldLabel for="raw-name">Name <span aria-hidden="true">*</span></label>
          <input hlmInput id="raw-name" placeholder="Ada Lovelace" formControlName="name" />
          <hlm-field-description>This is your public display name.</hlm-field-description>
          <hlm-field-error validator="required">This field is required</hlm-field-error>
        </hlm-field>
        <hlm-field data-compare="about">
          <label hlmFieldLabel for="raw-about">About you</label>
          <textarea
            hlmTextarea
            id="raw-about"
            placeholder="I'm a software engineer..."
            formControlName="about"
          ></textarea>
        </hlm-field>
        <hlm-field data-compare="language">
          <label hlmFieldLabel for="raw-language">Language <span aria-hidden="true">*</span></label>
          <hlm-select formControlName="language" [itemToString]="labelOf">
            <hlm-select-trigger class="w-full" buttonId="raw-language">
              <hlm-select-value placeholder="Select a language" />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              <hlm-select-group>
                @for (l of languages; track l.value) {
                  <hlm-select-item [value]="l.value">{{ l.label }}</hlm-select-item>
                }
              </hlm-select-group>
            </hlm-select-content>
          </hlm-select>
          <hlm-field-error validator="required">This field is required</hlm-field-error>
        </hlm-field>
        <fieldset hlmFieldSet data-compare="plan">
          <legend hlmFieldLegend variant="label">Plan <span aria-hidden="true">*</span></legend>
          <hlm-field-description>You can change your plan at any time.</hlm-field-description>
          <hlm-radio-group formControlName="plan">
            @for (p of plans; track p.value) {
              <hlm-field orientation="horizontal">
                <hlm-radio [value]="p.value" [inputId]="'raw-plan-' + p.value"
                  ><hlm-radio-indicator indicator
                /></hlm-radio>
                <label hlmFieldLabel class="font-normal" [for]="'raw-plan-' + p.value">{{ p.label }}</label>
              </hlm-field>
            }
          </hlm-radio-group>
          @if (form().controls['plan'].invalid && form().controls['plan'].touched) {
            <hlm-field-error forceShow>This field is required</hlm-field-error>
          }
        </fieldset>
        <fieldset hlmFieldSet data-compare="topics">
          <legend hlmFieldLegend variant="label">Email me about <span aria-hidden="true">*</span></legend>
          <hlm-field-group data-slot="checkbox-group">
            @for (t of topics; track t.value) {
              <hlm-field orientation="horizontal" [forceInvalid]="topicsInvalid()">
                <hlm-checkbox
                  [forceInvalid]="topicsInvalid()"
                  [inputId]="'raw-topic-' + t.value"
                  [checked]="!!form().controls['topics'].value?.includes(t.value)"
                />
                <label hlmFieldLabel class="font-normal" [for]="'raw-topic-' + t.value">{{ t.label }}</label>
              </hlm-field>
            }
          </hlm-field-group>
          @if (topicsInvalid()) {
            <hlm-field-error forceShow>This field is required</hlm-field-error>
          }
        </fieldset>
        <hlm-field data-compare="terms">
          <hlm-field orientation="horizontal">
            <hlm-checkbox inputId="raw-terms" formControlName="terms" />
            <label hlmFieldLabel class="font-normal" for="raw-terms"
              >I accept the terms <span aria-hidden="true">*</span></label
            >
          </hlm-field>
          @if (form().controls['terms'].invalid && form().controls['terms'].touched) {
            <hlm-field-error forceShow>This field is required</hlm-field-error>
          }
        </hlm-field>
      </hlm-field-group>
    </form>
  `,
})
export class RawForm {
  readonly form = input.required<FormGroup>();
  readonly languages = languages;
  readonly plans = plans;
  readonly topics = topics;
  topicsInvalid() {
    const { invalid, touched } = this.form().controls['topics'];
    return invalid && touched;
  }
  readonly labelOf = (value: unknown) => languages.find((l) => l.value === value)?.label ?? '';
}

export const rawForm = () =>
  new FormGroup({
    name: new FormControl('', Validators.required),
    about: new FormControl(''),
    language: new FormControl<string | null>(null, Validators.required),
    plan: new FormControl<string | null>(null, Validators.required),
    topics: new FormControl<string[]>([], Validators.required),
    terms: new FormControl(false, Validators.requiredTrue),
  });
