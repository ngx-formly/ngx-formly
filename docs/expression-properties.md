# Formly Expressions

## 1. Dynamically Change field properties

Expressions allow you to dynamically change field properties.
For example, you can disable a form field dynamically. The value of this property can be `string`, `function`, `Observable` or `signal`.
You can see an example using string value [here](https://stackblitz.com/edit/angular-formly-eehxjb?file=app/app.component.ts)

```typescript
{
  key: 'text2',
  type: 'input',
  props: {
    label: 'Hey!',
    placeholder: 'This one is disabled if there is no text in the other input',
  },
  expressions: {
    'props.disabled': '!model.text',
  },
},
```
The field will be hidden when *model.text* is empty

Example with function value:

```typescript
{
  key: 'country',
  type: 'input',
  props: {
    label: 'field 2',
    placeholder: ''
  },
  expressions: {
    'props.disabled': (field: FormlyFieldConfig) => {
      return !field.model.text;
    },
  }
}
```

The field will be hidden when *formState.mainModel.text* is empty

:::note

You can use the `formState` to store information. In the example we keep the model. `formState` is a property of options. [Read more](https://formly.dev/examples/form-options/form-state)

```typescript
options = {
  formState: {
    mainModel: this.model,
  },
};
```

:::

### Container groups and cascadeDisabled

By default, disabling a container `fieldGroup` (statically or via an expression) cascades the disabled state down to its child fields. Set `cascadeDisabled: false` on layout container wrappers (e.g. cards, panels) to prevent a container-level disabled state from disabling inner controls:

```typescript
{
  props: { label: 'Card Panel' },
  cascadeDisabled: false,
  expressions: { 'props.disabled': '!model.text' },
  fieldGroup: [
    {
      key: 'independent',
      type: 'input',
      props: { label: 'Independent Child' },
    },
  ],
}
```

### Signals

Pass a signal or a `computed` to update the property as soon as it changes, even when the model does not change:

```typescript
locked = signal(false);
cityLabel = computed(() => (this.locked() ? 'City (locked)' : 'City'));

fields: FormlyFieldConfig[] = [
  {
    key: 'city',
    type: 'input',
    expressions: {
      'props.disabled': this.locked,
      'props.label': this.cityLabel,
    },
  },
];
```

A `computed` runs again only when the signals it reads change, not on every expression check.

Pass the signal itself. A function that reads a signal, such as `() => this.locked()`, is still evaluated only during
expression checks, so it does not update when the signal changes.
A signal does not receive the `field` argument; use a function expression when you need it.
See the [signal expressions example](https://formly.dev/docs/examples/field-options/signal-expressions).

### Disabled groups

A disabled group disables its children. When the group becomes enabled, each child's disabled expression is
reapplied, including observable expressions. A child whose expression returns `true` stays disabled.
This also applies to nested groups and arrays, including their child controls.
See the [expression properties example](https://formly.dev/docs/examples/field-options/expression-properties).

## 2. Conditional Rendering

Use the top-level `hide` property for a boolean. To make visibility conditional, set `expressions.hide` to a string expression, a function, an observable, or a signal.

First option with *string value*:

You can see an example [here](https://stackblitz.com/edit/angular-formly-f79kb3?file=app/app.component.ts)
```typescript
{
  key: 'iLikeTwix',
  type: 'checkbox',
  props: {
    label: 'I like twix',
  },
  expressions: { hide: '!model.name' },
}
```
Second option with *function value*:

You can see an example [here](https://stackblitz.com/edit/angular-formly-ndfcmz?file=app/app.component.ts)

```typescript
{
  key: 'country',
  type: 'input',
  props: {
    label: 'Country',
    placeholder: 'set city field to 123'
  },
  expressions: {
    hide: (field: FormlyFieldConfig) => {
      return field.model?.city === "123";
    },
  }
},
```

Changing the top-level `hide` boolean directly. You can see an example [here](https://stackblitz.com/edit/angular-formly-dpyzb9?file=app/app.component.ts)

HTML
```html
<button (click)="toggle()">Click me</button>
```

```typescript
fields: FormlyFieldConfig[] = [
  {
    key: 'country',
    type: 'input',
    props: {
      label: 'Street',
      placeholder: ''
    },
  },
];

toggle(){
  this.fields[0].hide = !this.fields[0].hide;
}
```

:::note

By default, the model's value is cleared when the field becomes hidden. If you want to preserve the value of a hidden field, use one of the following solution: 

To preserve for a specific field pass `false` to `resetOnHide`:
```patch
let fields: FormlyFieldConfig[] = [
  {
    key: 'text',
    type: 'input',
+   resetOnHide: false
  }
]
```

To preserve for all fields pass `false` to `resetFieldOnHide`:
```patch
provideFormlyCore({
+ extras: {
+   resetFieldOnHide: false,
+ },
})
```

:::

### Circular hide expressions

Hiding a field can clear its value, and showing it can restore its `defaultValue`. Avoid hide expressions that repeatedly toggle because of these changes. For example, a field with `defaultValue: 'Yes'` and `hide: "model.enabled && model.x === 'Yes'"` will alternate between hidden and visible when its key is `x` and `model.enabled` becomes `true`.

Formly limits the number of passes used to process visibility changes. The internal limit is `Math.max(100, 2 * fieldCount)`, where `fieldCount` includes the root, nested groups, and instantiated array items at the start of the check. Fields added during the check do not increase its limit. This is a safety limit; exceeding it does not prove that the expressions contain a cycle.

When the limit is reached with visibility changes still pending, Formly logs this warning and throws an error that includes the pass count:

```text
[Formly] The form may be inconsistent. Check for circular hide expressions
```

After a runtime failure, correct the expression and explicitly call `options.checkExpressions` with the root field to retry. Pending visibility changes are retained, but previously cleared values and emitted events are not rolled back. If the error occurred during initial form construction, correct the configuration and rebuild the form. The guard limits repeated checks; it cannot interrupt an expression function that never returns.

## 3. Get notified about an expression changes


Formly provide a way to get notified about the field changes through `options.fieldChanges` property which includes evaluted expressions. In order to get notified for a specific expression changes, subscribe to `options.fieldChanges` and check the emitted event.

The emitted event object include the following info:

| Property | Description                    |
| -------- | ------------------------------ |
| field    | The field instance             |
| type     | Event type, for expression changes it should be equal to `expressionChanges` |
| property | The evaluated expression key   |
| value    | The evaluated expression value |

Rebuilding the form emits `expressionChanges` when an expression is evaluated for the first time, its result changes, or Formly corrects an out-of-sync disabled state. Objects and arrays are compared by their serialized content, not by reference, and so is a `Map` or `Set` that an expression returns directly. A `Map` or `Set` nested inside another value is not inspected.

Example ([Demo](https://stackblitz.com/edit/angular-yobrug?file=src/app/app.component.ts)): The following example print a console log when a the `city` field is rendered:

```typescript
{
  key: 'city',
  type: 'input',
  expressions: {
    hide: (field: FormlyFieldConfig) => {
      // city field is rendered only when `country` is set
      return !(field.model?.country);
    },
  },
  hooks: {
    onInit: (field) => {
      return field.options.fieldChanges.pipe(
        filter(e => {
          return e.type === 'expressionChanges'
            && e.field === field
            && e.property === 'hide'
            && e.value === false
        }),
        tap(e => console.warn('City field is shown', e)),
      )
    }
  }
},
```

## 4. Expression Evaluation

By default, Formly evaluates field expression strings using `new Function()`. To support a strict Content Security Policy (CSP), add `withFormlyFieldExpression()` to your Formly configuration in `app.config.ts`. The parser never falls back to `eval()` or `new Function()`.

### Register application functions

Call `withFormlyFieldExpression()` without options for the built-in syntax. To reuse application logic in JSON, register synchronous functions in `app.config.ts`. Only field expressions in that Formly configuration can call them. String validators cannot.

```typescript
import { provideFormlyCore, withFormlyFieldExpression } from '@ngx-formly/core';
import { withFormlyBootstrap } from '@ngx-formly/bootstrap';

function formatColor(value: unknown): string {
  return value === 'green' ? 'Green' : value === 'blue' ? 'Blue' : 'this color';
}

export const appConfig = {
  providers: [
    provideFormlyCore([
      ...withFormlyBootstrap(),
      withFormlyFieldExpression({ functions: { formatColor } }),
    ]),
  ],
};
```

In the [JSON-powered example](https://formly.dev/examples/other/json-powered), choosing Blue sets `model.color` to `'blue'`. The label calls `formatColor(model.color)` to display "Why did you choose Blue?"

```json
{
  "key": "reason",
  "type": "textarea",
  "props": { "label": "Why?" },
  "expressions": {
    "hide": "!['green', 'blue'].includes(model.color)",
    "props.disabled": "!(model.firstName ?? '').trim()",
    "props.label": "`Why did you choose ${formatColor(model.color)}?`"
  }
}
```

- **Define each name directly on `functions`.** Inherited functions are unavailable. Avoid reserved identifiers such as built-ins (`Number`), context names (`model`), language keywords, and prototype names (`constructor`).
- **Call the function by name.** The parser evaluates arguments as expressions and skips calls in unselected branches. It rejects unknown names, `model.formatColor(model.color)`, and `model['formatColor'](model.color)`.
- **Validate inputs and avoid side effects.** JSON controls the arguments and Formly may call a function repeatedly. Register only functions safe to expose to the JSON author. Async functions are unsupported.

Hiding a field cannot enforce authorization. Check permissions on the server.

### Evaluate a rule without building a form

In Formly v12, `compileExpression()` parses a string once and returns a function you can call with different models.
It uses the same CSP-safe syntax as `withFormlyFieldExpression()` and runs in Node.js without loading Angular.
For example, a checkout can decide whether to include an address step before it creates any fields.

```typescript
import { compileExpression } from '@ngx-formly/core/expressions';

const rule = 'isPickup(model.delivery) || !formState.requiresShipping';
const functions = { isPickup: (delivery: unknown) => delivery === 'pickup' };
const skipAddress = compileExpression(rule, { functions });
const formState = { requiresShipping: true };

skipAddress({ model: { delivery: 'pickup' }, formState }); // true
skipAddress({ model: { delivery: 'shipping' }, formState }); // false
```

Pass the same `model` a field would see, which can be a nested object. Optional `formState` defaults to `{}`.
Functions belong to the compiled rule. To share them with a form, pass the same `functions` to `withFormlyFieldExpression({ functions })`.

An editor can catch errors from `compileExpression()` before running the rule. Invalid syntax, unknown functions and
references to `field` throw during compilation. A missing model property can still yield `undefined` at evaluation time.

The function returns the expression's value. Formly handles inherited visibility, field lifecycle and validation.
The [JSON-powered example](https://formly.dev/examples/other/json-powered) evaluates the same `hide` rule for each
color to show which choices lead to a follow-up question.

### Supported syntax

Field expressions can read `model`, `formState`, and `field`. You can combine the following operations with comparisons, arithmetic, logical operators, parentheses, and ternaries.

| Operation | Example |
| --- | --- |
| Optional property and index access | `model?.items?.[0]?.name` |
| Array literals and membership | `['draft', 'pending'].includes(model.status)`, `model.roles?.includes('admin')` |
| String searches | `model.code?.startsWith('A')`, `model.name?.includes(' ')` |
| Chained string methods | `model.email?.trim().toLowerCase().endsWith('@example.org')`, `model.code?.toUpperCase()` |
| Nullish defaults | `model.quantity ?? 1` |
| Unary plus, minus, and type checks | `+model.quantity`, `-model.amount`, `typeof model.value === 'string'` |

#### Labels and nested conditions

Use backticks for a template literal, as in the label above. Each `${...}` uses the same restricted expression syntax. To display a literal backtick or `${`, escape it with a backslash. Double the backslash in JSON, as in `\\${model.color}`.

Template literals also support hexadecimal and Unicode escapes. In JSON, `\\x24` displays a dollar sign and `\\u00a0` inserts a nonbreaking space. The parser rejects incomplete escapes.

```json
{
  "expressions": {
    "props.label": "`Total: ${Math.round(model.price * Number(model.quantity))}`",
    "props.description": "model.member ? model.premium ? 'Gold' : 'Standard' : 'Guest'"
  }
}
```

You can nest a ternary in either branch without parentheses. Only the selected branch runs, so the description checks `model.premium` only for members.

#### Built-in functions

The parser recognizes these calls directly without exposing global objects or constructors.

| Operation | Example |
| --- | --- |
| Round to the nearest integer, down, or up | `Math.round(model.price)`, `Math.floor(model.price)`, `Math.ceil(model.price)` |
| Convert to a number, string, or boolean | `Number(model.quantity)`, `String(model.id)`, `Boolean(model.enabled)` |
| Check for an array | `Array.isArray(model.items)` |
| Count an object's own enumerable string keys | `Object.keys(model.address ?? {}).length` |

Conversions follow JavaScript rules. For example, `Boolean('false')` is `true` because the string is nonempty.

The empty object `{}` is the only supported object literal. In the last example, it makes the count zero when the address is missing.

#### Handling missing values

- **Optional chaining (`?.`)** stops the chain if the value is `null` or `undefined`. It returns `undefined` without evaluating later indexes or method arguments.
- **Nullish coalescing (`??`)** evaluates the fallback only if the value is `null` or `undefined`. It keeps `0`, `false`, and `''` unchanged.

Use parentheses when mixing `??` with `&&` or `||`, as in `(model.enabled ?? true) && model.available`.

#### Allowed methods

| Value type | Methods |
| --- | --- |
| Plain array | `includes` |
| Primitive string | `includes`, `startsWith`, `endsWith`, `trim`, `toLowerCase`, `toUpperCase` |

For `includes()`, the array must come from the same JavaScript realm as Formly. If another window or iframe supplies the array, copy it in your application before building the form, for example `model.roles = Array.from(iframeRoles)`.

Use dot notation to call a method, as in `model.roles.includes('admin')`. Bracket notation such as `model.roles['includes']('admin')` is invalid.

Only the built-in methods listed for each type are allowed. The parser rejects overrides, arbitrary function calls, and methods that change the array, such as `push()`.
