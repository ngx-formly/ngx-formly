import { FormControl } from '@angular/forms';
import { FormlyFieldConfig, FormlyFieldConfigCache } from '../models';
import { acceptsImperativeApi, isLeafControl, registerControl } from '../extensions/field-form/utils';
import { defineHiddenProp, getFieldValue, hasKey } from '../utils';
import { isAttached } from './pending-field';

const pendingValidator = () => ({ formlyLoading: true });

/** Without the object, Angular turns `undefined` into `null`, which would end up in the model. */
const createTemporaryControl = (value: unknown) => new FormControl({ value, disabled: false }, pendingValidator);

/** Parent types can read the control and the props of their children, also while these wait for a component. */
export function addPlaceholder(field: FormlyFieldConfigCache) {
  if (!field) {
    return;
  }

  field.props ??= {};
  if (!hasKey(field) && field.fieldGroup) {
    field.fieldGroup.forEach(addPlaceholder);
  } else if (!field.formControl) {
    const value = hasKey(field) && field.parent ? getFieldValue(field) : field.defaultValue;
    defineHiddenProp(field, 'formControl', createTemporaryControl(value));
    defineHiddenProp(field, '_placeholder', true);
  }
}

/** A group without a key does not disable its children. */
export function hasDisabledParent({ parent }: FormlyFieldConfigCache): boolean {
  if (!parent || parent.cascadeDisabled === false) {
    return false;
  }

  return (hasKey(parent) && !!parent.props?.disabled) || hasDisabledParent(parent);
}

export function disable(field: FormlyFieldConfigCache) {
  if (field.fieldGroup) {
    // Angular would not reset the property of the group when a parent is enabled.
    if (field.cascadeDisabled !== false) {
      field.fieldGroup.forEach((f) => f && disable(f));
    }
  } else if (hasKey(field)) {
    field.props.disabled = true;
  }
}

export function disableControl(field: FormlyFieldConfigCache) {
  if (!hasKey(field) && field.fieldGroup) {
    field.fieldGroup.forEach((f) => f && disableControl(f));
  } else if (acceptsImperativeApi(field.formControl)) {
    field.formControl?.disable();
  }
}

/** Removes the temporary control of a field before it is built. */
export function removePlaceholder(field: FormlyFieldConfigCache) {
  if (field._placeholder) {
    delete field._placeholder;
    delete (field as { formControl?: unknown }).formControl;
  }
}

/** Shares a control with a field outside of its array, which would otherwise enable a disabled control. */
export function shareControl(field: FormlyFieldConfigCache, control: FormlyFieldConfigCache['formControl']) {
  registerControl(field, control);
  if (isLeafControl(control) && control.disabled) {
    field.props.disabled = true;
  }
}

/** Connects the fields outside of an array to the control of one of its rows, once that row is built. */
export class RowConnections {
  /** Fields outside of an array that wait for one of its rows, with a function that finds the field to share with. */
  private readonly fields = new Map<FormlyFieldConfigCache, () => FormlyFieldConfigCache>();

  constructor(private readonly build: (field: FormlyFieldConfig) => void) {}

  add(field: FormlyFieldConfigCache, row: FormlyFieldConfigCache, getTarget: () => FormlyFieldConfigCache) {
    defineHiddenProp(field, '_waitingRow', row);
    field.formControl = getTarget()?.formControl ?? createTemporaryControl(getFieldValue(field));
    this.fields.set(field, getTarget);
  }

  /** Lets the next build of these fields, possibly by another form component, find their control again. */
  clear() {
    this.fields.forEach((_, field) => {
      delete field._waitingRow;
      field.formControl = null;
    });
    this.fields.clear();
  }

  /** Connects the fields that waited for an array row which is built or removed now. */
  connect() {
    this.fields.forEach((getTarget, field) => {
      const row = field._waitingRow;
      if (row?._placeholder && isAttached(row) && isAttached(field)) {
        return;
      }

      this.fields.delete(field);
      if (!row || !isAttached(field)) {
        // The array has already connected the field to another row.
        return;
      }

      delete field._waitingRow;
      field.formControl = null;
      const control = getTarget()?.formControl;
      if (control) {
        shareControl(field, control);
      }
      this.build(field);
      field.options.detectChanges(field);
    });
  }
}
