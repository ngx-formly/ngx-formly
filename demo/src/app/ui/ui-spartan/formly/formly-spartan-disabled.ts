import { FormlyExtension, FormlyFieldConfig } from '@ngx-formly/core';

const hasKey = ({ key }: FormlyFieldConfig) => key != null && key !== '';

/** Whether the field is behind a trigger that `props.disabled` locks: a tab, a section or a collapsible group. */
const isSection = ({ parent, wrappers }: FormlyFieldConfig) =>
  parent?.type === 'tabs' || parent?.type === 'accordion' || !!wrappers?.includes('collapsible');

/** Whether the field is in a section, with only groups without a key in between. */
function isInSection(field: FormlyFieldConfig): boolean {
  let group = field.parent;
  while (group && !hasKey(group) && !isSection(group)) {
    group = group.parent;
  }
  return !!group && !hasKey(group);
}

function isParentDisabled({ parent }: FormlyFieldConfig): boolean {
  return !!parent && parent.cascadeDisabled !== false && (!!parent.props?.disabled || isParentDisabled(parent));
}

/**
 * Disables buttons, and the fields of a section, with the groups around them. Formly itself passes `props.disabled`
 * on only from a group with a key to fields with a key. A field with an expression for it follows every group.
 */
export const inheritDisabled: FormlyExtension = {
  prePopulate(field) {
    if (field.expressions?.['props.disabled'] || !(field.type === 'button' || (hasKey(field) && isInSection(field)))) {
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
};
