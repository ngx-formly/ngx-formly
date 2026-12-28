import { DestroyRef, EventEmitter } from '@angular/core';
import { UntypedFormArray, UntypedFormGroup, AbstractControl, FormControl } from '@angular/forms';
import { getKeyPath, getField, getFieldValue, isNil, isObject, defineHiddenProp, observe, hasKey } from '../../utils';
import { FormlyFieldConfigCache } from '../../models';
import type { FormlySignalControl, ParentInternals } from '../../signal-forms';

// Duck-typed to keep `@angular/forms/signals/compat` out of the core bundle.
export function isSignalFormControl(control: AbstractControl | null | undefined): boolean {
  return !!control && 'fieldTree' in control && 'sourceValue' in control;
}

// `isSignalFormControl()` also matches controls supplied by the application; this only matches Formly's own.
export function isFormlySignalControl(control: unknown): control is FormlySignalControl {
  return control instanceof AbstractControl && '_formlySignalControl' in control;
}

// A plain SignalFormControl rejects the imperative API (NG01920); Formly's own control forwards it.
export function acceptsImperativeApi(control: AbstractControl | null | undefined): boolean {
  return !isSignalFormControl(control) || isFormlySignalControl(control);
}

export function isLeafControl(control: unknown): control is FormControl | FormlySignalControl {
  return control instanceof FormControl || isFormlySignalControl(control);
}

export function shouldDisable(field: FormlyFieldConfigCache): boolean {
  return field.cascadeDisabled !== false && field.formControl?.enabled && canToggleControl(field.formControl);
}

// Angular enables and disables every descendant, including supplied signal controls that reject those calls.
function canToggleControl(control: AbstractControl): boolean {
  return control instanceof UntypedFormGroup || control instanceof UntypedFormArray
    ? Object.values(control.controls).every(canToggleControl)
    : acceptsImperativeApi(control);
}

function setDisabledState(control: AbstractControl, disabled: boolean): void {
  if (canToggleControl(control)) {
    control[disabled ? 'disable' : 'enable']();
  } else if (control instanceof UntypedFormGroup || control instanceof UntypedFormArray) {
    Object.values(control.controls).forEach((child) => setDisabledState(child, disabled));
  }
}

const parentSyncedControls = new WeakSet<AbstractControl>();

// Recalculate ancestor status without running their validators or replacing errors set by the application.
function updateParentStatus(control: AbstractControl, emitEvent: boolean): void {
  (control.parent as unknown as ParentInternals | null)?._updateControlsErrors(emitEvent, control);
}

// SignalFormControl notifies its parent on value changes only, not when a rule changes its status.
// Workaround for https://github.com/angular/angular/issues/72009: remove once it is fixed.
function syncParentOnStatusChange(control: AbstractControl): void {
  if (parentSyncedControls.has(control)) {
    return;
  }
  parentSyncedControls.add(control);
  let wasDisabled = control.disabled;
  control.statusChanges.subscribe(() => {
    if (control.disabled !== wasDisabled) {
      // The value of the parent excludes disabled controls.
      control.parent?.updateValueAndValidity();
    } else {
      updateParentStatus(control, true);
    }
    wasDisabled = control.disabled;
  });
}

/** Controls that were created for a field, instead of provided by the application. */
export const createdControls = new WeakSet<AbstractControl>();

export function unregisterControl(field: FormlyFieldConfigCache, emitEvent = false) {
  if (!hasKey(field) && field.fieldGroup) {
    field.fieldGroup.forEach((f) => unregisterControl(f, emitEvent));
    return;
  }
  if (field.shareFormControl === false) {
    field._controlActive = false;
  }
  const control = field.formControl;
  if (!control) {
    // The field is still waiting for its component.
    return;
  }
  const fieldIndex = control._fields ? control._fields.indexOf(field) : -1;
  if (fieldIndex !== -1) {
    control._fields.splice(fieldIndex, 1);
  }

  const form = control.parent as FormlyFieldConfigCache['formControl'];
  if (!form) {
    return;
  }

  const opts = { emitEvent };
  if (form instanceof UntypedFormArray) {
    const key = form.controls.findIndex((c) => c === control);
    if (key !== -1) {
      form.removeAt(key, opts);
    }
  } else if (form instanceof UntypedFormGroup) {
    const paths = getKeyPath(field);
    const key = paths[paths.length - 1];
    if (form.get([key]) === control) {
      form.removeControl(key, opts);
    }
  }

  control.setParent(null);
  // A hidden row may have been attached only to hold a visible fixed-path editor.
  if (
    form instanceof UntypedFormGroup &&
    !Object.keys(form.controls).length &&
    !(form as FormlyFieldConfigCache['formControl'])._fields?.some((f) => !f._hide) &&
    form.parent
  ) {
    const key = Object.keys((form.parent as UntypedFormGroup).controls).find((key) => form.parent.get([key]) === form);
    unregisterControl({ key, formControl: form }, emitEvent);
  }
}

export function findControl(field: FormlyFieldConfigCache): AbstractControl {
  // A cached group or array can also contain controls whose signal effects have stopped.
  if (field._controlOwner?.destroyed) {
    field.formControl = null;
    delete field._controlOwner;
  }
  if (field.formControl) {
    return field.formControl;
  }

  if (field.shareFormControl === false) {
    return null;
  }

  // Hidden fields retain controls even when they are absent from the registered form tree.
  const path = getKeyPath(field);
  const control: FormlyFieldConfigCache['formControl'] = findArrayControl(field.form, path) || field.form?.get(path);
  // Rows without a control, such as those that wait for a component, shift the controls of the next rows.
  return field.form instanceof UntypedFormArray && isControlOfOtherRow(field, control) ? null : control;
}

function isControlOfOtherRow(field: FormlyFieldConfigCache, control: AbstractControl) {
  let row = field;
  while (row.parent && !row.parent.fieldArray) {
    row = row.parent;
  }

  return (
    !!control &&
    !!row.parent?.fieldGroup.some((f, i) => f !== row && (hasKey(f) ? f : getField(f, `${i}`))?.formControl === control)
  );
}

function findArrayControl(form: FormlyFieldConfigCache['formControl'], path: string[]) {
  for (const owner of form?._fields || []) {
    const target: FormlyFieldConfigCache = owner.fieldArray && getField(owner, path);
    if (
      target?.formControl &&
      !target._placeholder &&
      !target._controlOwner?.destroyed &&
      target.shareFormControl !== false
    ) {
      return target.formControl;
    }
  }
  return null;
}

function setControl(
  form: FormlyFieldConfigCache['formControl'],
  key: string,
  control: FormlyFieldConfigCache['formControl'],
  emitEvent: boolean,
) {
  const array = form._fields?.find((f) => f.fieldArray);
  if (form instanceof UntypedFormArray && array && control._fields?.every((f) => f.shareFormControl !== false)) {
    // Hidden rows compact the FormArray: insert relative to retained rows, without empty slots.
    const registered = new Set(form.controls);
    if (!registered.has(control)) {
      const index = array.fieldGroup.slice(0, Number(key)).filter((row, index) => {
        return registered.has((hasKey(row) ? row : getField(row, `${index}`))?.formControl);
      }).length;
      form.insert(index, control, { emitEvent });
    }
  } else if (form.get([key]) !== control) {
    (form as UntypedFormGroup).setControl(key, control, { emitEvent });
  }
}

/** Lines the values up with the controls, because rows without a control are missing in the FormArray. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- The model has a consumer-defined shape.
export function getResetValue(control: FormlyFieldConfigCache['formControl'], value: any): any {
  if (!isObject(value)) {
    return value;
  }

  const array = control._fields?.find((f) => f.fieldArray);
  if (control instanceof UntypedFormArray) {
    const rows: FormlyFieldConfigCache[] = array?.fieldGroup ?? [];
    const rowControls = rows.map((row, i) => (row && (hasKey(row) ? row : getField(row, `${i}`)))?.formControl);
    return control.controls.map((c, i) => {
      const index = rowControls.indexOf(c);
      return getResetValue(c, value[index === -1 ? i : index]);
    });
  }

  return control instanceof UntypedFormGroup
    ? Object.fromEntries(Object.entries(control.controls).map(([key, c]) => [key, getResetValue(c, value[key])]))
    : value;
}

export function registerControl(
  field: FormlyFieldConfigCache,
  control?: FormlyFieldConfigCache['formControl'],
  emitEvent = false,
) {
  control = control || field.formControl;

  if (field.shareFormControl === false && hasKey(field)) {
    if (!field.hasOwnProperty('_controlActive')) {
      defineHiddenProp(field, '_controlActive', false);
    } else {
      field._controlActive = false;
    }
  }

  if (!control._fields) {
    defineHiddenProp(control, '_fields', []);
  }
  if (control._fields.indexOf(field) === -1) {
    control._fields.push(field);
  }

  if (!field.formControl && control) {
    if (!Object.getOwnPropertyDescriptor(field, 'formControl')?.set) {
      defineHiddenProp(field, 'formControl', undefined);
      field.props.disabled = !!field.props.disabled;
      const disabledObserver = observe(field, ['props', 'disabled'], ({ firstChange, currentValue }) => {
        if (!firstChange && field.formControl && field.cascadeDisabled !== false) {
          setDisabledState(field.formControl, currentValue);
        }
      });
      observe<AbstractControl>(field, ['formControl'], ({ previousValue, currentValue }) => {
        if (isLeafControl(previousValue)) {
          (
            previousValue as FormControl & { _unregisterOnDisabledChange(fn: (disabled: boolean) => void): void }
          )._unregisterOnDisabledChange(disabledObserver.setValue);
        }
        if (isLeafControl(currentValue)) {
          currentValue.registerOnDisabledChange(disabledObserver.setValue);
        }
      });
    }
    if (field.options?._createSignalControl) {
      defineHiddenProp(field, '_controlOwner', field.options._injector.get(DestroyRef));
    }
    field.formControl = control;
    if (isSignalFormControl(control) && !isFormlySignalControl(control)) {
      syncParentOnStatusChange(control);
    }
    clearFormlyValidators(control);
  }

  if (!field.form || !hasKey(field)) {
    return;
  }

  let form: FormlyFieldConfigCache['formControl'] = field.form;
  const paths = getKeyPath(field);
  const value = getFieldValue(field);
  const writable = control instanceof FormControl || isSignalFormControl(control);
  if (!(isNil(control.value) && isNil(value)) && control.value !== value && writable) {
    control.patchValue(value, { emitEvent: field.shareFormControl !== false });
  }
  if (field._hide) {
    return;
  }

  for (let i = 0; i < paths.length - 1; i++) {
    const path = paths[i];
    const child = findArrayControl(form, [path]) || form.get([path]) || new UntypedFormGroup({});
    setControl(form, path, child, emitEvent);
    form = child;
  }

  const key = paths[paths.length - 1];
  if (!field._hide && form.get([key]) !== control) {
    if (field.shareFormControl === false) {
      const previous = form.get([key]) as FormlyFieldConfigCache['formControl'];
      previous?._fields?.forEach((f) => {
        if (f.shareFormControl === false) {
          f._controlActive = false;
        }
      });
      previous?.setParent(null);
    }
    setControl(form, key, control, emitEvent);
  }

  if (field.shareFormControl === false) {
    if (field.options?._formControlsForCheck) {
      field.options._formControlsForCheck.add(field);
    } else {
      field._controlActive = !field._hide && form.get([key]) === control;
    }
  }
}

export function updateValidity(c: AbstractControl, onlySelf = false) {
  const status = c.status;
  const value = c.value;
  c.updateValueAndValidity({ emitEvent: false, onlySelf });
  if (status !== c.status) {
    if (isFormlySignalControl(c)) {
      // The silent update already suppressed the signal effect for this status.
      c.emitStatus(c.status);
    } else {
      (c.statusChanges as EventEmitter<string>).emit(c.status);
    }
  }

  if (value !== c.value) {
    (c.valueChanges as EventEmitter<unknown>).emit(c.value);
  }
}

export function clearFormlyValidators(control: FormlyFieldConfigCache['formControl']) {
  if (control._formlyValidator) {
    control.removeValidators(control._formlyValidator);
    delete control._formlyValidator;
  }
  if (control._formlyAsyncValidator) {
    control.removeAsyncValidators(control._formlyAsyncValidator);
    delete control._formlyAsyncValidator;
  }
}

export function clearControl(
  form: FormlyFieldConfigCache['formControl'],
  cleared = new Map<AbstractControl, AbstractControl['status']>(),
) {
  delete form._fields;
  if (form instanceof UntypedFormGroup || form instanceof UntypedFormArray) {
    Object.values(form.controls).forEach((c) => clearControl(c, cleared));
  }

  // A valid signal control can still have cached required metadata from the removed field.
  if (form._formlyAsyncValidator || (form._formlyValidator && (form.errors || isFormlySignalControl(form)))) {
    cleared.set(form, form.status);
  }
  clearFormlyValidators(form);
  return cleared;
}

export function refreshRemovedControls(
  form: FormlyFieldConfigCache['formControl'],
  cleared: Map<AbstractControl, AbstractControl['status']>,
): boolean {
  let childChanged = false;
  if (form instanceof UntypedFormGroup || form instanceof UntypedFormArray) {
    for (const child of Object.values(form.controls)) {
      if (refreshRemovedControls(child, cleared)) {
        childChanged = true;
      }
    }
  }

  // Rebound controls already ran their new rules, except for pending checks from a removed async rule.
  const previous = cleared.get(form);
  const removed =
    previous && !form._formlyAsyncValidator && (!form._formlyValidator || (previous === 'PENDING' && form.pending));
  if (!removed && !childChanged) {
    return false;
  }

  if (removed || form.validator || form.asyncValidator) {
    form.updateValueAndValidity({ onlySelf: true, emitEvent: false });
  } else {
    // Refresh child status without clearing manual errors on the group.
    form.setErrors(form.errors, { emitEvent: false });
  }
  return true;
}
