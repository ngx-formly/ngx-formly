import { FormlyExtension, FormlyFieldConfig, FormlyFormOptions } from '@ngx-formly/core';

const hasKey = ({ key }: FormlyFieldConfig) => key != null && key !== '';

/** The fields whose component shows each entry behind a trigger, and those that are a button. They add themselves. */
export const sectionTypes = new WeakSet<FormlyFieldConfig>();
export const buttons = new WeakSet<FormlyFieldConfig>();

/** Whether the field is behind a trigger that `props.disabled` locks: a tab, a section or a collapsible group. */
const isSection = ({ parent, wrappers }: FormlyFieldConfig) =>
  (!!parent && sectionTypes.has(parent)) || !!wrappers?.includes('collapsible');

/**
 * Whether the field is in a section without a key, at any depth. Groups with a key in between don't count: Formly passes
 * their state on to the fields in them, which would enable a field that is disabled by itself.
 */
function isInSection({ parent }: FormlyFieldConfig): boolean {
  return !!parent && ((isSection(parent) && !hasKey(parent)) || isInSection(parent));
}

function isParentDisabled({ parent }: FormlyFieldConfig): boolean {
  return !!parent && parent.cascadeDisabled !== false && (!!parent.props?.disabled || isParentDisabled(parent));
}

/** The forms whose changes are followed already. */
const followed = new WeakSet<FormlyFormOptions>();

/**
 * Disables buttons, and the fields of a section, with the groups around them. Formly itself passes `props.disabled`
 * on only from a group with a key to fields with a key. A field with an expression for it follows every group.
 */
export const inheritDisabled: FormlyExtension = {
  prePopulate(field) {
    if (field.expressions?.['props.disabled'] || !(buttons.has(field) || (hasKey(field) && isInSection(field)))) {
      return;
    }
    // The state the field has by itself, which the app can still change.
    let own = !!field.props?.disabled;
    field.expressions = {
      ...field.expressions,
      // Formly calls this only while no group around the field is disabled.
      'props.disabled': ({ props }: FormlyFieldConfig) => {
        if (!props?.['parentDisabled']) {
          own = !!props?.disabled;
        }
        return own;
      },
      // Checked after `props.disabled`, which therefore still sees the previous state.
      'props.parentDisabled': isParentDisabled,
    };
  },
  postPopulate({ parent, options }) {
    if (parent || !options?.fieldChanges || followed.has(options)) {
      return;
    }
    followed.add(options);
    // An observable can disable a group at any time. Formly then checks only the group, not the fields in it.
    options.fieldChanges.subscribe(({ field, type, property }) => {
      if (type === 'expressionChanges' && property === 'props.disabled' && field.fieldGroup) {
        options.checkExpressions?.(field);
      }
    });
  },
};
