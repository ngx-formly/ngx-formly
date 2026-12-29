import { AbstractControl } from '@angular/forms';
import { FormlyComponentLoader, FormlyFieldConfigCache } from '../models';
import { getKeyPath } from '../utils';

export type LoadFn = FormlyComponentLoader<unknown>;

/** A field that waits for its type or a wrapper. */
export interface PendingField {
  loadFns: LoadFn[];
  /** Whether the field was part of its parent. Such a field stops waiting when it is removed from the parent. */
  attached: boolean;
  /** Whether the field was hidden in the last check of the form. */
  hidden?: boolean;
  /** The controls that the application disabled together with the form, while the field had none. */
  disabledWith?: AbstractControl[];
}

export function getRoot(field: FormlyFieldConfigCache): FormlyFieldConfigCache {
  return field.parent ? getRoot(field.parent) : field;
}

/** The path from the root of the form to the value of the field. */
export function getFullKeyPath(field: FormlyFieldConfigCache): string[] {
  return [...(field.parent ? getFullKeyPath(field.parent) : []), ...getKeyPath(field)];
}

export function isAttached(field: FormlyFieldConfigCache): boolean {
  return !field.parent || (!!field.parent.fieldGroup?.includes(field) && isAttached(field.parent));
}
