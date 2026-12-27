import { FormlyFieldConfig, FormlyFieldConfigCache } from '../models';
import type { FormlyFormBuilder } from './formly.builder';

// Kept apart from the builder, whose default configuration imports the components that use this.
export const rootBuilders = new WeakMap<FormlyFieldConfig, FormlyFormBuilder>();

export function getRoot(field: FormlyFieldConfigCache): FormlyFieldConfigCache {
  return field.parent ? getRoot(field.parent) : field;
}

/** Loads the components that a field needs to be rendered. Returns false if there are none. */
export function loadRenderedField(field: FormlyFieldConfigCache): boolean {
  return !!rootBuilders.get(getRoot(field))?.loadRenderedField(field);
}
