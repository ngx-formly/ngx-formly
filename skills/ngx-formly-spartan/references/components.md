# Components to create

Write these files yourself, from the helm components in the user's project. This file says what each one must do. [integration.md](integration.md) says how Formly and spartan fit together. The specs check the result.

This file is about form controls. The rules for tabs, cards, buttons and other layout are in [layout.md](layout.md).

Create the group, the wrapper and the types the user picked, and nothing else.

Keep each component as thin as the user's helm allows: Formly provides the state, helm provides the look, and the component only connects them. Don't copy helm markup or classes into it.

## Files

Use these names, so runs stay comparable and the behaviour spec finds the registration. A config `rule` can change them.

| File | Contents |
| --- | --- |
| `form-field.wrapper.ts` | The `form-field` wrapper, and the shared props interface (`hideLabel`, `hideRequiredMarker`, `descriptionFirst`, `labelClass` on top of `FormlyFieldProps`) |
| `<name>.type.ts` | One field type each, for example `input.type.ts` |
| `group.type.ts` | The `formly-group` type, which lays out the fields |
| `formly-spartan-*.ts` | Code that several types share: error state, focus, attributes. Create one only when at least two types need it. Until then, keep the code in the file of the type that uses it. |
| `formly-spartan.config.ts` | `withFormlySpartan(): ConfigOption[]`, which registers everything |

Names combine the configured prefixes with the type: the selector `formly-spartan-input` and the class `FormlySpartanInput`.

## Find the form controls

A form control is a helm component or directive that a form can bind to. Search the helm source and `@spartan-ng/brain` for:

- `NG_VALUE_ACCESSOR`. helm often gets it from a brain directive through `hostDirectives`.
- directives for native `input`, `textarea` and `select` elements, such as `hlmInput`. Angular supplies the value accessor for those.

Leave out brain controls that no helm component in the project uses, and controls that only restyle one you already have, such as the input inside `input-group`, which is an [add-on](layout.md#input-group) to the `input` type.

One control can give more than one type: helm's checkbox makes both `checkbox` (yes or no) and `multicheckbox` (several options). The other way round, a separate helm version for picking several options (such as `hlm-select-multiple` or `hlm-date-picker-multi`) is the same type with `props.multiple`. A separate helm component whose model has another shape, such as a date range picker, is its own type. When the same helm component does both, it's a prop: a slider with two thumbs is `slider` with `props.range`, the model `[low, high]`, and both limits shown while the field is empty. If the user doesn't say which version they want, create the simplest one, for example a single date opened by a button, and name the others in your report.

Use the name Formly's other adapters have for the control: `radio` for a radio group, `toggle` for a switch, `datepicker` for a date picker, and `native-select`, `slider` and `autocomplete`. Name any other type after its helm folder. When a folder has several types, the others are named after their component (`date-range-picker`).

## Shape of a field type

A field type is a standalone `OnPush` component that extends Formly's `FieldType<FieldTypeConfig<Props>>`. For example, a text input:

```ts
@Component({
  selector: 'formly-spartan-input',
  imports: [ReactiveFormsModule, FormlyAttributes, HlmInput],
  providers: [provideFormlySpartanErrorState(() => FormlySpartanInput)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<input hlmInput [id]="id" [formControl]="formControl" [formlyAttributes]="field" />`,
})
export class FormlySpartanInput extends FormlySpartanFieldType<FieldTypeConfig<FormlySpartanFieldProps>> {}
```

`hlmInput` is the stock selector. Use the one in the project's helm.

`FormlySpartanFieldType` and `provideFormlySpartanErrorState` are the shared error state from [integration.md](integration.md). A helm control that is a `ControlValueAccessor` binds `[formControl]` the same way, if its value has the shape the model should have. This works unchanged with Formly's Signal Forms mode.

## Learn from Formly's own adapters

When a pattern is unclear, read how Formly's published adapters solve it, at the tag of the installed version: `src/ui/<adapter>/<type>/src/<type>.type.ts` in the [Formly repository](https://github.com/ngx-formly/ngx-formly). Material, PrimeNG and NG-ZORRO are the closest to spartan, because their controls also wrap an inner element. Take their props, option handling and ids, not their library-specific workarounds.

## Match the look

A Formly form should look like one written by hand with the same helm. helm styles the controls, but the space between them comes from how they're put together, so follow spartan's own form examples:

- **Space between fields** comes from `hlmFieldGroup`, in the group type below. Without it the fields touch.
- **Option labels**, and the checkbox's own label, use `hlmFieldLabel` with `class="font-normal"`. Only field labels are bold.
- **Group titles** (the wrapper's label on a radio or multicheckbox) keep the normal text colour when there is an error, because spartan uses a `legend` there. Default these two types, and any other type that is a group of options, to `labelClass: 'gap-1 text-foreground'`.
- **Option rows** are a plain `<div class="flex items-center gap-3">`. The checkbox's row is the same. A nested `hlmField` would look right but break the error link. Stack the multicheckbox's rows with `grid gap-3`, like helm's radio group.
- **The select trigger** gets `class="w-full"`, because its default is as narrow as its text. The same goes for any other control that is a box with one value in it.
- **An element around a control**, such as the adapter's, takes it out of helm's flex layout. A helm host without its own `display` then becomes inline, and what it positions inside, such as the arrow of `hlm-native-select`, moves. Give such a host `block`, for example `class="block w-full"`.

If the project already has hand-written forms, use the classes they use instead.

## Group

Formly puts every list of fields in a `formly-group`, including the form itself, and adds no space. Replace it:

```ts
@Component({
  selector: 'formly-spartan-group',
  imports: [FormlyField, HlmFieldGroup],
  template: `
    <div hlmFieldGroup [class]="field.fieldGroupClassName ?? ''">
      @for (f of field.fieldGroup; track $index) {
        <formly-field [field]="f" />
      }
      <ng-content />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormlySpartanGroup extends FieldType<FieldGroupTypeConfig> {}
```

A user's `fieldGroupClassName`, such as `grid grid-cols-2 gap-4`, then overrides the default layout.

## Form-field wrapper

- Extends `FieldWrapper` and has `<ng-container #fieldComponent></ng-container>` where the field goes.
- Uses `hlmField`, `hlmFieldLabel`, `hlmFieldDescription` and `hlm-field-error`.
- Shows the label unless `props.hideLabel` is true, with a `*` hidden from screen readers when the field is required and `props.hideRequiredMarker` isn't true.
- Gives the label the id `id + '-label'` and `for` the Formly `id`. Stock `hlmFieldLabel` accepts both, although its own source lists no inputs: they come from the `BrnLabel` inside `hlmLabel`. Gives the description the id `id + '-description'`.
- Shows the description below the control, or above it when `props.descriptionFirst` is true. Radio and multicheckbox default to `descriptionFirst: true`, because spartan describes a group before its options. Add it to the shared props interface.
- Binds `[class]="props.labelClass ?? ''"` on the label.
- Renders the label and description as HTML only when `props.allowHtml` is set.
- Shows one error, as described in [integration.md](integration.md). Only the wrapper uses `hlmField`: each one tracks its own errors, so a nested one breaks the link between the error and the control.

## Input

- `props.type` sets the HTML type and defaults to `text`.
- `number` needs its own `<input type="number">` in an `@if` branch. Angular's number accessor only matches a static `type`, so a bound `[type]` would put strings in the model.

## Textarea

- Supports `props.rows` and `props.cols`, both 1 by default.

## Checkbox

- Bind it through the adapter from [integration.md](integration.md#controls-with-another-value-shape).
- Renders its own label next to the control, and defaults to `hideLabel: true` so that the wrapper doesn't repeat it. If a user sets `hideLabel: false`, only the wrapper shows the label. This label follows the same `allowHtml` and required marker rules.

## Multicheckbox

- A `role="group"` element holds one `hlm-checkbox` and label per option.
- `props.type: 'array'` stores a list of the selected values. Otherwise the model is an object with a boolean per value.
- Every option is disabled when the form control or the option is.
- There is no single `ControlValueAccessor`, so `updateOn` has no effect, as in Formly's other adapters. A change marks the control dirty and touched, and calls `props.change` itself. Leaving the group also marks it touched.
- An app can replace the picked value in `valueChanges`, for example to allow two options at most. Render the picked value before you update the form control, or the box stays ticked.

## Radio

- One `hlm-radio-group`, bound through the adapter from [integration.md](integration.md#controls-with-another-value-shape), with an `hlm-radio` and label per option. Options can be disabled one by one.

## Select

- Bind it through the adapter from [integration.md](integration.md#controls-with-another-value-shape), with the option objects as helm's values.
- Single by default. `props.multiple` uses the multiple version of helm's select.
- Grouped options show under their group label. They can be mixed with ungrouped ones, in the original order.
- `props.compareWith(optionValue, value)` decides which options are selected. Call it only when both values are set (not `null`, `undefined` or `''`), and compare with `Object.is` otherwise. Users write comparators such as `(a, b) => a.id === b.id`, which throw on an empty field.
- The trigger shows the option's label, or `props.placeholder` when nothing is selected. With `multiple`, the labels are joined with commas. spartan calls `itemToString` with the whole list for the trigger, and with a single value for each item, so handle both. While no option matches the value, for example because the options are still loading, show nothing rather than the raw value.
- Give helm the same label function until the options change.
- Write the item markup out twice, once inside each version of the select. spartan finds the items with content queries, so a shared `ng-template` doesn't work.
- Put ungrouped options in an `hlm-select-group` without a label, because the group carries the padding.
- Options with the value `null`, `undefined` or `''` can be picked by mouse and keyboard, and show their label.

## Any other form control

spartan adds form controls over time, and projects write their own. This skill doesn't list them: work out each one from its source. The types above are examples of the result.

**Read both sources, helm and brain,** and answer these before you write the type:

| Question | If so |
| --- | --- |
| Does the control's value have another shape than the model should have? | [Convert the value](integration.md#controls-with-another-value-shape) |
| Does it show options? | Read `props.options` as [Options](#options) says |
| Is the element that takes focus inside the host? | [Ids](integration.md#ids), [focus](integration.md#focus-on-composite-controls) and [attributes](integration.md#attributes-on-composite-controls) |
| Does it open a popup? | [Popups](integration.md#popups) |
| Does it leave out `aria-describedby`, `aria-invalid` or the invalid styling? | [One error element](integration.md#one-error-element-filled-by-formly) |
| When does it call `onTouched`? | [Touched](integration.md#touched) |
| Which events and outputs report a change, and when? | [`props.change`](integration.md#propschange-on-composite-controls) |
| Does an app-level config token set its defaults? | Inject it and fall back to it. Binding an unset prop as `undefined` would replace the app's setting. |

**Choose the model** the way someone who knows Formly but not spartan would expect:

- One value is a plain value (a number, a string, a `Date`), not a list with one item. Use a list only when the user can pick several.
- Options store their `value`, never their label, and keep its type. A saved value shows its label.
- A label can be a number, for example from a numeric `enum` in a JSON Schema. Turn it into text before you search in it or compare it with what the user typed.
- If the user can also type something that isn't an option, store that text as typed. Text that equals an option's label counts as that option, also when the options load after the user typed it. Don't change the value then if the field has become read-only or disabled.
- An `autocomplete` takes free text, while a `combobox` accepts only its options. If helm leaves filtering to you, filter only by what the user typed since the list opened, or a filled field lists only its own value.
- Two options can have the same label. When the user picks one from the list, store the value of that option, so don't look it up by its label. Prefer a helm variant that reports the picked item over one that reports only its text.
- If typing filters the list, filter by the text the field shows, also after the app replaced it. An option that is no longer listed must not stay highlighted: spartan's autocomplete and combobox would still pick it with Enter. The combobox keeps the options its search hides in `items`, so check `visible()` too.
- Keep showing the text as the user typed it. With an option `{ label: 'English', value: 'en' }`, typing `en` must not turn into `English`.
- Show typed text only while the value it was typed for is still there. After that, a value shows the label of its option.
- A value that has no option can be shown as text only when it is a string or a number. Show nothing for an object.
- Clearing a field writes `null`. If an option has the value `null`, that option must not appear in the field the user just emptied: write `undefined` instead. This includes the empty option of a native `select`.
- Rendering a field never changes the model. An empty field stays empty until the user does something.
- Some controls show a value for an empty field, such as a slider at its lowest number, and report nothing when the user picks that same value. Store it when the user presses one of the control's keys or clicks it, but only if the control reported nothing during that key press or pointer gesture. If it did report a value and the field is empty, the app rejected that value, so leave the field empty.

**Props:** use the names Formly already has (`options`, `min`, `max`, `step`, `placeholder`, `multiple`, `compareWith`), then helm's own input names. Formly treats `min` and `max` as numbers and validates them, so use helm's names for other kinds of limit. Add only inputs a form author would set, and give text shown to users a prop.

**Label:** a control for one yes/no value gets its own label beside it, like the checkbox. A group of options is described before its options, like the radio.

**Check it** with an entry in the controls spec. Its checks are the same for every control, so they also tell you what is expected.

## Options

Radio, select, multicheckbox and other types with options read `props.options` through the `formlySelectOptions` pipe from `@ngx-formly/core/select`, followed by `async`. That covers arrays, observables and Formly's `labelProp`, `valueProp` and `groupProp`. With groups, the pipe returns items with a `label` and the options in `group`, mixed with ungrouped options. Show the groups where helm has an element for them. Elsewhere, as in the radio and multicheckbox, show their options as one flat list: looping over the items directly would render each group as one broken option. Options can arrive after the first render, so nothing may assume they're there from the start.

## Registration

`withFormlySpartan()` registers the wrapper as `form-field`, and the types the user picked with `wrappers: ['form-field']`. The names match Formly's other adapters, so existing field configs work unchanged.

| Name | Registered as |
| --- | --- |
| `formly-group` | The group component, without a wrapper. Always register it. |
| `input`, `textarea`, `checkbox`, `multicheckbox`, `radio`, `select` | The component |
| `string` | Extends `input` |
| `number`, `integer` | Extend `input`, with `defaultOptions: { props: { type: 'number' } }` |
| `boolean` | Extends `checkbox` |
| `enum` | Extends `select` |
| Another form control | The component, under the name the user gives it, otherwise the name from [Find the form controls](#find-the-form-controls) |

A name that extends a type is registered only together with that type.
