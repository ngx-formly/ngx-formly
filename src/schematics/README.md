# @ngx-formly/schematics

Angular CLI schematics for adding Formly to standalone and NgModule applications. Formly 12 requires Angular 22 or newer.

## Usage

For a standalone app on Formly 11 or `12.0.0-next.0`, follow the [manual setup guide](https://formly.dev/guide). Those versions require an NgModule for `ng add`.

The following examples use stable Formly 11 in an NgModule app. To use a v12 build with standalone support, replace `@^11` with that build's exact version.

```sh
ng add @ngx-formly/schematics@^11 --ui-theme=bootstrap
```

Replace `bootstrap` with `material`, `ionic`, `optimus-ui`, `kendo`, `ng-zorro-antd`, or `nativescript`. The `primeng` option is deprecated. [Migrate to Optimus UI](https://github.com/ngx-formly/ngx-formly/blob/main/src/ui/optimus-ui/README.md#migrate-from-primeng). Omit `--ui-theme` if you plan to register your own field types.

For a workspace with multiple projects, specify the target:

```sh
ng add @ngx-formly/schematics@^11 --project=my-app --ui-theme=material
```

## What the v12 schematic changes

- Adds `@angular/forms`, `@ngx-formly/core` and the selected `@ngx-formly/<theme>` to `package.json` and schedules installation. Use `--skip-package-json` if you manage these dependencies yourself.
- In a standalone app, adds `provideFormlyCore([withFormlyFieldExpression(), ...withFormlyBootstrap()])` to the application providers for the Bootstrap example above. Without a theme, only `withFormlyFieldExpression()` is passed to core. Import `ReactiveFormsModule` and `FormlyForm` in the component that displays the form.
- In an NgModule app, imports `ReactiveFormsModule`, `FormlyModule.forRoot()` and the selected Formly theme module into the application module.

If the standalone providers already include a `provideFormlyCore` call, the schematic leaves it unchanged. Add any new theme to that call manually.

The schematic checks local constants and simple zero-argument helpers with a single return expression. If it cannot check a provider list or helper imported from another application file, it names the unresolved reference and asks for [manual setup](https://formly.dev/guide). It does not inspect the internals of third-party packages.

Complete the UI library's setup, including its dependencies, global styles, and providers. The schematic does not configure those or create a form component.

## UI setup guides

| Theme           | Package instructions                                                                 |
| --------------- | ------------------------------------------------------------------------------------ |
| `bootstrap`     | [@ngx-formly/bootstrap](https://www.npmjs.com/package/@ngx-formly/bootstrap)         |
| `material`      | [@ngx-formly/material](https://www.npmjs.com/package/@ngx-formly/material)           |
| `ionic`         | [@ngx-formly/ionic](https://www.npmjs.com/package/@ngx-formly/ionic)                 |
| `primeng`       | [@ngx-formly/primeng](https://www.npmjs.com/package/@ngx-formly/primeng)             |
| `optimus-ui`    | [@ngx-formly/optimus-ui](https://www.npmjs.com/package/@ngx-formly/optimus-ui)       |
| `kendo`         | [@ngx-formly/kendo](https://www.npmjs.com/package/@ngx-formly/kendo)                 |
| `ng-zorro-antd` | [@ngx-formly/ng-zorro-antd](https://www.npmjs.com/package/@ngx-formly/ng-zorro-antd) |
| `nativescript`  | [@ngx-formly/nativescript](https://www.npmjs.com/package/@ngx-formly/nativescript)   |

## Documentation

- [Formly guide](https://formly.dev/guide)
- [Upgrade to Formly 12](https://github.com/ngx-formly/ngx-formly/blob/release/v12/UPGRADE-12.0.md)
- [Source](https://github.com/ngx-formly/ngx-formly/tree/release/v12/src/schematics)
