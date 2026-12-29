# Layout and add-ons

These types and wrappers hold no value of their own: they arrange other fields, or add something to one. The rules for controls in [components.md](components.md) and [integration.md](integration.md) don't cover them, so read this file when the user picks one. `formly-spartan.layout.spec.ts` checks the result.

Everything else stays the same: build on the project's helm source, keep the components thin, use the configured prefixes, and create only what the user picked.

## What the user can pick

| helm folder | Formly name | What it is |
| --- | --- | --- |
| `field` | `fieldset` | A wrapper: a titled group of fields |
| `card` | `card` | A wrapper: a group of fields in a card |
| `collapsible` | `collapsible` | A wrapper: a group the user can open and close. Its trigger also uses `button`. |
| `tabs` | `tabs` | A type: each entry of `fieldGroup` is a tab |
| `accordion` | `accordion` | A type: each entry of `fieldGroup` is a section |
| `separator` | `separator` | A type that shows a line |
| `button` | `button` | A type that runs an action |
| `input-group` | `input-group` | Text, icons or buttons inside the `input` type. It needs that type, and registers no name of its own. |

This skill has no rules for other layout components, such as `table`, `dialog`, `sheet`, `drawer` or `resizable`. If the user asks for one, say so, and don't present it as covered.

Wrappers go in `<name>.wrapper.ts` and types in `<name>.type.ts`. Code that tabs, accordion and collapsible share goes in `formly-spartan-section.ts`.

The configs match Formly's own examples for other UI libraries: [tabs](https://formly.dev/examples/advanced/tabs), [button](https://formly.dev/examples/other/button), [input add-ons](https://formly.dev/examples/bootstrap-specific/input-add-ons) and the wrapper in [nested forms](https://formly.dev/examples/other/nested-formly-forms):

```ts
{
  type: 'tabs',
  fieldGroup: [
    { props: { label: 'Account' }, fieldGroup: [{ key: 'name', type: 'input' }] },
    { props: { label: 'Address' }, fieldGroup: [{ key: 'city', type: 'input' }] },
  ],
},
{ wrappers: ['card'], props: { label: 'Address', description: 'Where you live' }, fieldGroup: [] },
```

## Titles

- The title is `props.label` and the text below it `props.description`. Render them as HTML only with `props.allowHtml`. When both are empty, leave out the element around them.
- In a `fieldset`, the `legend` is the first child. Anywhere else it doesn't name the group.
- A `fieldset` and a `card` link their description with `aria-describedby`. A `card` is a plain element, so with a title it also gets `role="group"` and `aria-labelledby`.
- A `collapsible` shows its description below the trigger, also while it's closed, and links it to the trigger with `aria-describedby`. Line it up with the trigger's text. The entries of tabs and accordions have no place for a description, so leave it out.
- Use the ids from the form-field wrapper: `id + '-label'` and `id + '-description'`.

## Tabs, accordion and collapsible

**Always render the content.** Don't use helm's lazy content (`hlmTabsContentLazy`, `hlmAccordionContentLazy`), and don't put `formly-field` in an `@if`. Formly validates a field that isn't rendered, but it connects the field to the model, its parsers and its observable expressions only once it's rendered. With lazy content, `formControl.setValue()` on a field in an unopened tab doesn't reach the model. Closing also has to keep the element, or it loses state such as an open popup or the scroll position.

**Show where the error is.** After a failed submit, the field with the error may be out of sight. Mark the trigger of every entry with an error inside, and the trigger of a collapsible:

- An entry has an error when Formly shows one on any field inside it, at any depth. Ask Formly's own `showError`, so that `extras.showError`, `showValidation` and `validation.show` keep working. It takes a `FieldType`: create a plain subclass of it and set its `field`.
- Skip hidden fields. Skip the control of a group without a key too: that's its parent's control, so its errors would mark every entry.
- A validator on an entry without a key belongs to the parent's control, because the entry has no control of its own. Its error marks no trigger. If the user needs that, give the entry a key, and say so in your report.
- A group with a key is invalid as soon as a field inside it is, also while no field shows an error. Count the group itself only when its own `formControl.errors` is set, and check the fields inside one by one.
- Colour alone isn't enough. Next to `text-destructive`, show a small dot, and an `sr-only` text for screen readers from `props.errorText`, by default `has errors`.
- Don't open the entry for the user.

**Follow changes** in tabs and accordion. An entry can be hidden, shown, disabled or renamed at any time. The triggers are outside the entry, so Formly doesn't update them. (A collapsible is around its own field, so it doesn't need this.) Subscribe to `options.fieldChanges` and count its events in a signal that the template reads. `markForCheck()` isn't enough: an observable can hide an entry while the component is being checked, and Angular then drops the request.

**Hidden entries** (`entry.hide`) lose their trigger. Keep their `formly-field` where it is, because an observable that shows the entry again is subscribed there.

**Disabled entries** (`entry.props.disabled`) get a disabled trigger, and so does a disabled collapsible. The fields inside must be disabled too, or a required one keeps the form invalid where nobody can reach it. Formly does that only when the entry has a key, and it normally has none. See [Disabled groups](#disabled-groups).

In Formly's types `field.fieldGroup` is optional, also with `FieldGroupTypeConfig`, so read it with `?? []`.

The triggers must be `type="button"`. Stock helm sets that.

### Tabs

- Use the entry's Formly `id` as the key of its tab. spartan makes element ids from that key, so an index would give two tab components on a page the same ids.
- Work out the open tab on each check: keep the one that is open, and when it is hidden or disabled, open the first that is neither. If every tab is disabled, for example during a save, stay on the open one. Remember that one too, not only a tab the user picked. Otherwise the tab the user is in closes when an earlier one is shown or enabled. spartan takes a disabled trigger out of the tab order, so otherwise nobody could reach the tabs by keyboard.
- helm leaves little room between the tab list and the content, so give the content some, for example `pt-4`. Do that only in the horizontal orientation: in the vertical one the content is beside the list.
- `props.label` names the tab list, and `props.orientation` passes through to helm.

### Accordion

- `props.multiple` allows several open sections. `expanded: true` in an entry's `props` opens it at first.
- **Keys inside a section:** spartan's accordion handles `Enter`, `Space`, `Home`, `End`, `PageUp`, `PageDown` and the up and down arrows for everything inside it except text fields. A checkbox, switch or button in a section then can't be used by keyboard. Stop the `keydown` event of those keys at the content element. Leave others alone, such as `Escape`.
- **Hidden sections:** spartan orders the arrow keys by when each trigger was created. Removing a trigger and adding it back would move it to the end, so hide the item with `[class]="entry.hide ? 'hidden' : ''"`, which helm merges with its own classes, and disable it. An inline style loses against Tailwind's `important` option.
- spartan ignores `isOpened` while an item is disabled. Bind it as `expanded`, but wait for the first time the section is neither hidden nor disabled, so that one that starts that way still opens. If that comes later and `multiple` is off, leave it closed while the user has another section open. Keep the value after that: each time it turns true again, spartan opens the section and closes the one the user is in.
- The content hides its overflow and would cut off the focus ring of the controls. Give it room, for example `class="-mx-1 px-1"`.

### Collapsible

- `props.expanded` opens it at first. `props.disabled` goes to both `hlmCollapsible` and the button: each sets the `disabled` attribute.
- Like the tabs, the content needs some room above it, for example `pt-4`.
- The trigger is a full-width ghost button with an icon that shows it can be opened. Use the icon package the project's helm uses.

## Disabled groups

Formly passes `props.disabled` on only from a group with a key to fields with a key. That leaves out the fields of a tab, section or collapsible without a key, and every button, because a button has no key.

A field with its own `props.disabled` expression does follow all the groups around it, and stops at `cascadeDisabled: false`. So add one to those fields, in the `prePopulate` of a Formly extension registered in `withFormlySpartan()`. Put it in `formly-spartan-disabled.ts`.

- Add it to every `button`, and to each field with a key inside an entry without a key, at any depth. Don't stop at a group with a key: Formly passes the group's state on to its fields, which enables one that is disabled by itself. Leave fields that already have the expression alone.
- An app can register its own type that extends `tabs`, `accordion` or `button`, so don't compare `field.type` with those names. Let the components add their field to a `WeakSet` in their own `prePopulate(field)`, which Formly calls before it builds the entries, and look it up there. The names of wrappers can be compared.
- The expression returns the field's own state. Formly also applies it on every check, so a constant would undo a later change by the app. Remember the field's `props.disabled` as long as no parent is disabled, and return that when the parent is enabled again.
- Formly doesn't call the expression while a parent is disabled. To know that one was, add a second expression after it that stores whether a parent is disabled.
- An observable can disable a group at any time, and Formly then checks only the group itself. In the extension's `postPopulate`, once per form, subscribe to `options.fieldChanges` and call `options.checkExpressions(group)` when the group's `props.disabled` changed.

## Separator

- `hlm-separator`, without the form-field wrapper. It adds nothing to the model.
- The helm element is inline, so make the host of the Formly type `flex`. Otherwise it leaves room for a line of text.

## Button

- `props.text` is the text on the button. `props.label` and `props.description` go to the form-field wrapper, so register it with `wrappers: ['form-field']`.
- `props.onClick(field, event)` runs the action.
- A disabled group around it disables the button as well. See [Disabled groups](#disabled-groups).
- **Never submit by accident:** `[type]` is `props.type`, by default `button`. A button without a type submits the form.
- `props.variant` and `props.size` pass through to helm. When they aren't set, use the defaults from helm's config token (`injectBrnButtonConfig()`): binding `undefined` would replace the app's setting.
- The wrapper's `label` replaces the button's own text for screen readers. Set `aria-labelledby` to the ids of both, first the label and then the button.
- Put `formlyAttributes` on the button, for `props.attributes` and the focus.
- **Tabindex:** `BrnButton` removes the `tabindex` that `formlyAttributes` writes, at first and each time the button is enabled again. Write it again after each render (`afterEveryRender`).
- The button isn't a spartan field control, so nothing links the wrapper's description to it. Bind `aria-describedby` to `describedBy()` of `BrnFieldA11yService`, injected as optional.

## Input group

- `props.addonLeft` and `props.addonRight` take the same object as Formly's Bootstrap adapter: `text`, `class` for an icon, and `onClick(field, event)`. Add `label`, which names a button that only has an icon.
- Extend the `input` type instead of adding a wrapper. helm needs `hlmInputGroupInput` on the control, or it draws a second border inside the group. Without add-ons the type still renders `hlmInput`. Keep the separate branch for `number` in both.
- **Id:** stock `hlmInputGroupInput` has no `id` input, and `BrnInput` inside it sets `brn-input-N`, so the label no longer points at the input. Set Formly's id after the view is ready, for example from a small directive's `ngAfterViewInit`.
- Write the add-ons after the input. helm puts the left one in place with CSS, and the input stays first in the tab order.
- An add-on with `onClick` is an `hlmInputGroupButton`, disabled with the control. Hide icons from screen readers.
- Set `data-disabled="true"` on the group while the control is disabled. The error styling follows from the input.
- Going from no add-ons to one replaces the input, which loses the focus. If an expression adds an add-on later, start with an empty one: `addonRight: {}`. An empty add-on keeps the group and renders nothing itself. Tell the user this in your report.

## Registration

| Name | Registered as |
| --- | --- |
| `fieldset`, `card`, `collapsible` | A wrapper |
| `tabs`, `accordion`, `separator` | A type, without a wrapper |
| `button` | A type, with `wrappers: ['form-field']` |

## Helm contract

The stock names in spartan 1.11. The user's may differ.

- `field`: `fieldset[hlmFieldSet]`; `legend[hlmFieldLegend]`; `[hlmFieldDescription]` with `id`.
- `card`: `[hlmCard]`; `[hlmCardHeader]`; `[hlmCardTitle]`; `[hlmCardDescription]`; `[hlmCardContent]`.
- `collapsible`: `[hlmCollapsible]` with `expanded` and `disabled`; `button[hlmCollapsibleTrigger]`; `[hlmCollapsibleContent]`.
- `tabs`: `[hlmTabs]` with `tab`, `orientation` and the `tabActivated` output; `[hlmTabsList]`; `[hlmTabsTrigger]` with `disabled`; `[hlmTabsContent]`.
- `accordion`: `[hlmAccordion]` with `type`; `[hlmAccordionItem]` with `isOpened` and `disabled`; `hlm-accordion-trigger`, which brings its own heading and button; `hlm-accordion-content`.
- `separator`: `hlm-separator`.
- `button`: `button[hlmBtn]` with `variant`, `size` and `disabled`; `injectBrnButtonConfig()`.
- `input-group`: `[hlmInputGroup]`; `input[hlmInputGroupInput]`; `[hlmInputGroupAddon]` with `align`; `button[hlmInputGroupButton]`; `[hlmInputGroupText]`.
