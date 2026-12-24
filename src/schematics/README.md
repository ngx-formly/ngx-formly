# @ngx-formly/schematics

Angular CLI schematics for adding Formly to standalone and NgModule applications. Formly 12 requires Angular 22 or newer.

## Usage

To try the Formly 12 prerelease, run this in your Angular workspace.

```sh
ng add @ngx-formly/schematics@next --ui-theme=bootstrap
```

Replace `bootstrap` with `material`, `ionic`, `optimus-ui`, `kendo`, `ng-zorro-antd`, or `nativescript`. The `primeng` option is deprecated. [Migrate to Optimus UI](https://github.com/ngx-formly/ngx-formly/blob/main/src/ui/optimus-ui/README.md#migrate-from-primeng). Omit `--ui-theme` if you plan to register your own field types.

For a workspace with multiple projects, specify the target:

```sh
ng add @ngx-formly/schematics@next --project=my-app --ui-theme=material
```

## What it changes

- Adds `@angular/forms`, `@ngx-formly/core` and the selected `@ngx-formly/<theme>` to `package.json` and schedules installation. Use `--skip-package-json` if you manage these dependencies yourself.
- In a standalone app, adds `provideFormlyCore([withFormlyFieldExpression(), ...withFormlyBootstrap()])` to the application providers for the Bootstrap example above. Without a theme, only `withFormlyFieldExpression()` is passed to core. Import `ReactiveFormsModule` and `FormlyForm` in the component that displays the form.
- In an NgModule app, imports `ReactiveFormsModule`, `FormlyModule.forRoot()` and the selected Formly theme module into the application module.

If the standalone providers already include a `provideFormlyCore` call, the schematic leaves it unchanged. Add any new theme to that call manually. For dynamic provider lists or imports the schematic cannot safely update, follow the [manual setup guide](https://formly.dev/guide).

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
