import { AbstractControl, UntypedFormArray, UntypedFormGroup, ValidatorFn } from '@angular/forms';
import { Subscription } from 'rxjs';
import { isLeafControl } from '../extensions/field-form/utils';
import { FormlyFieldConfig, FormlyFieldConfigCache, FormlyValueChangeEvent } from '../models';
import { assignFieldValue, getField, getFieldValue, isNil } from '../utils';
import { getFullKeyPath, PendingField } from './pending-field';

function getDisabledControls(field: FormlyFieldConfigCache): AbstractControl[] {
  if (field?.fieldGroup) {
    return field.fieldGroup.flatMap(getDisabledControls);
  }

  return field?.formControl?.disabled ? [field.formControl] : [];
}

/** Finds the field that replaces a previous one. Returns undefined if there is none, so that its key was removed. */
function findNewField(root: FormlyFieldConfigCache, previous: FormlyFieldConfigCache): FormlyFieldConfig | undefined {
  const path = getFullKeyPath(previous);
  const field = getField(root, path.join('.'));
  if (field) {
    return field;
  }

  // The rows of an array, and the fields that a type brings itself, are only known after the build.
  const hasParent = path.some((_, i) => i > 0 && !!getField(root, path.slice(0, i).join('.')));

  return hasParent ? previous : undefined;
}

/** The forms that contain the form. Angular keeps the parent of a control that is removed. */
function getAncestors(form: AbstractControl | undefined): AbstractControl[] {
  const parent = form?.parent;

  return parent && Object.values(parent.controls).includes(form) ? [parent, ...getAncestors(parent)] : [];
}

/** Keeps the form invalid while it is incomplete, and remembers what the application does with it meanwhile. */
export class PendingFormState {
  /** Follows the controls of the previous fields, which are not displayed while the form waits for the new ones. */
  private controlChanges = new Subscription();
  private lastChange?: FormlyValueChangeEvent;
  /** The model that `lastChange` was written to. */
  private changedModel?: unknown;
  private fieldsMarked = false;
  private invalidForm?: AbstractControl;
  // Every form component adds its own validators, because several of them can share a form.
  private readonly formValidator = () => ({ formlyLoading: true });
  /** The forms that contain the invalid form. */
  private ancestors: AbstractControl[] = [];
  private readonly ancestorValidator = (form: AbstractControl) =>
    this.isIgnoredByAncestors() && getAncestors(this.invalidForm).includes(form) ? { formlyLoading: true } : null;

  get isPending() {
    return !!this.invalidForm;
  }

  /** Whether the form was added to another form, or removed from it. */
  get ancestorsChanged() {
    const ancestors = getAncestors(this.invalidForm);

    return ancestors.length !== this.ancestors.length || ancestors.some((form, i) => form !== this.ancestors[i]);
  }

  /**
   * Makes the form invalid, or removes the error if there is no form. A form that the application disabled only gets
   * the error once it is enabled.
   */
  setPending(form: AbstractControl | undefined, disabled = false) {
    if (this.invalidForm !== form) {
      if (this.invalidForm) {
        this.removeFormError(this.invalidForm, this.formValidator);
      }
      this.invalidForm = form;
      if (form && disabled) {
        form.addValidators(this.formValidator);
      } else if (form) {
        this.addFormError(form, this.formValidator);
      }
    }
    this.updateAncestors();
  }

  /**
   * Angular disables a form when all its controls are disabled, and ignores the errors of a disabled form. A field that
   * waits has no control yet, so the forms that contain this one would be valid without it.
   */
  private isIgnoredByAncestors() {
    // The application removes the error when it disables the form itself.
    return !!this.invalidForm?.disabled && !!this.invalidForm.errors?.formlyLoading;
  }

  private updateAncestors() {
    const ancestors = getAncestors(this.invalidForm);
    this.ancestors
      .filter((form) => !ancestors.includes(form))
      .forEach((form) => this.removeFormError(form, this.ancestorValidator));
    this.ancestors = ancestors;
    ancestors.forEach((form) => {
      if (!form.hasValidator(this.ancestorValidator)) {
        form.addValidators(this.ancestorValidator);
      }
      // The validator runs with the next change of the form, but the form can already be incomplete.
      if (this.isIgnoredByAncestors() && form.enabled && !form.errors?.formlyLoading) {
        this.addFormError(form, this.ancestorValidator);
      }
    });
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

  /** Starts to follow the controls of the previous fields, while the root already has the new ones. */
  followControls(root: FormlyFieldConfigCache) {
    this.controlChanges = new Subscription();
    if (this.lastChange && this.changedModel !== root.model) {
      // The new model replaces the change.
      this.lastChange = undefined;
    }
    this.changedModel = root.model;
    this.followControl(root.form, root);
  }

  stopFollowing() {
    this.controlChanges.unsubscribe();
  }

  /** Writes the values that the application sets on the previous controls to the model, like a displayed field does. */
  private followControl(control: FormlyFieldConfigCache['formControl'], root: FormlyFieldConfigCache) {
    if (control instanceof UntypedFormGroup || control instanceof UntypedFormArray) {
      Object.values(control.controls).forEach((c) => this.followControl(c, root));
      return;
    }

    const field = control?._fields?.[0];
    if (!field || !isLeafControl(control)) {
      return;
    }

    // The model can be replaced during the load. Its values are also needed to recognize the next change.
    const modelValue: unknown = getFieldValue(field);
    if (findNewField(root, field) && !(isNil(control.value) && isNil(modelValue)) && control.value !== modelValue) {
      control.setValue(modelValue);
    }

    let previousValue: unknown = control.value;
    this.controlChanges.add(
      control.valueChanges.subscribe((controlValue: unknown) => {
        // A control also emits when it is validated or disabled, while the model can have a newer value.
        const changed = !Object.is(previousValue, controlValue);
        previousValue = controlValue;
        const newField = changed && findNewField(root, field);
        if (!newField) {
          return;
        }

        const value = (newField.parsers ?? []).reduce(
          (v: unknown, parse) => (parse as (value: unknown, field: FormlyFieldConfig) => unknown)(v, newField),
          controlValue,
        );
        assignFieldValue(field, value);
        this.lastChange = { field, value, type: 'valueChanges' };
      }),
    );
  }

  // Both set the errors directly, because an update of the validity also emits the value of the form.
  private addFormError(form: AbstractControl, validator: ValidatorFn) {
    const { errors } = form;
    form.addValidators(validator);
    if (form.asyncValidator) {
      // Stop a running check, whose result would replace the error.
      form.updateValueAndValidity({ emitEvent: false });
    }
    form.setErrors({ ...errors, ...form.errors, formlyLoading: true });
  }

  private removeFormError(form: AbstractControl, validator: ValidatorFn) {
    form.removeValidators(validator);
    if (form.asyncValidator) {
      form.updateValueAndValidity();
    } else if (!form.validator?.(form)?.formlyLoading) {
      const { formlyLoading: _, ...errors } = form.errors ?? {};
      form.setErrors(Object.keys(errors).length ? errors : null);
    }
  }
}
