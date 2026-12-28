import { AbstractControl, UntypedFormArray, UntypedFormGroup } from '@angular/forms';
import { Subscription } from 'rxjs';
import { isLeafControl } from '../extensions/field-form/utils';
import { FormlyFieldConfig, FormlyFieldConfigCache, FormlyValueChangeEvent } from '../models';
import { assignFieldValue } from '../utils';
import type { PendingField } from './pending-field';

function getDisabledControls(field: FormlyFieldConfigCache): AbstractControl[] {
  if (field?.fieldGroup) {
    return field.fieldGroup.flatMap(getDisabledControls);
  }

  return field?.formControl?.disabled ? [field.formControl] : [];
}

/** Keeps the form invalid while it is incomplete, and remembers what the application does with it meanwhile. */
export class PendingFormState {
  /** Follows the controls of the previous fields, which are not displayed while the form waits for the new ones. */
  private controlChanges = new Subscription();
  private lastChange?: FormlyValueChangeEvent;
  private fieldsMarked = false;
  private invalidForm?: AbstractControl;
  // Every form component adds its own validator, because several of them can share a form.
  private readonly formValidator = () => ({ formlyLoading: true });

  get isPending() {
    return !!this.invalidForm;
  }

  /** Makes the form invalid, or removes the error if there is no form. */
  setPending(form: AbstractControl | undefined) {
    if (this.invalidForm === form) {
      return;
    }

    if (this.invalidForm) {
      this.removeFormError(this.invalidForm);
    }
    this.invalidForm = form;
    if (form) {
      this.addFormError(form);
    }
  }

  /** Remembers the fields that were pending when the application disabled the form. */
  markDisabledFields(root: FormlyFieldConfigCache, pendingFields: PendingField[]) {
    const disabled = this.isDisabledDuringLoad(root.form);
    // Fields that are added after the form was disabled stay enabled.
    if (disabled && !this.fieldsMarked) {
      const controls = getDisabledControls(root);
      pendingFields.forEach((pendingField) => (pendingField.disabledWith ??= controls));
    }
    this.fieldsMarked = disabled;
  }

  /** The field stays enabled if the application enabled the form again. */
  isDisabled({ disabledWith }: PendingField) {
    return !!disabledWith && (!disabledWith.length || disabledWith.some((c) => c.disabled));
  }

  /**
   * Whether the application disabled the form during the load, so that the late fields have to be disabled too.
   * This removes the errors of the form, unlike disabling each of its fields.
   */
  isDisabledDuringLoad(form: AbstractControl | undefined) {
    return !!form && this.invalidForm === form && form.disabled && !form.errors?.formlyLoading;
  }

  /** Disables the fields of the first build, and those that wait for another type after it. */
  disableForm(form: AbstractControl) {
    form.disable();
    this.fieldsMarked = false;
  }

  /** Returns the last value that the application gave to a previous control during the load, once. */
  takeLastChange() {
    const change = this.lastChange;
    this.lastChange = undefined;
    return change;
  }

  /** Starts to follow the controls of the previous fields. */
  followControls(form: AbstractControl) {
    this.controlChanges = new Subscription();
    this.followControl(form);
  }

  stopFollowing() {
    this.controlChanges.unsubscribe();
  }

  /** Writes the values that the application sets on the previous controls to the model, like a displayed field does. */
  private followControl(control: FormlyFieldConfigCache['formControl']) {
    if (control instanceof UntypedFormGroup || control instanceof UntypedFormArray) {
      Object.values(control.controls).forEach((c) => this.followControl(c));
      return;
    }

    const field = control?._fields?.[0];
    if (!field || !isLeafControl(control)) {
      return;
    }

    this.controlChanges.add(
      control.valueChanges.subscribe((controlValue: unknown) => {
        const value = (field.parsers ?? []).reduce(
          (v: unknown, parse) => (parse as (value: unknown, field: FormlyFieldConfig) => unknown)(v, field),
          controlValue,
        );
        assignFieldValue(field, value);
        this.lastChange = { field, value, type: 'valueChanges' };
      }),
    );
  }

  // Both set the errors directly, because an update of the validity also emits the value of the form.
  private addFormError(form: AbstractControl) {
    const { errors } = form;
    form.addValidators(this.formValidator);
    if (form.asyncValidator) {
      // Stop a running check, whose result would replace the error.
      form.updateValueAndValidity({ emitEvent: false });
    }
    form.setErrors({ ...errors, ...form.errors, ...this.formValidator() });
  }

  private removeFormError(form: AbstractControl) {
    form.removeValidators(this.formValidator);
    if (form.asyncValidator) {
      form.updateValueAndValidity();
    } else if (!form.validator?.(form)?.formlyLoading) {
      const { formlyLoading: _, ...errors } = form.errors ?? {};
      form.setErrors(Object.keys(errors).length ? errors : null);
    }
  }
}
