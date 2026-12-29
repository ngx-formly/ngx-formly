# Upgrade from 11.0 to 12.0

If you are upgrading from Formly v10 or earlier, first follow the
[v11 upgrade guide](https://github.com/ngx-formly/ngx-formly/blob/main/UPGRADE-11.0.md).

Formly v12 removes field APIs deprecated by v6. You can make these changes while running v11. Update field definitions stored as JSON or returned by your server as well as those in TypeScript.

## Try the v12 prerelease

Formly v12 still requires Angular 22 or newer. Pin core and every UI adapter to the same prerelease version. A Bootstrap application can try v12 with this command.

```sh
npm install --save-exact @ngx-formly/core@12.0.0-next.0 @ngx-formly/bootstrap@12.0.0-next.0
```

## Field props and custom templates

Rename `templateOptions` to `props`. In a custom field type or wrapper, change `this.to` to `this.props` and use `props.label` in the Angular template. Replace `FormlyTemplateOptions` with `FormlyFieldProps` and declare your custom options explicitly.

```ts
import { FieldType, FieldTypeConfig, FormlyFieldProps } from '@ngx-formly/core';

interface CurrencyProps extends FormlyFieldProps {
  currency: string;
}

export class CurrencyField extends FieldType<FieldTypeConfig<CurrencyProps>> {
  get currency() {
    return this.props.currency;
  }
}
```

## Reserved field property `root`

Formly v12 reserves `field.root` as a read-only reference to the topmost field in the form. If you store custom metadata in `root` on a field, move it to `props.root` in TypeScript and stored JSON. Update expressions to read `field.props.root` and write to `'props.root'`.

Move custom `defaultOptions.root` values to `defaultOptions.props.root` too. Otherwise, Formly can merge those defaults into the topmost field and change the form model or disable other controls. Model properties named `root` and fields with `key: 'root'` need no changes.

## Expressions and visibility

Move `expressionProperties` entries to `expressions` and rename expression targets such as `templateOptions.disabled` to `props.disabled`. A callback now takes the field as its first argument. Read the model from `field.model` and form state from `field.options.formState`.

```diff
- expressionProperties: {
-   'templateOptions.disabled': (model, formState, field) => formState.locked || model.country !== 'CH',
+ expressions: {
+   'props.disabled': (field) => field.options?.formState?.locked || field.model.country !== 'CH',
+   hide: (field) => !field.model.hasAddress,
  },
- hideExpression: (model) => !model.hasAddress,
```

For a constant `hideExpression: true`, use `hide: true`. String expressions can read `model`, `formState`, and `field`. Replace `'this.field.props.label'` with `'field.props.label'`. Observables and Angular signals remain valid expression values. If you subscribe to `options.fieldChanges`, update filters such as `templateOptions.options` to `props.options`.

The CSP-safe parser now rejects adjacent minus signs (`--`) and unterminated strings. Before upgrading, check your string validators and any field expressions that use `withFormlyFieldExpression()`. Rewrite `model.qty--1` as `model.qty - (-1)` and add missing closing quotes, including in stored JSON.

The parser no longer reads inherited `constructor` or `__proto__` properties. Replace checks such as `model.items.constructor.name === 'Array'` with `Array.isArray(model.items)`. JSON fields with these names remain readable.

## Defaults and presets

Replace `optionsTypes` with a field preset or compose the defaults in your field factory. Previously, Formly filled missing values in this order:

1. Values on the field.
2. Formly's built-in defaults for the field.
3. Registered type defaults, including inherited defaults.
4. Each `optionsTypes` entry, in array order. The first entry supplying a value won.
5. Defaults on the field component instance.

For example, v11 sets `props.disabled` to `false` on a keyed input before merging `optionsTypes`. A `locked` options type that supplies `disabled: true` therefore leaves the input enabled. A v12 preset runs earlier and its `disabled: true` disables the input. To preserve the old behavior, set `props: { disabled: false }` on the field that uses the preset.

For example, suppose `optionsTypes: ['person', 'contact']` supplied these flat props. Build the preset from lowest to highest priority. Include any overlapping registered type defaults last because the preset is applied before the type is built.

```ts
const contact = { label: 'Contact', placeholder: 'Full name' };
const person = { label: 'Name', required: true };
const inputTypeDefaults = { required: false };

const namePreset = {
  name: 'personName',
  config: { type: 'input', props: { ...contact, ...person, ...inputTypeDefaults } },
};

// Include both providers in the application's provider list.
const providers = [provideFormlyPreset(), provideFormlyCore({ presets: [namePreset] })];

// The field overrides the preset. Its label is "Display name", its placeholder
// is "Full name", and required is false.
const field = { key: 'name', type: '#personName', props: { label: 'Display name' } };
```

For nested options such as `props.attributes`, compose each nested object in the same order. The old merge filled null, undefined, and empty-string values from the next default and kept arrays as a unit. A shallow object spread only reproduces the precedence for populated, flat props. See the [field presets guide](https://formly.dev/guide/formly-field-presets) for registration.

## Lazy loaded types and wrappers

Types and wrappers can now use `loadComponent` instead of `component`, so `WrapperOption.component` is optional. With strict TypeScript, code that passes the component of a wrapper to an API such as `createComponent` no longer compiles, even if the wrapper is not lazy loaded. Check the component before you use it.

```ts
const { component } = config.getWrapper('panel');
if (!component) {
  throw new Error('The "panel" wrapper is not loaded.');
}

const ref = viewContainerRef.createComponent(component);
```

`FormlyForm` has a new `initializing` signal, which is `true` until the components of a form are loaded. If you extend `FormlyForm` and your class has a member with that name, rename your member.

## Length validation

Use `props.minLength` and `props.maxLength`. Formly's built-in validators emit `minLength` and `maxLength` errors. Use the same capitalization for per-field `validation.messages`, global `validationMessages` registrations, and code that reads `formControl.errors`.

```ts
const field = {
  key: 'name',
  props: { minLength: 2 },
  validation: { messages: { minLength: 'Enter at least two characters.' } },
};
```

For a global message, register `{ name: 'maxLength', message: 'Name is too long.' }`. Native HTML attributes still use `minlength` and `maxlength`. If you register Angular's validators directly or supply a custom validator, use the exact error key that validator returns.

## JSON Schema

Use `props` inside `widget.formlyConfig`. The `map` callback receives the field after Formly merges the widget overrides. Read and write `field.props` there too.

```ts
const schema = { type: 'string' as const, widget: { formlyConfig: { props: { label: 'City' } } } };
const field = formlyJsonschema.toFieldConfig(schema, {
  map: (field) => ({ ...field, props: { ...field.props, placeholder: field.props?.label } }),
});
```

## NativeScript textarea

Replace `FormlyNsTextareaFieldModule` with the capitalized `TextArea` spelling in imports and NgModule registrations.

```ts
import { FormlyNsTextAreaFieldModule } from '@ngx-formly/nativescript/textarea';
```

## Signal Forms (experimental)

[Signal Forms support](docs/properties-options.md#signalforms-experimental) is off by default. When you add `provideFormlySignals()` from `@ngx-formly/core/signals`, Formly creates a `SignalFormControl` for each keyed leaf field. Update any `instanceof FormControl` checks in custom code and review the [supported control operations](docs/properties-options.md#supported-control-operations). Fields with `asyncValidators` throw a Formly error; set `options.signalForms` to `false` on those forms.
