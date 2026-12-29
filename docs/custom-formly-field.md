# Custom Types

## Prebuilt Types

While it is recommended to create your own templates for ultimate customization and flexibility,
there are prebuilt templates you can use:

  - Material
  - Bootstrap
  - Ionic
  - Kendo
  - Optimus UI
  - PrimeNG (deprecated)
  - NG-ZORRO


## Creating a Custom Type

Creating a custom type is quite easy, but also very flexible. The following example shows how we can create a simple input type:

The live example can be found in stackblitz: [demo](https://stackblitz.com/edit/ngx-formly-custom-template)

  ### 1. Defining the Field Type class and its template:

  First you have to create a component representing the field which extends `FieldType` class.

  ```typescript
  import { Component } from '@angular/core';
  import { FieldType, FieldTypeConfig } from '@ngx-formly/core';

  @Component({
    selector: 'formly-field-input',
    template: `
      <input type="input" [formControl]="formControl" [formlyAttributes]="field">
    `,
  })
  export class InputFieldType extends FieldType<FieldTypeConfig> {}
  ```

  > We passed a `formControl` instance which is created by Formly to the `input`, to let Formly know that this is the input that you want to associate with your model.

  ### 2. set an aliase for `InputFieldType` component in the App Config (Optional):

  > Note: This step is required only for JSON powered forms (see "Method-2" below).

  ```typescript
  import { InputFieldType } from './input-field.type';

  export const appConfig: ApplicationConfig = {
    providers: [
      provideFormlyCore({
        types: [
          { name: 'input', component: InputFieldType },
        ],
      }),
    ],
  };
  ```

  > `types: [ ... ]` allows you to specify a custom type which you can use in your field configuration.
  >
  > A typical Type requires two properties:
  > 1. `name`: The name of the component type. You use this in the `type` option of a field.
  > 2. `component`: the component that Formly should create when this type is set.

  ### 3. Use the created custom type in the form config:
  * Method 1: Pass the `InputFieldType` component to the field config.

    ```typescript
    import { InputFieldType } from './input-field.type';

    export class AppComponent {
      fields: FormlyFieldConfig[] = [
        {
          key: 'firstname',
          type: InputFieldType,
        },
      ];
    }
    ```

  * Method 2: Pass the `InputFieldType` alias (defined in App Config) to the field config.

    ```typescript
    export class AppComponent {
      fields: FormlyFieldConfig[] = [
        {
          key: 'firstname',
          type: 'input',
        },
      ];
    }
    ```

## Lazy Loading Types

A type that is registered with `component` is part of the bundle that contains the configuration. For a type that only some forms use, register it with `loadComponent` to download it the first time a form needs it. Wrappers support `loadComponent` too.

```typescript
provideFormlyCore({
  types: [
    {
      name: 'datepicker',
      loadComponent: () => import('./datepicker.type').then((m) => m.DatepickerType),
      wrappers: ['form-field'],
    },
  ],
  wrappers: [
    { name: 'panel', loadComponent: () => import('./panel.wrapper').then((m) => m.PanelWrapper) },
  ],
});
```

Field configurations stay the same: `{ key: 'start', type: 'datepicker' }`. Remove every static import of the component, or it stays in the original bundle. If the component is the default export of its file, `loadComponent: () => import('./datepicker.type')` is enough.

- The component must be standalone.
- A type or wrapper uses either `component` or `loadComponent`, not both.
- The loader runs in the injection context of the application, so it can call `inject()`.
- Server rendering waits for the components.

See the [live example](https://formly.dev/examples/advanced/lazy-types).

### While a form loads

The form loads its types and wrappers in parallel, then displays all its fields at once. Forms without lazy types, and forms whose types are already loaded, are built synchronously as usual.

Use the `initializing` signal of `<formly-form>` to display a loading message:

```html
@if (formly.initializing()) {
  <p role="status">Loading the form…</p>
}
<formly-form #formly [form]="form" [model]="model" [fields]="fields" [options]="options" />
```

Until then the form has no controls, so `form.get('start')` returns `null`, and functions such as `options.resetModel` are not defined. If you pass no `[form]`, Formly creates it with the fields. The form stays invalid with the error `formlyLoading`. When you replace the `fields` of a form, its previous controls stay available until the new fields are loaded.

The types inside a `fieldArray` object are loaded with the form. A `fieldArray` function can return a type that was not known at that point. Only the new field then waits for its component, while the rest of the form stays usable. The form is invalid until the field is ready, and `field.formControl` is a temporary, invalid control that is not part of the form.

### When a component fails to load

Formly logs the error and displays the other fields. The form stays invalid while the field is visible, because it is incomplete. Check `form.valid` before you submit rather than `form.invalid`: if all the other fields are disabled, Angular gives the form the status `DISABLED`, for which both are `false`. The next form that uses the type calls its loader again.

Trying again does not always help. Some browsers remember a failed `import()`, and a file can be gone after a new version of the application is deployed. Offer to reload the page in these cases.
