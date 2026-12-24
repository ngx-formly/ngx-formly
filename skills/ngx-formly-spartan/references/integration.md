# Integration rules

These rules keep Formly and spartan in agreement. Each one comes from a problem found while building and testing the integration, so keep all of them, whatever the user's helm looks like. The specs check them.

They name a few common types, because that's where they were found. They hold for every other form control that behaves the same way.

They were worked out against spartan 1.11 (`@spartan-ng/brain`). Check them against the installed version's source: if spartan now handles something itself, use that and leave out the workaround.

## Formly decides when errors show

Formly's `showError` (driven by `extras.showError`, `showValidation`, `validation.show` and form submission) is the single source of truth.

spartan decides invalid state with an `ErrorStateMatcher`, a class token from `@spartan-ng/brain/forms`. Each helm control injects it, and it drives `data-matches-spartan-invalid`, `aria-invalid` and the invalid styling. spartan caches the result and recomputes it only on control events, on form submit or reset, or when a signal the matcher reads changes. A matcher that reads `showError` directly therefore goes stale. Mirror it into a signal, in a base class for the types that bind `[formControl]`:

```ts
@Directive()
export abstract class FormlySpartanFieldType<F extends FormlyFieldConfig = FormlyFieldConfig>
  extends FieldType<F>
  implements DoCheck
{
  readonly spartanInvalid = signal(false);

  ngDoCheck(): void {
    this.spartanInvalid.set(!!this.showError);
  }
}

export function provideFormlySpartanErrorState(type: () => Type<FormlySpartanFieldType>): Provider {
  return {
    provide: ErrorStateMatcher,
    useFactory: () => {
      const fieldType = inject(forwardRef(type));
      return { isInvalid: () => fieldType.spartanInvalid() };
    },
  };
}
```

- Each of those types adds `provideFormlySpartanErrorState(() => TheType)` to its `providers`.
- Controls without a `[formControl]` binding, such as the multicheckbox's options, bind `[forceInvalid]="showError"` instead.
- The wrapper binds `[forceInvalid]="showError"` on `hlmField`, and `data-disabled="true"` while the form control is disabled.

## One error element, filled by Formly

- The wrapper renders `<hlm-field-error forceShow [id]="id + '-formly-validation-error'">` only while `showError` is true. It contains `<formly-validation-message [field]="field" />`, so messages come from Formly's `validationMessages`.
- spartan only links errors it shows itself. While `showError` is true, the wrapper registers the error id with the field's `BrnFieldA11yService` (`registerError` / `unregisterError`, from `@spartan-ng/brain/field`), which it reads with `viewChild(HlmField, { read: BrnFieldA11yService })`. spartan then adds the id to `aria-describedby` on most controls, including the button inside the select trigger.
- Don't bind `aria-describedby` on those controls. `hlm-select-trigger`, for example, has no such input, so it would land on an element that never gets focus.

- Other controls may not use `BrnFieldControlDescribedBy`, which does this. Write the service's `describedBy()` to the elements that take focus yourself, or to the group element for a group of options. Update it when the error comes and goes.
- If helm doesn't mark a control as invalid, look for a `data-matches-spartan-invalid` or `aria-invalid` style in its classes and set that attribute. If there is no such style, don't invent one; the label and message still turn red.

## Ids

The label's `for` and Formly's `id` must point to the element that takes focus. Ids must be unique.

| Control | How the id gets there |
| --- | --- |
| `hlmInput`, `hlmTextarea` | Bind `[id]="id"`. `BrnInput` otherwise replaces Formly's id with `brn-input-N`. |
| `hlm-checkbox` | `[inputId]="id"` goes to the inner button. Give the host `[id]="id + '-container'"`. |
| Select | `[buttonId]="id"` on `hlm-select-trigger`. Give the select's host another id. |
| Radio, multicheckbox | Option `i` gets `[inputId]="id + '_' + i"`. The group element keeps Formly's `id` and gets `aria-labelledby` set to `id + '-label'` when that label is shown. |

For any other control, use the input that sets the id of the inner element (often `inputId`, `buttonId` or similar). If the element that takes focus isn't an `input`, `button`, `select` or `textarea`, a label's `for` does nothing: name it with `aria-labelledby` instead.

Never give the first radio the plain `id`. The field label's `for` would point at it, and clicking the label would select the first option.

## Focus on composite controls

`formlyAttributes` listens for `focus` and `blur` on its host, and focuses that host when `field.focus` is set in code. In the checkbox, multicheckbox, radio and select, the element that takes focus is inside the host, and those events don't bubble. Put a shared directive on the same host. Let each type say which inner elements can take focus: `button, input` covers those four, but others may use a `select`, or an element with a `role` and a `tabindex`. Leave out buttons that only help, such as one that clears the value.

The directive does this:

- On `focusin` and `focusout`, set `field.focus` and call `props.focus` / `props.blur`. Ignore moves between elements of the same field, for example from one radio to the next (`event.relatedTarget` is inside the host).
- When the whole window loses focus, the control stays `document.activeElement`. Keep `field.focus` true then; setting it to false would blur the control for good.
- Point the host's `focus()` and `blur()` at the inner control, because `formlyAttributes` calls those. Prefer the checked radio, otherwise the first enabled control.
- If `focus()` is called before any option exists, remember it. Focus the first option once it renders, if `field.focus` is still true.

## Popups

Some controls open a popup that takes the focus. It renders at the end of the page, outside the host, but the user is still in the field:

- Moving focus into the popup doesn't count as leaving. Don't call `props.blur` or mark the control as touched yet. Find the popup through the `aria-controls` of a trigger with `aria-expanded="true"`. A closed trigger can name a popup that doesn't exist.
- Moving focus from the popup to somewhere outside both does count. The host gets no event for that, so listen for `focusin` on the document while focus is in the popup.
- When the popup closes and focus returns to the trigger, don't call `props.focus` again.
- A click on a part of the popup that can't take focus, such as a group label, moves focus to nothing: `relatedTarget` is empty and `document.activeElement` is the body. While a trigger is expanded, that doesn't count as leaving. spartan focuses the trigger again when the popup closes.

## Touched

The input and textarea mark themselves touched on blur. For the checkbox and radio group, the [adapter](#controls-with-another-value-shape) calls the form's `onTouched` callback when focus leaves the field. The select doesn't: spartan marks it touched only when its list closes. When it's bound directly, call `markAsTouched()` when focus leaves the trigger while `aria-expanded` isn't `true`. The multicheckbox has no control bound to it, so call `markAsTouched()` when focus leaves the group.

For any other control, the rule is: touched when focus leaves the whole field, not before and not only when a popup closes. The select may also be bound directly. spartan then marks it as soon as the list closes, as in a hand-written spartan form.

## `props.change` on composite controls

`formlyAttributes` calls `props.change` for a native `change` event, and none reaches the host of a checkbox, radio group or select. Call it from the control's own output (`checkedChange` or `valueChange`), as Formly's Material adapter does for its select.

- Call it as `props.change(field, value)`, with the new value.
- helm emits before it updates the form control. Wait a microtask, so `props.change` sees the new value.
- The select also emits when the form writes a value. Report only what happens while its list is open, because that's the only time the user can pick.
- Don't filter by comparing with `formControl.value`. With `updateOn: 'submit'`, going back to the committed value is still a change.
- Don't use `(ngModelChange)`. It also fires when the app calls `setValue`.
- A control with a native `input` or `select` inside does send a `change` event, which bubbles to `formlyAttributes`. It would call `props.change` a second time, with the event instead of the value. Stop the event between the control and the `formlyAttributes` host.
- The open list is how the select tells a user's change from the form's. Other controls can change in more ways, for example by clearing or typing, so find what separates the two in the source. If nothing does, use the adapter below.

## Controls with another value shape

Bind `[formControl]` to helm only when the control reads and writes the model's own value. Otherwise put a small `ControlValueAccessor` directive, shared by these types, on an element around the control. It holds the form's value and disabled state as signals. The template converts the value for helm's inputs, and helm's output goes back through the directive. Use it when:

- helm keeps showing the picked value after the app put the old one back in `valueChanges`. Stock helm's checkbox, switch and radio group do that when they are bound directly, so always use the adapter for them;
- helm wants a list, a string or an object where the model has something else;
- helm shows nothing usable for an empty value, so the template must supply something. Only the display gets it, never the model;
- helm marks the control as touched too early, for example on every change or when a popup closes. The directive calls the form's `onTouched` callback when focus leaves instead. Don't use `markAsTouched()` for that: with `updateOn: 'blur'`, the callback is what saves the value;
- helm's output also emits when the form writes a value. The directive compares with the value it holds, so only the user's changes are left.

When options are involved, giving helm the option objects as values, or their indexes where only strings work, avoids most of the conversion. Options with an empty value then work without the key handling described under [Select options with an empty value](#select-options-with-an-empty-value). Build the select this way too, with the option objects as helm's values. The key handling and placeholder rules further down are only for a select that is bound directly. Keep the adapter in the type's own file when only one type uses it. If a list in the model has values without an option, keep them when the user picks another one.

Watch for these:

- An app can replace the picked value in `valueChanges`. Render the picked value first, before you update the form control, or helm sees no change and keeps showing it.
- In a radio group, an option with the value `null` can be picked while the field is still `undefined`. That is a change by the user.
- The group's `role`, id, label and `formlyAttributes` stay on helm's radio group. Only the adapter and `[formControl]` go on the element around it.
- Pass helm the same list or object until its content changes.
- Some controls show one input and store another, for example a search text next to a value. Both need the initial value.

## Attributes on composite controls

`formlyAttributes` writes `props.attributes` and `props.tabindex` to its host. Move them to where they take effect, and off the host:

- The tabindex goes to the elements that take focus. In a radio group or multicheckbox that means every option, never the group.
- On the checkbox and select, `aria-*` attributes go to the inner button, except `aria-describedby`, which spartan manages. On a radio group or multicheckbox they stay on the group.

Repeat this after each render, for example with `afterEveryRender`, because options and attributes can change. `ngAfterViewChecked` misses the times when only helm's own view updates. Take the values from `props`, not from the host: `formlyAttributes` writes each value only once, and helm can remove it again.

## Select options with an empty value

spartan treats `null`, `undefined` and `''` as "nothing selected". Users still expect a "None" option to work:

This applies only when the select is bound directly, so that helm gets the option values themselves:

- **Label:** spartan shows the placeholder for these values. Pass the matching option's label as the placeholder when there is one. Compare with spartan's own `value()`, because `formControl.value` is out of date with `updateOn: 'submit'`.
- **Keyboard:** with Enter or Space, spartan closes the list without selecting a `null` or `undefined` option. Handle the key before spartan does: listen in the capture phase (`Renderer2.listen` with `{ capture: true }`), take `keyManager.activeItem`, and call `select(item.value())` on the select. `viewChild(BrnSelectBaseToken)` gives you either version. The item's own `select()` is protected. Stop the event as well, or Enter opens the list again. That also stops `formlyAttributes`, so call `props.keydown` yourself.
- **Space while typing:** leave Space alone while the user is typing an option name (`keyManager.isTyping()`). Otherwise typing "New York" picks "None" at the space.

## Helm contract

Look for these in the user's helm source. They are the stock names in spartan 1.11; the user's may differ.

- `field`: `[hlmField]` with `forceInvalid`, providing `BrnFieldA11yService`; `[hlmFieldGroup]`; `[hlmFieldLabel]`; `[hlmFieldDescription]` with `id`; `hlm-field-error` with `id` and `forceShow`.
- `label`: `[hlmLabel]`.
- `input` and `textarea`: `[hlmInput]` / `[hlmTextarea]` with `id`.
- `checkbox`: `hlm-checkbox` with `inputId`, `required`, `disabled`, `checked`, `forceInvalid` and the `checkedChange` output.
  Don't bind `[required]` on an element that also has `[formControl]`: Angular's own required validator matches it, and Formly already validates.
- `radio-group`: `hlm-radio-group` with the `valueChange` output; `hlm-radio` with `value`, `inputId` and `disabled`; `hlm-radio-indicator`.
- `select`: `hlm-select` and `hlm-select-multiple` with `itemToString`, `isItemEqualToValue` and the `valueChange` output; `hlm-select-trigger` with `buttonId`; `hlm-select-value` with `placeholder`; `hlm-select-content` with `*hlmSelectPortal`; `hlm-select-group`; `hlm-select-label`; `hlm-select-item` with `value` and `disabled`.

The checkbox, radio group and both selects must be `ControlValueAccessor`s.
