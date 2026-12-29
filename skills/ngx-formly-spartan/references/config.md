# Project config: `formly-spartan.json`

The skill keeps its choices for a project in `formly-spartan.json` at the workspace root. The project owns the file. Later runs read it before doing anything, and updates to the skill don't overwrite it.

The file holds only `generatedWith`, `types` and the values that differ from the defaults below. Keep it small: a default the skill changes later then reaches the project automatically.

## Keys and defaults

| Key | Default | Meaning |
| --- | --- | --- |
| `generatedWith` | — (always written) | `ngx-formly-spartan` plus the spartan and Formly versions used for the last generation, for example `"ngx-formly-spartan; @spartan-ng/brain 1.11.3; @ngx-formly/core 12.0.0"`. Use the resolved installed versions. A local or linked build reports `0.0.0-FORMLY-VERSION`; record it as `@ngx-formly/core local build`. Used as the baseline when regenerating and diffing. |
| `outputPath` | The app's source root plus `/app/formly`. For example `src/app/formly` on Angular CLI and `apps/<app>/src/app/formly` on Nx. | Where the components go. spartan has no standard location for app form code (`componentsPath` is for helm), so this is the default. |
| `helmImportAlias` | `config.importAlias` from spartan `info --json`, else `@spartan-ng/helm` | Import prefix for helm components, e.g. `@my-app/ui`. An alias detected from `components.json` is a default, so it isn't written. Write it only to point at a helm library that `components.json` doesn't describe. |
| `selectorPrefix` | `formly-spartan`, or `<prefix>-formly-spartan` when the app enforces a component selector prefix (e.g. `app-formly-spartan`) | Component selector prefix, e.g. `formly-spartan-input`. The helper directives use its camelCase form, e.g. `[formlySpartanFocus]` or `[appFormlySpartanFocus]`. A prefix derived from the project is a default, so it isn't written. |
| `classPrefix` | `FormlySpartan` | Class name prefix, e.g. `FormlySpartanInput`. |
| `types` | None: the user picks | What the user picked, as a list of names, for example `["input", "select", "card"]`. That includes the [layout names](layout.md#what-the-user-can-pick), such as `card` or `input-group`. Always written. Leave out the form-field wrapper, the group and the aliases, such as `number`. |
| `registerIn` | The file that calls `provideFormlyCore`, else the app's `app.config.ts` | Where `withFormlySpartan()` gets registered. |
| `rules` | `[]` | Free-text project conventions the generated code must follow, e.g. `"Put each component template in its own .html file"` or `"Files use the .component.ts suffix"`. Rules can change style and structure, never the [integration rules](integration.md). They don't apply to the specs. |

See [the example](../assets/formly-spartan.example.json) for every key in use.

## On each run

1. Read the file if it exists. Otherwise start from the defaults.
2. Resolve each value: an explicit config value, then the detected value, then the default.
3. If the user asks for a different choice during the run (another folder, another type), use it and record it.
4. Write the file back with `generatedWith`, `types` and only the values that differ from the defaults.
