# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## [12.0.0-next.0](https://github.com/ngx-formly/ngx-formly/compare/v11.4.1...v12.0.0-next.0) (2026-12-23)

This first Formly 12 prerelease requires Angular 22 or newer. Install `12.0.0-next.0` for core and each UI adapter together. See the [v12 upgrade guide](https://github.com/ngx-formly/ngx-formly/blob/v12.0.0-next.0/UPGRADE-12.0.md) for installation and migration examples.

### Breaking changes

* **core:** Replace `templateOptions`, `FormlyTemplateOptions`, and the inherited `to` getter with `props`, `FormlyFieldProps`, and `this.props`. Use `props` in select fields, JSON Schema widget overrides, and map callbacks.
* **core:** Replace `expressionProperties` with `expressions`. Replace `hideExpression` with `hide` for a boolean or `expressions.hide` for conditional visibility. Callbacks receive the field. String expressions can read `field` directly. Formly no longer binds `this.field`.
* **core:** Replace `optionsTypes` with presets or explicit defaults. Replace `minlength` and `maxlength` with `minLength` and `maxLength` for Formly length props, built-in error keys, and local or global messages.
* **core:** In CSP expressions and string validators, rewrite `model.qty--1` as `model.qty - (-1)` and close unterminated strings. The parser no longer reads inherited `constructor` or `__proto__` properties. Use `Array.isArray(model.items)` to check for arrays.
* **nativescript:** Replace `FormlyNsTextareaFieldModule` with `FormlyNsTextAreaFieldModule`.

### Features

* **core:** Try [experimental Signal Forms](https://github.com/ngx-formly/ngx-formly/blob/v12.0.0-next.0/docs/properties-options.md#signalforms-experimental) with `provideFormlySignals()` from `@ngx-formly/core/signals`. Reactive Forms remain the default. Set `options.signalForms` to `false` for forms that need async validators ([#4264](https://github.com/ngx-formly/ngx-formly/pull/4264)).
* **core:** Use array literals, membership checks, string methods, `??`, unary signs, and `typeof` in [CSP expressions](https://github.com/ngx-formly/ngx-formly/blob/v12.0.0-next.0/docs/expression-properties.md). Build labels with template literals, conversions, rounding, collection checks, and nested conditions ([#4295](https://github.com/ngx-formly/ngx-formly/pull/4295), [#4296](https://github.com/ngx-formly/ngx-formly/pull/4296)).
* **core:** Register synchronous application functions with `withFormlyFieldExpression({ functions })`. Only field expressions in that configuration can call them. String validators retain the built-in functions ([#4298](https://github.com/ngx-formly/ngx-formly/pull/4298)).
* **mcp:** The JSON validator and the documentation site now flag removed field options and expression targets ([#4281](https://github.com/ngx-formly/ngx-formly/pull/4281)).

### Bug fixes

* **core:** Preserve application validators when replacing fields or rebinding array controls ([#4286](https://github.com/ngx-formly/ngx-formly/pull/4286)).
* **core:** Keep each form’s expression evaluator and registered functions when forms share options or reuse fields. Discard callbacks for removed or invalid expressions when switching configurations ([#4299](https://github.com/ngx-formly/ngx-formly/pull/4299)).
* **nativescript:** Dismissing a select dialog leaves the value unchanged ([#4285](https://github.com/ngx-formly/ngx-formly/pull/4285)).

## [11.4.1](https://github.com/ngx-formly/ngx-formly/compare/v11.4.0...v11.4.1) (2026-12-08)

### Bug fixes

* **core:** Keep experimental WebMCP out of application bundles unless the application opts in. When enabled, Formly loads WebMCP only in a browser that supports tool registration and when a form has a participating control ([#4283](https://github.com/ngx-formly/ngx-formly/pull/4283)).

### Migration

* **core:** If you use WebMCP in 11.3.0 or 11.4.0, import `provideFormlyWebMcp()` from `@ngx-formly/core/web-mcp` and add it to your providers. Keep your existing `webMcp` settings. See the [WebMCP guide](https://github.com/ngx-formly/ngx-formly/blob/v11.4.1/docs/web-mcp.md#enable-webmcp).

### Release tooling

* Publish npm packages independently so a failed upload can be retried without rerunning successful uploads ([48ec06a](https://github.com/ngx-formly/ngx-formly/commit/48ec06a932eddfd3956fb0449bf578d3058b0ffa)).

## [11.4.0](https://github.com/ngx-formly/ngx-formly/compare/v11.3.0...v11.4.0) (2026-12-07)

### Features

* **core:** Set `cascadeDisabled: false` on a container `fieldGroup` to let its children control their own disabled state. By default, disabling a group disables its children. See the [expression guide](https://github.com/ngx-formly/ngx-formly/blob/v11.4.0/docs/expression-properties.md#container-groups-and-cascadedisabled) ([#4277](https://github.com/ngx-formly/ngx-formly/pull/4277)).
* **optimus-ui:** Add `@ngx-formly/optimus-ui` for inputs, textareas, checkboxes, radios, selects, and an optional datepicker. Register the adapter with `withFormlyOptimusUI()`. The `ng add` schematic also accepts `--ui-theme=optimus-ui`. See the [installation guide](https://github.com/ngx-formly/ngx-formly/blob/v11.4.0/src/ui/optimus-ui/README.md#installation) ([#4278](https://github.com/ngx-formly/ngx-formly/pull/4278)).

### Deprecations

* **primeng:** Deprecate `@ngx-formly/primeng` in favor of `@ngx-formly/optimus-ui`. Existing PrimeNG applications can migrate their packages, providers, and theme imports using the [migration guide](https://github.com/ngx-formly/ngx-formly/blob/v11.4.0/src/ui/optimus-ui/README.md#migrate-from-primeng) ([#4278](https://github.com/ngx-formly/ngx-formly/pull/4278)).

### Bug fixes

* **core:** Skip duplicate `expressionChanges` events when a form rebuild leaves an expression value unchanged. Rebuilds still report changes and corrections to out-of-sync field properties, refresh select options, and keep validation messages current ([#4268](https://github.com/ngx-formly/ngx-formly/pull/4268)).
* **core:** Restore the visible field's validators when all fields sharing a control have been hidden and one is shown again ([#4280](https://github.com/ngx-formly/ngx-formly/pull/4280)).
* **json-schema:** Mark the form dirty when a user switches a `oneOf` or `anyOf` branch. Initial selection and programmatic branch changes preserve pristine state ([#4275](https://github.com/ngx-formly/ngx-formly/pull/4275)).

## [11.3.0](https://github.com/ngx-formly/ngx-formly/compare/v11.2.0...v11.3.0) (2026-11-16)

### Features

* **core:** Add experimental WebMCP support for browser agents to inspect validation and fill participating fields. Opt in with `webMcp: true`. Submission requires an explicit `options.webMcp.submit` callback. See the [WebMCP guide](https://github.com/ngx-formly/ngx-formly/blob/v11.3.0/docs/web-mcp.md) ([#4266](https://github.com/ngx-formly/ngx-formly/pull/4266)).
* **mcp:** Add `@ngx-formly/mcp`, a standalone server package for searching guides and API docs, retrieving example source, and checking field configuration JSON with the same rules as the website validator. The package requires Node.js 24 or newer and has no Angular runtime dependency. See the [MCP guide](https://github.com/ngx-formly/ngx-formly/blob/v11.3.0/docs/mcp.md) ([#4265](https://github.com/ngx-formly/ngx-formly/pull/4265)).
* **demo:** Edit the Formly configuration JSON on the homepage and see the form update as you type ([6810f84](https://github.com/ngx-formly/ngx-formly/commit/6810f8449a91a83c77191ab56615556bae04bfd6)).

### Bug fixes

* **core:** Preserve ranges such as `[0-9]` and escape literal hyphens in native HTML `pattern` validation. Valid values such as `12345` now pass a five-digit pattern, and classes such as `[a-b-c]` continue to reject values outside the class ([#4271](https://github.com/ngx-formly/ngx-formly/pull/4271)).
* **schematics:** Set an explicit TypeScript source root to keep the `ng-add` factories compiling when loaded individually with `ts-node` ([#4271](https://github.com/ngx-formly/ngx-formly/pull/4271)).

### Development tooling

* Add a reusable [ngx-formly coding skill](https://github.com/ngx-formly/ngx-formly/tree/v11.3.0/skills/ngx-formly) for setup, field configuration, validation, and custom types ([#4267](https://github.com/ngx-formly/ngx-formly/pull/4267)).
* Rename the documentation development command to `pnpm dev`. Tighten internal types and add a build check that public APIs still accept existing consumer event types and document mocks ([6810f84](https://github.com/ngx-formly/ngx-formly/commit/6810f8449a91a83c77191ab56615556bae04bfd6), [#4272](https://github.com/ngx-formly/ngx-formly/pull/4272)).

## [11.2.0](https://github.com/ngx-formly/ngx-formly/compare/v11.1.0...v11.2.0) (2026-11-10)

### Features

* **core:** Accept a signal or `computed` directly in `expressions` to update field properties when its value changes, even without a model change. Existing string, function, and Observable expressions remain supported. See the [signal expressions guide](https://github.com/ngx-formly/ngx-formly/blob/v11.2.0/docs/expression-properties.md#signals) and the new example ([#4251](https://github.com/ngx-formly/ngx-formly/pull/4251)).

### Development tooling

* **demo:** Add `pnpm dev:portless` to serve the demo at `https://ngx-formly.localhost` with separate subdomains for Git worktrees. Requires pnpm 11 or newer; dependency installation continues to use npm ([#4253](https://github.com/ngx-formly/ngx-formly/pull/4253)).

## [11.1.0](https://github.com/ngx-formly/ngx-formly/compare/v11.0.0...v11.1.0) (2026-11-04)

### Features

* **core:** Accept a `WritableSignal` as the form model. Bind it with `[model]="model"` to update the signal with a copy after form edits and rebuild when the application sets a new value. Add a signal model example with a computed value and live model preview ([#4240](https://github.com/ngx-formly/ngx-formly/pull/4240)).
* **core:** Add `extras.showValidation` and a per-form `options.showValidation` override to control when validation feedback appears. Custom types and wrappers can use `FieldType.showValidation` for pending and valid states. The default error display follows this setting; custom `showError` functions retain control. Validators and form validity are unchanged. See the [validation display guide](https://github.com/ngx-formly/ngx-formly/blob/v11.1.0/docs/validation.md#controlling-when-validation-is-displayed) and the new example ([#4246](https://github.com/ngx-formly/ngx-formly/pull/4246)).
* **demo:** Add a Tools section with a JSON validator for Formly field configurations. Report syntax errors, invalid property types, deprecated options, and likely misspellings at their editor locations ([#4245](https://github.com/ngx-formly/ngx-formly/pull/4245)).
* **demo:** Cycle between system, dark, and light themes directly from the theme button ([#4244](https://github.com/ngx-formly/ngx-formly/pull/4244)).

### Bug fixes

* **primeng:** Support PrimeNG 21.1.10 and remove the dependency on its v22-only `AppendTo` type. The website and exported examples use PrimeNG 21 with scoped Angular 22 npm overrides. Applications using this combination need the overrides in the [PrimeNG installation guide](https://github.com/ngx-formly/ngx-formly/blob/v11.1.0/src/ui/primeng/README.md#installation) ([#4236](https://github.com/ngx-formly/ngx-formly/pull/4236)).
* **demo:** Link directly to the introduction example and restore the GitHub link's bottom placement and centered artwork ([#4242](https://github.com/ngx-formly/ngx-formly/pull/4242), [b20e2d1](https://github.com/ngx-formly/ngx-formly/commit/b20e2d1adff276516c06becd816626136f1551f6)).

### Documentation

* **guides:** Add an external libraries guide listing the community form builder and instructions for submitting other projects ([#4234](https://github.com/ngx-formly/ngx-formly/pull/4234)).

### Release tooling

* Publish prereleases, including release candidates, with the `next` npm dist-tag. Stable releases use `latest`.
* Publish GitHub release notes from the matching changelog entry in a separate, retryable job after npm publication. Mark prereleases accordingly ([3eb83a3](https://github.com/ngx-formly/ngx-formly/commit/3eb83a3dc180025e4e657250fada35cffdf0d607)).

## [11.1.0-rc.0](https://github.com/ngx-formly/ngx-formly/compare/v11.0.0...v11.1.0-rc.0) (2026-11-03)

### Features

* **core:** Accept a `WritableSignal` as the form model. Bind it with `[model]="model"` to update the signal with a copy after form edits and rebuild when the application sets a new value. Add a signal model example with a computed value and live model preview ([#4240](https://github.com/ngx-formly/ngx-formly/pull/4240)).

### Bug fixes

* **primeng:** Support PrimeNG 21.1.10 and remove the dependency on its v22-only `AppendTo` type. The website and exported examples use PrimeNG 21 with scoped Angular 22 npm overrides. Applications using this combination need the overrides in the [PrimeNG installation guide](https://github.com/ngx-formly/ngx-formly/blob/v11.1.0-rc.0/src/ui/primeng/README.md#installation) ([#4236](https://github.com/ngx-formly/ngx-formly/pull/4236)).
* **demo:** Link directly to the introduction example and restore the GitHub link's bottom placement and centered artwork ([#4242](https://github.com/ngx-formly/ngx-formly/pull/4242), [b20e2d1](https://github.com/ngx-formly/ngx-formly/commit/b20e2d1adff276516c06becd816626136f1551f6)).

### Documentation

* **guides:** Add an external libraries guide listing the community form builder and instructions for submitting other projects ([#4234](https://github.com/ngx-formly/ngx-formly/pull/4234)).

### Release tooling

* Publish prereleases, including release candidates, with the `next` npm dist-tag. Stable releases use `latest`.
* Publish GitHub release notes from the matching changelog entry in a separate, retryable job after npm publication. Mark prereleases accordingly ([3eb83a3](https://github.com/ngx-formly/ngx-formly/commit/3eb83a3dc180025e4e657250fada35cffdf0d607)).

## [11.0.0](https://github.com/ngx-formly/ngx-formly/compare/v10.0.1...v11.0.0) (2026-10-19)

### Breaking changes

* **core:** Require Angular 22 or newer. Upgrade Angular and its toolchain before updating all `@ngx-formly/*` packages together to v11. Applications on Angular 21 should remain on Formly v10.
* **material, primeng, ng-zorro-antd, nativescript:** Require version 22 or newer of the corresponding Angular UI library. Bootstrap examples using ng-bootstrap require v21.
* **kendo:** Require Kendo Angular label, dropdown, and input packages 25.3.0 or newer for zoneless support. Update related Kendo packages together and use the matching v14.6.1 theme.
* **ionic:** Require Ionic 9 and use its standalone components. Replace `IonicModule.forRoot()` with `provideIonicAngular()` in application providers and import individual Ionic components in custom templates ([#4222](https://github.com/ngx-formly/ngx-formly/pull/4222)).
* **primeng:** Use `p-radiobutton` in copied radio templates and selectors. Select and datepicker `props.appendTo` now accept PrimeNG's `AppendTo` type, including `'body'`, `'self'`, and element or template references.
* **ng-zorro-antd:** Datepicker examples require an explicit date adapter. Add `provideNzDateFnsAdapter()` to application providers to preserve the previous date-fns behavior.
* **core:** Explicit positive `props.step` values now validate numeric model values. Configure a `step` validation message, or use `step: 'any'` and `props.attributes.step` when the increment should only affect the UI ([#4223](https://github.com/ngx-formly/ngx-formly/pull/4223)).
* **core:** Hidden fields using `shareFormControl: false` no longer run parsers or write detached control values to the model, and hiding cancels pending debounced writes. Update inactive values through the model and set `resetOnHide: false` on every alternative to retain values when switching ([#4230](https://github.com/ngx-formly/ngx-formly/pull/4230)).
* **core:** Array row fields and control state now follow their model values on indexed insertion and removal. Set `props.trackByIndex: true` for custom arrays whose configuration depends on position. JSON Schema tuples enable this automatically ([#4197](https://github.com/ngx-formly/ngx-formly/pull/4197), [#4231](https://github.com/ngx-formly/ngx-formly/pull/4231)).

See the [v11 upgrade guide](https://github.com/ngx-formly/ngx-formly/blob/v11.0.0/UPGRADE-11.0.md) for dependency updates and zoneless migration steps.

### Features

* **core:** Add `props.allowHtml` to render labels and descriptions as sanitized HTML in web UI adapters. Plain text remains the default; NativeScript and custom templates do not automatically support this option ([#4225](https://github.com/ngx-formly/ngx-formly/pull/4225)).
* **core:** Support string validator expressions with access to `control`, `field`, `model`, and `formState` through the CSP-safe expression parser ([#4226](https://github.com/ngx-formly/ngx-formly/pull/4226)).
* **core:** Add `validation.showAllErrors` to display all configured field error messages, including asynchronous messages ([#4228](https://github.com/ngx-formly/ngx-formly/pull/4228)).
* **core:** Export `FormlyValidationMessagesPipe` and `FormlyValidationMessageEntry` for validation summaries. The `validationMessages` pipe collects messages from a built field or field tree, excludes hidden and disabled fields, and deduplicates shared-control errors ([#4224](https://github.com/ngx-formly/ngx-formly/pull/4224)).
* **core:** Expose `shareFormControl: false` for mutually exclusive editors at the same model path, with separate parsers, validators, and control state ([#4230](https://github.com/ngx-formly/ngx-formly/pull/4230)).
* **material:** Add `props.triggerLabel` to customize select trigger text using a selected-value property or formatter function ([#4227](https://github.com/ngx-formly/ngx-formly/pull/4227)).
* **demo:** Run the documentation app, exported StackBlitz examples, and SSR integration without Zone.js. Existing consumers can retain `provideZoneChangeDetection()` while migrating.
* **guides:** Add a generated API reference, shared guide and API navigation, search integration, and package-specific READMEs. Configure Netlify deployment and archive the previous major's documentation after stable major releases ([#4232](https://github.com/ngx-formly/ngx-formly/pull/4232)).
* **schematics:** Generate installations using Angular 22 and Formly v11.

### Bug fixes

* **core:** Preserve existing row controls, input instances, and touched/dirty state during indexed array insertion. Keep connected arrays and fixed-path editors bound correctly after insertion or removal, including hidden rows and their validation messages ([#4197](https://github.com/ngx-formly/ngx-formly/pull/4197), [#4231](https://github.com/ngx-formly/ngx-formly/pull/4231)).
* **json-schema:** Keep tuple validation at the correct position and resolve recursive `oneOf` branches using their current row keys after array changes ([#4231](https://github.com/ngx-formly/ngx-formly/pull/4231)).
* **demo:** Notify Angular when HTTP responses update the JSON Schema and JSON powered examples so their forms render in zoneless applications.

### Deprecations

* **core:** Deprecate `FormlyValidationMessage` and `LegacyFormlyValidationMessage` in favor of the `validationMessages` pipe. Existing components and their public members remain available ([#4224](https://github.com/ngx-formly/ngx-formly/pull/4224)).

Formly v11 continues to use Angular Reactive Forms. Signal Forms integration is planned for v12.

## [10.0.1](https://github.com/ngx-formly/ngx-formly/compare/v10.0.0...v10.0.1) (2026-10-13)

### Bug fixes

* **UI packages:** Fix TypeScript module-resolution errors caused by generated declarations importing private paths from `@ngx-formly/core`. All UI configuration functions now reference the public `ConfigOption` type ([#4219](https://github.com/ngx-formly/ngx-formly/pull/4219)).

## [10.0.0](https://github.com/ngx-formly/ngx-formly/compare/v9.0.0...v10.0.0) (2026-10-13)

### Breaking changes

* **core:** Angular 21 or newer is now required. Upgrade Angular before updating all `@ngx-formly/*` packages together to v10. Applications on Angular 20 should remain on Formly v9. Angular 21 uses zoneless change detection by default; applications relying on Zone.js must retain its polyfill and register `provideZoneChangeDetection()` ([#4205](https://github.com/ngx-formly/ngx-formly/pull/4205)).
* **material, primeng, ng-zorro-antd:** The integrations now require version 21 or newer of their respective UI libraries. PrimeNG styled mode requires `@primeuix/themes` 2.0.2 or newer; `showTransitionOptions` and `hideTransitionOptions` no longer control its animations ([#4205](https://github.com/ngx-formly/ngx-formly/pull/4205)).
* **kendo, nativescript:** Kendo label, dropdown, and input packages now require version 21.4.1 or newer. NativeScript requires `@nativescript/angular` 21 or newer ([#4205](https://github.com/ngx-formly/ngx-formly/pull/4205)).
* **ng-zorro-antd:** Numeric inputs now use `NzInputNumberModule` because NG-ZORRO 21 removed the legacy module. `FormlyFieldInput.nzFormatter` has been removed; custom templates must remove bindings to this helper ([#4205](https://github.com/ngx-formly/ngx-formly/pull/4205)).
* **core:** The CSP expression parser now rejects trailing tokens that it previously ignored. Correct malformed string expressions before upgrading, as parse errors can prevent form construction ([#4213](https://github.com/ngx-formly/ngx-formly/pull/4213)).
* **json-schema:** Cleared numeric fields whose schema allows `null` now preserve explicit `null` values. Update code that expected an absent value instead ([#4211](https://github.com/ngx-formly/ngx-formly/pull/4211)).
* **core:** Valid forms now emit an initial `form.statusChanges` notification. Review subscribers and tests that assumed no initial notification; unchanged rebuilds do not repeat it ([#4210](https://github.com/ngx-formly/ngx-formly/pull/4210)).

See the [v10 upgrade guide](https://github.com/ngx-formly/ngx-formly/blob/v10.0.0/UPGRADE-10.0.md) for migration steps, including UI library updates and `CommonEngine.allowedHosts` configuration for server rendering.

### Features

* **core:** Add the asynchronous `fieldChange` output to `formly-form` for accessing controls after the `fields` or `form` input changes, including initial binding. Export its `FormlyValueChangeEvent` type ([#4214](https://github.com/ngx-formly/ngx-formly/pull/4214)).
* **core:** Support optional property and index access in CSP expressions, such as `model.user?.name` and `model.items?.[0]` ([#4213](https://github.com/ngx-formly/ngx-formly/pull/4213)).
* **json-schema:** Add `ignoreImplicitStringDefaults` to leave required strings without a schema default undefined instead of assigning an empty string. Existing behavior remains the default ([#4209](https://github.com/ngx-formly/ngx-formly/pull/4209)).
* **demo:** Add documentation search, light and dark themes, and migration-guide navigation. Migrate the demo to Angular's application builder ([#4216](https://github.com/ngx-formly/ngx-formly/pull/4216), [#4215](https://github.com/ngx-formly/ngx-formly/pull/4215)).

### Bug fixes

* **core:** Preserve disabled nested groups and arrays when their parent is re-enabled, including fields with observable disabled expressions ([#4212](https://github.com/ngx-formly/ngx-formly/pull/4212)).
* **ionic:** Pass `props.interfaceOptions` to select fields so applications can configure the alert, action sheet, or popover ([#4206](https://github.com/ngx-formly/ngx-formly/pull/4206)).
* **testing:** Resolve Angular 21 package exports in the repository's TypeScript test configuration ([#4207](https://github.com/ngx-formly/ngx-formly/pull/4207)).

## [9.0.0](https://github.com/ngx-formly/ngx-formly/compare/v8.0.0...v9.0.0) (2026-10-07)

### Breaking changes

* **core:** Angular 20 or newer is now required. Upgrade Angular before updating all `@ngx-formly/*` packages together to v9. Applications on Angular 19 should remain on Formly v8.
* **material, primeng, ng-zorro-antd:** The integrations now require version 20 or newer of their respective UI libraries.
* **kendo, nativescript:** Kendo label, dropdown, and input packages now require version 19.1 or newer. NativeScript requires `@nativescript/angular` 20 or newer.
* **primeng:** Remove `monthNavigator`, `yearNavigator`, and `yearRange` from datepicker props. PrimeNG 20 removed these inputs.
* **primeng, kendo, ng-zorro-antd:** PrimeNG datepickers and selects, Kendo numeric inputs, and NG-ZORRO numeric inputs now assign the field ID to the focusable input and append `-container` to the outer component ID. Update custom selectors that target the outer component. PrimeNG text inputs, textareas, datepickers, and selects now fill their available width.

See the [v9 upgrade guide](https://github.com/ngx-formly/ngx-formly/blob/v9.0.0/UPGRADE-9.0.md) for migration steps, including PrimeNG theme imports and custom NG-ZORRO numeric inputs. These integration updates are included in [#4196](https://github.com/ngx-formly/ngx-formly/pull/4196).

### Features

* **primeng, kendo:** Support `props.multiple` on select fields, using an array model value, and honor disabled options ([#4196](https://github.com/ngx-formly/ngx-formly/pull/4196)).
* **demo:** Add shared autocomplete, datepicker, native-select, slider, and toggle examples across the UI integrations ([#4196](https://github.com/ngx-formly/ngx-formly/pull/4196)).

### Bug fixes

* **core:** bound chained hide expression checks ([f262a27](https://github.com/ngx-formly/ngx-formly/commit/f262a27768d69149f692da71631360284c89dfff))
* **core:** restore defaults safely on model rebuild ([#4203](https://github.com/ngx-formly/ngx-formly/issues/4203)) ([14f4bd1](https://github.com/ngx-formly/ngx-formly/commit/14f4bd1e69f9bc3b5dd6ee4f249d9e770df6426b))
* **ionic:** Preserve labels and required markers, and prevent opening a disabled datetime field ([#4196](https://github.com/ngx-formly/ngx-formly/pull/4196)).
* **primeng:** Render field descriptions and correct control widths and validation-message styling ([#4196](https://github.com/ngx-formly/ngx-formly/pull/4196)).

Hide-expression chains now settle within one check. Expressions that exceed the internal pass limit throw an error instead of continuing indefinitely; see [circular hide expressions](https://github.com/ngx-formly/ngx-formly/blob/v9.0.0/docs/expression-properties.md#circular-hide-expressions) for recovery guidance.

## [8.0.0](https://github.com/ngx-formly/ngx-formly/compare/v7.1.0...v8.0.0) (2026-09-08)

### ⚠ BREAKING CHANGES

* **core:** Angular 19 or newer is now required. Upgrade Angular before updating all `@ngx-formly/*` packages together to v8. Applications on Angular 18 should remain on Formly v7.
* **material, primeng, ng-zorro-antd:** The integrations now require version 19 or newer of their respective UI libraries.

### Features

* **core:** enable map function on transform option ([#3628](https://github.com/ngx-formly/ngx-formly/issues/3628)) ([050d0a9](https://github.com/ngx-formly/ngx-formly/commit/050d0a985a1f0aee9cc290034ceaffd81379f9d1))
* **core:** enhance pattern attribute handling in FormlyAttributes ([#4185](https://github.com/ngx-formly/ngx-formly/issues/4185)) ([655cb88](https://github.com/ngx-formly/ngx-formly/commit/655cb8812134ad99287ed4c60d8791e3fe8de09f)), closes [#4158](https://github.com/ngx-formly/ngx-formly/issues/4158)
* **core:** export FormlyAttributeEvent, ValidationMessageOption via public_api ([#4095](https://github.com/ngx-formly/ngx-formly/issues/4095)) ([#4182](https://github.com/ngx-formly/ngx-formly/issues/4182)) ([7319487](https://github.com/ngx-formly/ngx-formly/commit/7319487e394907e0c89e46cfcae43b60c147fba7))
* **material:** add panelWidth prop to select type ([#4186](https://github.com/ngx-formly/ngx-formly/issues/4186)) ([18a72a0](https://github.com/ngx-formly/ngx-formly/commit/18a72a0f35dfbbf7ca2a5b1c2438943830fa85df))
* support distinct formly configurations per injection scope ([#4177](https://github.com/ngx-formly/ngx-formly/issues/4177)) ([a849539](https://github.com/ngx-formly/ngx-formly/commit/a8495395f3083bb85ba4983726a607440cab0f8b))

### Bug Fixes

* **core:** detect select option observables with isObservable ([#4184](https://github.com/ngx-formly/ngx-formly/issues/4184)) ([1a71999](https://github.com/ngx-formly/ngx-formly/commit/1a71999e08ed10f7a098412f1ae75ba223f5176e))
* **core:** prevent valueChanges emission when form is disabled ([#4187](https://github.com/ngx-formly/ngx-formly/issues/4187)) ([7043d23](https://github.com/ngx-formly/ngx-formly/commit/7043d23822814463e10c9afcfcbb2550fc754603))
* **core:** update model from inline template controls ([#4181](https://github.com/ngx-formly/ngx-formly/issues/4181)) ([ee44b7a](https://github.com/ngx-formly/ngx-formly/commit/ee44b7a2caa688590a22d687befb360ca5f55eee))
* **json-schema:** pass anyOf mode for root-level anyOf ([#4176](https://github.com/ngx-formly/ngx-formly/issues/4176)) ([#4183](https://github.com/ngx-formly/ngx-formly/issues/4183)) ([344bd3a](https://github.com/ngx-formly/ngx-formly/commit/344bd3a063b97b97ceb00dc60132534b9d8b4da1))
* **json-schema:** support recursive multischema branches ([#4179](https://github.com/ngx-formly/ngx-formly/issues/4179)) ([042304f](https://github.com/ngx-formly/ngx-formly/commit/042304fce1f5ea8a22a6ce0eada6f5995ff3423b)), closes [ngx-formly/ngx-formly#3989](https://github.com/ngx-formly/ngx-formly/issues/3989)
* **material:** add aria-label for mat-radio-group ([#4162](https://github.com/ngx-formly/ngx-formly/issues/4162)) ([09f891c](https://github.com/ngx-formly/ngx-formly/commit/09f891c9b7473cea365b7bcf2d1cad2de1a1846a))
* **primeng:** use pTextarea instead of deprecated pInputTextarea ([#4175](https://github.com/ngx-formly/ngx-formly/issues/4175)) ([3be5630](https://github.com/ngx-formly/ngx-formly/commit/3be5630a9408cdfbf41eafe07cdaddbe37256259))

## [7.1.0](https://github.com/ngx-formly/ngx-formly/compare/v7.0.1...v7.1.0) (2026-01-31)


### Features

* **core:** export FormlyFieldConfigPresetProvider via public_api ([#4161](https://github.com/ngx-formly/ngx-formly/issues/4161)) ([3976e09](https://github.com/ngx-formly/ngx-formly/commit/3976e0931d27f7267d92edecbed2292f93b9c4c8))
* **core:** extend formly json schema service to support if/then/else ([#4140](https://github.com/ngx-formly/ngx-formly/issues/4140)) ([f534999](https://github.com/ngx-formly/ngx-formly/commit/f534999bdceb0b56c155446ae00b24a61b4a98bb))
* **core:** support CSP-safe expression evaluation ([#4141](https://github.com/ngx-formly/ngx-formly/issues/4141)) ([ef839c1](https://github.com/ngx-formly/ngx-formly/commit/ef839c151a0d9672a200dc26547f9f128a693c92))


### Bug Fixes

* **core:** prevent cloning of Promise objects ([3238bfb](https://github.com/ngx-formly/ngx-formly/commit/3238bfb6d6252e2951acb46cfe791c52a9a2fcc7)), closes [#4159](https://github.com/ngx-formly/ngx-formly/issues/4159)

### [7.0.1](https://github.com/ngx-formly/ngx-formly/compare/v7.0.0...v7.0.1) (2025-11-16)


### Bug Fixes

* **core:** export FormlyTemplate for standalone use ([#4149](https://github.com/ngx-formly/ngx-formly/issues/4149)) ([6c34e32](https://github.com/ngx-formly/ngx-formly/commit/6c34e325c23d4f4d171337f5b2e10db1bf72898b)), closes [#4124](https://github.com/ngx-formly/ngx-formly/issues/4124)
* **core:** merge config when using provideFormlyConfig ([#4152](https://github.com/ngx-formly/ngx-formly/issues/4152)) ([13ab294](https://github.com/ngx-formly/ngx-formly/commit/13ab294452bba2cd9f2feb0d019ccf5f988bd03d)), closes [#4107](https://github.com/ngx-formly/ngx-formly/issues/4107) [#4111](https://github.com/ngx-formly/ngx-formly/issues/4111) [#4110](https://github.com/ngx-formly/ngx-formly/issues/4110)
* **material:** remove extra whitespace for hint text ([#4150](https://github.com/ngx-formly/ngx-formly/issues/4150)) ([4154dae](https://github.com/ngx-formly/ngx-formly/commit/4154dae982a58bec1ab7dbda9df62f5114ef062e)), closes [#4106](https://github.com/ngx-formly/ngx-formly/issues/4106)
* optional chain for validity.badInput ([#4134](https://github.com/ngx-formly/ngx-formly/issues/4134)) ([34e50a9](https://github.com/ngx-formly/ngx-formly/commit/34e50a9e13498d7446dadf2481d2e0c2fa50d682)), closes [#4131](https://github.com/ngx-formly/ngx-formly/issues/4131)
* **preset:** clear preset tag after merge ([#4151](https://github.com/ngx-formly/ngx-formly/issues/4151)) ([2d6f5cd](https://github.com/ngx-formly/ngx-formly/commit/2d6f5cdc4f887b4b1b46df6e9bedc7a4af560ae1)), closes [#4110](https://github.com/ngx-formly/ngx-formly/issues/4110)
* **primeng:** add config options to datepicker ([#4143](https://github.com/ngx-formly/ngx-formly/issues/4143)) ([#4144](https://github.com/ngx-formly/ngx-formly/issues/4144)) ([6cf8f15](https://github.com/ngx-formly/ngx-formly/commit/6cf8f158ab461111df7f792f14b5a862d6e87562))

## [7.0.0](https://github.com/ngx-formly/ngx-formly/compare/v7.0.0-next.0...v7.0.0) (2025-06-09)


### Features

* **ionic:** implement ionic labelPlacement prop ([#4090](https://github.com/ngx-formly/ngx-formly/issues/4090)) ([55cf088](https://github.com/ngx-formly/ngx-formly/commit/55cf0880222869a27c52a364b7123ef4e4dd04b6)), closes [#4089](https://github.com/ngx-formly/ngx-formly/issues/4089)

## [7.0.0-next.0](https://github.com/ngx-formly/ngx-formly/compare/v7.0.0-alpha.1...v7.0.0-next.0) (2025-05-04)


### ⚠ BREAKING CHANGES

* **core:** Deprecated `FormlyFormOptions` methods has been removed: `_markForCheck`, `_buildForm` and `_markForCheck`.

### Features

* **core:** remove deprecated options methods ([#4086](https://github.com/ngx-formly/ngx-formly/issues/4086)) ([1cbd47c](https://github.com/ngx-formly/ngx-formly/commit/1cbd47c1fe9bf91c3bfbff7add6a8215b2bc19c8))


### Bug Fixes

* **core:** clear component refs on FormlyForm destroy ([#4085](https://github.com/ngx-formly/ngx-formly/issues/4085)) ([06ac47e](https://github.com/ngx-formly/ngx-formly/commit/06ac47e651d76c72b469803f7887f054e0a9b61a)), closes [#4081](https://github.com/ngx-formly/ngx-formly/issues/4081)
* **core:** non-published preset provider ([#4064](https://github.com/ngx-formly/ngx-formly/issues/4064)) ([8302480](https://github.com/ngx-formly/ngx-formly/commit/830248065f739d8b0a0a2e8a008215d63e4f07aa))
* **core:** overwrite valueChanges without losing pipes when debounce ([2ad0ec0](https://github.com/ngx-formly/ngx-formly/commit/2ad0ec08bb06894b0f22c251ed9c257c75b3c0ac))
* **primeng:** resolved typo with label ([#4074](https://github.com/ngx-formly/ngx-formly/issues/4074)) ([9ceeb10](https://github.com/ngx-formly/ngx-formly/commit/9ceeb1041a9dcacf3f535b81bb381943f62e2232))

## [7.0.0-alpha.1](https://github.com/ngx-formly/ngx-formly/compare/v7.0.0-alpha.0...v7.0.0-alpha.1) (2025-02-23)


### Features

* **core:** update to angular 17 ([3c0c566](https://github.com/ngx-formly/ngx-formly/commit/3c0c566ea84a72a518b9dfe091a12b3d48a2ee82))
* **core:** update to angular 18 ([4d68441](https://github.com/ngx-formly/ngx-formly/commit/4d68441e7dd8ed34436d0d9b9c3e24a031fabe3e)), closes [#4041](https://github.com/ngx-formly/ngx-formly/issues/4041) [#4037](https://github.com/ngx-formly/ngx-formly/issues/4037) [#4024](https://github.com/ngx-formly/ngx-formly/issues/4024)

## [7.0.0-alpha.0](https://github.com/ngx-formly/ngx-formly/compare/v6.3.11...v7.0.0-alpha.0) (2024-11-24)


### ⚠ BREAKING CHANGES

* **bootstrap:** `formly-wrapper-form-field` selector has the following margin `margin-bottom: 1rem;`.
* **core:** The library now requires Angular 16

### Features

* **bootstrap:** remove usage of !important in wrapper styling ([77239cb](https://github.com/ngx-formly/ngx-formly/commit/77239cb3aedd454016d41ba8b72ff25a532850ae)), closes [#3658](https://github.com/ngx-formly/ngx-formly/issues/3658)
* **core:** support input wheel event ([#4017](https://github.com/ngx-formly/ngx-formly/issues/4017)) ([3047c69](https://github.com/ngx-formly/ngx-formly/commit/3047c69cededbac900c9b8ecc2204f1175154dbc))
* **core:** support standalone components ([e5ba94a](https://github.com/ngx-formly/ngx-formly/commit/e5ba94a16420728be70654ec5a7c62e30046799e))
* **core:** update to angular 16 ([9460610](https://github.com/ngx-formly/ngx-formly/commit/9460610ba69b19155cfbfda10fb727ec59adc5cb)), closes [#3811](https://github.com/ngx-formly/ngx-formly/issues/3811)

### [6.3.12](https://github.com/ngx-formly/ngx-formly/compare/v6.3.11...v6.3.12) (2024-12-08)


### Bug Fixes

* **core:** fix submit validation on Angular v19 ([1f2ac70](https://github.com/ngx-formly/ngx-formly/commit/1f2ac70cb576b27cb056c1d434094da2f3675176)), closes [#4027](https://github.com/ngx-formly/ngx-formly/issues/4027)
* **primeng:** restrict primeng peer dependencies ([f9fca14](https://github.com/ngx-formly/ngx-formly/commit/f9fca14f88e1cab0acb017486d64f5ea68e17e4f)), closes [#3724](https://github.com/ngx-formly/ngx-formly/issues/3724)

### [6.3.11](https://github.com/ngx-formly/ngx-formly/compare/v6.3.10...v6.3.11) (2024-11-23)


### Bug Fixes

* **core:** detect form state updates ([bd31f53](https://github.com/ngx-formly/ngx-formly/commit/bd31f533e3a35e61a8f95485a593d13dbf659c00)), closes [#4018](https://github.com/ngx-formly/ngx-formly/issues/4018) [#4012](https://github.com/ngx-formly/ngx-formly/issues/4012)
* **material:** detect signal usage in slider ([f81463b](https://github.com/ngx-formly/ngx-formly/commit/f81463b588381244c7af6699f56687aec609a16a)), closes [#4019](https://github.com/ngx-formly/ngx-formly/issues/4019)
* **schematics:** remove cdk dependency ([aeb87bd](https://github.com/ngx-formly/ngx-formly/commit/aeb87bdd3c2091d16f21be2981cada1da3b7a66b))

### [6.3.10](https://github.com/ngx-formly/ngx-formly/compare/v6.3.9...v6.3.10) (2024-10-20)


### Bug Fixes

* **core:** apply default value on add fieldArray with resetOnHide ([49aa764](https://github.com/ngx-formly/ngx-formly/commit/49aa764dd02e03fbe5f3e2545acdcf52c1a8c492)), closes [#4002](https://github.com/ngx-formly/ngx-formly/issues/4002)
* **core:** support clone object with no constructor ([fcfe2bd](https://github.com/ngx-formly/ngx-formly/commit/fcfe2bd7251fca6a1bfb757236a3f6cb95ff06a9)), closes [#4008](https://github.com/ngx-formly/ngx-formly/issues/4008)

### [6.3.9](https://github.com/ngx-formly/ngx-formly/compare/v6.3.8...v6.3.9) (2024-10-15)


### Bug Fixes

* **core:** use union for field expression declaration ([543d9e8](https://github.com/ngx-formly/ngx-formly/commit/543d9e88750b5004d142f2f235e35c171c9f4fb3)), closes [#4001](https://github.com/ngx-formly/ngx-formly/issues/4001)

### [6.3.8](https://github.com/ngx-formly/ngx-formly/compare/v6.3.7...v6.3.8) (2024-10-13)


### Bug Fixes

* **core:** add type checking for boolean expressions ([a86fad2](https://github.com/ngx-formly/ngx-formly/commit/a86fad220bd3e39e288c4087e9c90f0dd61e6602)), closes [#3962](https://github.com/ngx-formly/ngx-formly/issues/3962)
* **core:** mark formControl as dirty before value changes ([4fbc367](https://github.com/ngx-formly/ngx-formly/commit/4fbc36710910f03652aa5b141674aaf240dee2a6)), closes [#3996](https://github.com/ngx-formly/ngx-formly/issues/3996)
* **core:** performance decline issue ([#3994](https://github.com/ngx-formly/ngx-formly/issues/3994)) ([585357a](https://github.com/ngx-formly/ngx-formly/commit/585357ad3bd17d6cbdcf6c55a5aaffd256428a83))
* **json-schema:**  improve anyOf selection of primitive types ([74662f6](https://github.com/ngx-formly/ngx-formly/commit/74662f647ec9719dae7d3fe0c88490026b9a3c90)), closes [#3980](https://github.com/ngx-formly/ngx-formly/issues/3980)

### [6.3.7](https://github.com/ngx-formly/ngx-formly/compare/v6.3.5...v6.3.7) (2024-09-10)


### Bug Fixes

* **core:** detect form status changes in Angular v18.1 ([84e2150](https://github.com/ngx-formly/ngx-formly/commit/84e2150b3ce6acd59c81f5dfa1012cab829376bd)), closes [#3972](https://github.com/ngx-formly/ngx-formly/issues/3972)
* **json-schema:** ensure fieldGroup is defined for multischema ([bf41932](https://github.com/ngx-formly/ngx-formly/commit/bf419324fb60d05d318ed9e712017f9ceaee8b72)), closes [#3975](https://github.com/ngx-formly/ngx-formly/issues/3975)

### [6.3.6](https://github.com/ngx-formly/ngx-formly/compare/v6.3.5...v6.3.6) (2024-07-14)


### Bug Fixes

* **core:** set default value when insert at custom index for fieldArray ([3461ea5](https://github.com/ngx-formly/ngx-formly/commit/3461ea5724e184bd9d4b0ff80b79ca9f8be2f8b6)), closes [#3957](https://github.com/ngx-formly/ngx-formly/issues/3957)
* **json-schema:** rely on value from form control for validation ([ab5d29d](https://github.com/ngx-formly/ngx-formly/commit/ab5d29d1cce017fd0aea0c34d73eeed2c02494e5)), closes [#3958](https://github.com/ngx-formly/ngx-formly/issues/3958)

### [6.3.5](https://github.com/ngx-formly/ngx-formly/compare/v6.3.4...v6.3.5) (2024-06-23)


### Bug Fixes

* **core:** ensure validation is working in Angular v18.1 ([#3951](https://github.com/ngx-formly/ngx-formly/issues/3951)) ([bef67d3](https://github.com/ngx-formly/ngx-formly/commit/bef67d3ce2ee2bbe38339ecd4dfa63e63fda5025)), closes [#3948](https://github.com/ngx-formly/ngx-formly/issues/3948)
* **json-schema:** apply default value for array items ([#3950](https://github.com/ngx-formly/ngx-formly/issues/3950)) ([2ebec98](https://github.com/ngx-formly/ngx-formly/commit/2ebec986bde81b84d451e74199f5ff8ed61f7117)), closes [#3914](https://github.com/ngx-formly/ngx-formly/issues/3914)

### [6.3.4](https://github.com/ngx-formly/ngx-formly/compare/v6.3.3...v6.3.4) (2024-06-09)


### Bug Fixes

* **core:** ensure parser is called on each model update ([#3940](https://github.com/ngx-formly/ngx-formly/issues/3940)) ([3fcdb07](https://github.com/ngx-formly/ngx-formly/commit/3fcdb0706a9857a62561290b8d6a2650e607473d)), closes [#3901](https://github.com/ngx-formly/ngx-formly/issues/3901)
* **json-schema:** fix type number validation error ([#3938](https://github.com/ngx-formly/ngx-formly/issues/3938)) ([bdd1299](https://github.com/ngx-formly/ngx-formly/commit/bdd1299923a83dc138c62769799cde36e0942543)), closes [#3937](https://github.com/ngx-formly/ngx-formly/issues/3937)
* **json-schema:** unset required pros to array type ([#3939](https://github.com/ngx-formly/ngx-formly/issues/3939)) ([32d9fb3](https://github.com/ngx-formly/ngx-formly/commit/32d9fb3d4047fc5d5775f851bfefb0c054bf4960)), closes [#3914](https://github.com/ngx-formly/ngx-formly/issues/3914)

### [6.3.3](https://github.com/ngx-formly/ngx-formly/compare/v6.3.2...v6.3.3) (2024-06-02)


### Bug Fixes

* **core:** testing for NoopNgZone working in prod builds ([#3929](https://github.com/ngx-formly/ngx-formly/issues/3929)) ([b5f3bb0](https://github.com/ngx-formly/ngx-formly/commit/b5f3bb0913b5a3e25b2a96e03f653c00fb38f98a)), closes [#3928](https://github.com/ngx-formly/ngx-formly/issues/3928)
* **ionic:** add missing input label for type: 'number' ([#3932](https://github.com/ngx-formly/ngx-formly/issues/3932)) ([6f9528c](https://github.com/ngx-formly/ngx-formly/commit/6f9528c651bc519a602ef07db8623b72e7c40a91)), closes [#3859](https://github.com/ngx-formly/ngx-formly/issues/3859)
* **json-schema:** fix optional type number validation ([#3933](https://github.com/ngx-formly/ngx-formly/issues/3933)) ([41e20e0](https://github.com/ngx-formly/ngx-formly/commit/41e20e08f03de261d6aa26bfddf7885b77484591)), closes [#3813](https://github.com/ngx-formly/ngx-formly/issues/3813) [#3834](https://github.com/ngx-formly/ngx-formly/issues/3834)

### [6.3.2](https://github.com/ngx-formly/ngx-formly/compare/v6.3.1...v6.3.2) (2024-05-26)


### Bug Fixes

* **core:** detect model changes for zoneless change detection ([#3922](https://github.com/ngx-formly/ngx-formly/issues/3922)) ([7db5ae2](https://github.com/ngx-formly/ngx-formly/commit/7db5ae2c91fbef6af42227bdb195dcf5adc6f423)), closes [#3921](https://github.com/ngx-formly/ngx-formly/issues/3921)
* **core:** ensure defaultValues is set on new nested item added to array ([#3924](https://github.com/ngx-formly/ngx-formly/issues/3924)) ([41e95db](https://github.com/ngx-formly/ngx-formly/commit/41e95db783dd29a65e9a81b61bfc8ac6cf5dd068)), closes [#3891](https://github.com/ngx-formly/ngx-formly/issues/3891)
* **core:** override initial defaultValue on build ([#3923](https://github.com/ngx-formly/ngx-formly/issues/3923)) ([b5fb32c](https://github.com/ngx-formly/ngx-formly/commit/b5fb32cb0ce09513a4a0bf5d63b62e29ea4f7dd5)), closes [#3916](https://github.com/ngx-formly/ngx-formly/issues/3916)
* **primeng:** set default value for datepicker numberOfMonths ([#3925](https://github.com/ngx-formly/ngx-formly/issues/3925)) ([40dd9bb](https://github.com/ngx-formly/ngx-formly/commit/40dd9bb9092f71f5ba9e14e9abcff780a8c2da36)), closes [#3897](https://github.com/ngx-formly/ngx-formly/issues/3897)

### [6.3.1](https://github.com/ngx-formly/ngx-formly/compare/v6.3.0...v6.3.1) (2024-05-12)


### Bug Fixes

* **json-schema:** ignore resetOnHide for array typ on build ([fc8d6d1](https://github.com/ngx-formly/ngx-formly/commit/fc8d6d1627f611702dffa20322238eb915df3670)), closes [#3910](https://github.com/ngx-formly/ngx-formly/issues/3910)
* **primeng:** select filtering prop ([#3856](https://github.com/ngx-formly/ngx-formly/issues/3856)) ([67c6783](https://github.com/ngx-formly/ngx-formly/commit/67c6783214136236f772ad1a6da425797275bbba))

## [6.3.0](https://github.com/ngx-formly/ngx-formly/compare/v6.2.2...v6.3.0) (2024-01-28)


### Features

* **ionic:** add ionic 7 support ([#3845](https://github.com/ngx-formly/ngx-formly/issues/3845)) ([55512fb](https://github.com/ngx-formly/ngx-formly/commit/55512fbcc916888acbae1d9af8c0b7c8187805d8)), closes [#3643](https://github.com/ngx-formly/ngx-formly/issues/3643)


### Bug Fixes

* **core:** handle clone of Uint8Array instance ([0566430](https://github.com/ngx-formly/ngx-formly/commit/056643006075dc4c8b67e51e0e09b4333fecb180)), closes [#3850](https://github.com/ngx-formly/ngx-formly/issues/3850)
* **json-schema:** handled nested key for uniqueItems ([0f67d89](https://github.com/ngx-formly/ngx-formly/commit/0f67d899f894b82db340b0af3608aff9296eec38)), closes [#3842](https://github.com/ngx-formly/ngx-formly/issues/3842)
* **json-schema:** pass a valid model value for oneOf in array type ([d597c00](https://github.com/ngx-formly/ngx-formly/commit/d597c0051d4fe6fa6ba0f9685226ab4ba215891d)), closes [#3805](https://github.com/ngx-formly/ngx-formly/issues/3805)
* **material:** ensure textarea is working with Angular v17 hydration ([e61880e](https://github.com/ngx-formly/ngx-formly/commit/e61880e43f7307d22dd8814e84ed1bd93e6b0664)), closes [#3824](https://github.com/ngx-formly/ngx-formly/issues/3824)
* **primeng:** add missing appendTo property to select type ([c07e6d6](https://github.com/ngx-formly/ngx-formly/commit/c07e6d67389fc8cec8790b8f9e55f1c8e623e9ca)), closes [#3809](https://github.com/ngx-formly/ngx-formly/issues/3809)

### [6.2.2](https://github.com/ngx-formly/ngx-formly/compare/v6.2.1...v6.2.2) (2023-10-28)


### Bug Fixes

* **bootstrap:** update multicheckbox aria attr in input tag ([#3793](https://github.com/ngx-formly/ngx-formly/issues/3793)) ([c78462a](https://github.com/ngx-formly/ngx-formly/commit/c78462ac30cfc4c52b9f6d85bf732bbb76215205))
* **core:** fix array remove for array of oneOf ([88449e0](https://github.com/ngx-formly/ngx-formly/commit/88449e005f297ea914140c77cbea9f3e710eb15f)), closes [#3794](https://github.com/ngx-formly/ngx-formly/issues/3794)

### Performance Improvements

* **core:** optimize execution time of field expressions ([6acf797](https://github.com/ngx-formly/ngx-formly/commit/6acf797)), closes [#3799](https://github.com/ngx-formly/ngx-formly/issues/3799)

### [6.2.1](https://github.com/ngx-formly/ngx-formly/compare/v6.2.0...v6.2.1) (2023-10-08)


### Bug Fixes

* **core:** disable detect local fields inside wrappers ([22b21d8](https://github.com/ngx-formly/ngx-formly/commit/22b21d8ce8487f77b99f37837567eca8cfcae548)), closes [#3572](https://github.com/ngx-formly/ngx-formly/issues/3572)

### Performance Improvements

* **core:** disable update TreeValidity during the build step ([3f65fb4](https://github.com/ngx-formly/ngx-formly/commit/3f65fb482e0d9eb89d573e2d54cc650b1fd9eddf)), closes [#3791](https://github.com/ngx-formly/ngx-formly/issues/3791)
* **core:** remove detectChanges call in asyn validator ([b0b9a09](https://github.com/ngx-formly/ngx-formly/commit/b0b9a09d3554c554c2e8eb873abd109e04021190)), closes [#3791](https://github.com/ngx-formly/ngx-formly/issues/3791)
* **core:** set the asyncValidators when async validators are present ([#3792](https://github.com/ngx-formly/ngx-formly/issues/3792)) ([d825cff](https://github.com/ngx-formly/ngx-formly/commit/d825cff8f7b836591c267d1382284b9545e30194)), closes [#3791](https://github.com/ngx-formly/ngx-formly/issues/3791)

## [6.2.0](https://github.com/ngx-formly/ngx-formly/compare/v6.1.8...v6.2.0) (2023-09-28)


### Features

* **bootstrap:** added aria tags for input validation ([#3737](https://github.com/ngx-formly/ngx-formly/issues/3737)) ([#3740](https://github.com/ngx-formly/ngx-formly/issues/3740)) ([c4f7074](https://github.com/ngx-formly/ngx-formly/commit/c4f70748d59c2ccc62a3ae7cd1a78880e2f60a30))
* **json-schema:** add enum validator ([087f35c](https://github.com/ngx-formly/ngx-formly/commit/087f35c4307de19cfc750717e519ed3545d5adb7)), closes [#3723](https://github.com/ngx-formly/ngx-formly/issues/3723) [#3714](https://github.com/ngx-formly/ngx-formly/issues/3714)
* **kendo:** add primitive option in props ([#3620](https://github.com/ngx-formly/ngx-formly/issues/3620)) ([a0b4d7d](https://github.com/ngx-formly/ngx-formly/commit/a0b4d7de4a1367f790bd30d112c80e50d6b7bef9))
* **ng-zorro-antd:** description support for ng-zorro-antd ([#3782](https://github.com/ngx-formly/ngx-formly/issues/3782)) ([a4b2d45](https://github.com/ngx-formly/ngx-formly/commit/a4b2d45e30322cfb21dc97f9f162b58cb18d5a5e)), closes [#3639](https://github.com/ngx-formly/ngx-formly/issues/3639)


### Bug Fixes

* **core:** add warning when passing invalid type for required prop ([0bf7676](https://github.com/ngx-formly/ngx-formly/commit/0bf7676bed0844b7f5d505dff38540a03e3a25fe)), closes [#3756](https://github.com/ngx-formly/ngx-formly/issues/3756)
* **core:** update onInit hook type definition ([0b7c553](https://github.com/ngx-formly/ngx-formly/commit/0b7c5533b086aab65eb6992483b370321c2ffc61)), closes [#3722](https://github.com/ngx-formly/ngx-formly/issues/3722)
* **json-schema:** allow scientific notation in number type ([4d67c3e](https://github.com/ngx-formly/ngx-formly/commit/4d67c3e378d992770bebbac5cc0249ddf9b6f275)), closes [#3757](https://github.com/ngx-formly/ngx-formly/issues/3757)
* **json-schema:** fix uniqueItems validator for object ([c8b59b3](https://github.com/ngx-formly/ngx-formly/commit/c8b59b36bbcb8a1c9f367355f609d4f8a85026af)), closes [#3764](https://github.com/ngx-formly/ngx-formly/issues/3764)
* **json-schema:** support dependencies for oneOf with mixed type ([a9d8676](https://github.com/ngx-formly/ngx-formly/commit/a9d86760b5ba2e3dedf7d0a88f6587537a59b115)), closes [#3749](https://github.com/ngx-formly/ngx-formly/issues/3749)
* **json-schema:** support oneOf with array mixed type ([bcf930b](https://github.com/ngx-formly/ngx-formly/commit/bcf930b8f810b5dcff5607f5b58805186b0298e8)), closes [#3769](https://github.com/ngx-formly/ngx-formly/issues/3769) [#3785](https://github.com/ngx-formly/ngx-formly/issues/3785)
* **material:** use correct CSS class for form field required marker ([#3763](https://github.com/ngx-formly/ngx-formly/issues/3763)) ([8ac1683](https://github.com/ngx-formly/ngx-formly/commit/8ac1683909f43d56d398f7d4b23d79da7d15c0ce))

### [6.1.8](https://github.com/ngx-formly/ngx-formly/compare/v6.1.7...v6.1.8) (2023-06-12)


### Bug Fixes

* **core:** allow createComponent type in testing ([cf22bed](https://github.com/ngx-formly/ngx-formly/commit/cf22bed3b208c6b4ee53b8f291b2703b3334ba28)), closes [#3700](https://github.com/ngx-formly/ngx-formly/issues/3700)
* **core:** detect changes when field is focused ([9861d6f](https://github.com/ngx-formly/ngx-formly/commit/9861d6ff9863da28a74a4c777f6cbccea464cb0c))
* **core:** set a default value to FieldType::field property ([817431a](https://github.com/ngx-formly/ngx-formly/commit/817431a6aec311c690d77dc81a8df57095d4dbe8)), closes [#3700](https://github.com/ngx-formly/ngx-formly/issues/3700)

### [6.1.7](https://github.com/ngx-formly/ngx-formly/compare/v6.1.6...v6.1.7) (2023-05-20)


### Bug Fixes

* **core:** call register control on fieldArray update ([eff1e61](https://github.com/ngx-formly/ngx-formly/commit/eff1e6124f44b5626457a09c3169916195f261e1)), closes [#3693](https://github.com/ngx-formly/ngx-formly/issues/3693)
* **core:** detect valueChanges of local field controls ([7c90ae4](https://github.com/ngx-formly/ngx-formly/commit/7c90ae4141a91759dc2b1e664b8c7b0e0467a2b8)), closes [#3455](https://github.com/ngx-formly/ngx-formly/issues/3455) [#3527](https://github.com/ngx-formly/ngx-formly/issues/3527) [#3524](https://github.com/ngx-formly/ngx-formly/issues/3524) [#3549](https://github.com/ngx-formly/ngx-formly/issues/3549) [#1222](https://github.com/ngx-formly/ngx-formly/issues/1222)
* **material:** add missing name attribute ([7c6ece1](https://github.com/ngx-formly/ngx-formly/commit/7c6ece1ae6a47993edf2cebf0b3b2260fe61a41f)), closes [#3684](https://github.com/ngx-formly/ngx-formly/issues/3684)
* **material:** update focus state after interacting with checkboxes ([9c5d187](https://github.com/ngx-formly/ngx-formly/commit/9c5d187bee98ee85f5c7237db95fb24513e5b9bd)), closes [#3691](https://github.com/ngx-formly/ngx-formly/issues/3691)

### [6.1.6](https://github.com/ngx-formly/ngx-formly/compare/v6.1.5...v6.1.6) (2023-05-10)


### Bug Fixes

* **core:** ensure formState changes on all fields ([db584f8](https://github.com/ngx-formly/ngx-formly/commit/db584f841833d5737fba8f44c3e878835e6ae273)), closes [#3680](https://github.com/ngx-formly/ngx-formly/issues/3680)

### [6.1.5](https://github.com/ngx-formly/ngx-formly/compare/v6.1.4...v6.1.5) (2023-05-06)


### Bug Fixes

* **core:** delegate FormArray creation to FieldArrayType only ([7d02313](https://github.com/ngx-formly/ngx-formly/commit/7d023132012b3626a63e3a25b827097e75b9d22b)), closes [#3576](https://github.com/ngx-formly/ngx-formly/issues/3576)
* **core:** supports nested model assign in expressions ([74b3b69](https://github.com/ngx-formly/ngx-formly/commit/74b3b692b25de07bf453177e3aab8b2b39901fa3)), closes [#3667](https://github.com/ngx-formly/ngx-formly/issues/3667) [#3664](https://github.com/ngx-formly/ngx-formly/issues/3664)
* **schematics:** add module import to root module ([ea959be](https://github.com/ngx-formly/ngx-formly/commit/ea959be90f4c72cb200e020e0811af2ceff7ca23)), closes [#3638](https://github.com/ngx-formly/ngx-formly/issues/3638)

## [6.1.4](https://github.com/ngx-formly/ngx-formly/compare/v6.1.3...v6.1.4) (2023-05-01)


### Bug Fixes

* **core:** ensure disabled prop is working for field without key ([#3665](https://github.com/ngx-formly/ngx-formly/issues/3665)) ([1dd5c6e](https://github.com/ngx-formly/ngx-formly/commit/1dd5c6e52a32553d615427cf340084f60923eb12)), closes [#3657](https://github.com/ngx-formly/ngx-formly/issues/3657)
* **core:** ensure observe prop is defined before calling defineProperty ([#3666](https://github.com/ngx-formly/ngx-formly/issues/3666)) ([d8cafc8](https://github.com/ngx-formly/ngx-formly/commit/d8cafc853d540ac5600eac2ece20728df9a570ed)), closes [#3631](https://github.com/ngx-formly/ngx-formly/issues/3631)
* **core:** select options pipe has wrong return types ([0ff64bc](https://github.com/ngx-formly/ngx-formly/commit/0ff64bc6fb2e7548d8afc0829e3992308d0dc072))
* **material:** add panelClass to mat-select props ([#3634](https://github.com/ngx-formly/ngx-formly/issues/3634)) ([9b28fc0](https://github.com/ngx-formly/ngx-formly/commit/9b28fc0739a46a549513b3c5d828066ccbecc6d8))

### [6.1.3](https://github.com/ngx-formly/ngx-formly/compare/v6.1.2...v6.1.3) (2023-03-06)


### Bug Fixes

* **material:** add DisplayWith to Slider default value ([6ec558c](https://github.com/ngx-formly/ngx-formly/commit/6ec558cb7ae85908460f833a4d0b0957467dc4c1))

### [6.1.2](https://github.com/ngx-formly/ngx-formly/compare/v6.1.1...v6.1.2) (2023-03-06)


### Bug Fixes

* **core:** allow Observable in validator message ([2d6ddfa](https://github.com/ngx-formly/ngx-formly/commit/2d6ddfada830a300311c876e6ada272aec83180c)), closes [#3601](https://github.com/ngx-formly/ngx-formly/issues/3601)
* **core:** handle unchanged emitted model immutable mode ([601ddd3](https://github.com/ngx-formly/ngx-formly/commit/601ddd310535c3a808172461866c7db97db3d40a)), closes [#3584](https://github.com/ngx-formly/ngx-formly/issues/3584)
* **demo:** unsubscribe subscriptions to avoid memory leaks ([7876c1e](https://github.com/ngx-formly/ngx-formly/commit/7876c1eaef6735642bf075cd7ea0418bdbcce8ac))
* **kendo:** update peer dependencies ([501b3fe](https://github.com/ngx-formly/ngx-formly/commit/501b3fea1c07554e25abd3da6cfbbcf1e96cc2f7))
* **kendo:** update peer dependencies ([#3592](https://github.com/ngx-formly/ngx-formly/issues/3592)) ([ecbbe55](https://github.com/ngx-formly/ngx-formly/commit/ecbbe556dad20b87704f1c2758d9cb363060229f)), closes [#3571](https://github.com/ngx-formly/ngx-formly/issues/3571)
* **material:** fix typo "ng-containe" -> "ng-container" ([e262fbf](https://github.com/ngx-formly/ngx-formly/commit/e262fbfd85598410db1126b2003570f7c5127516))
* **material:** update assign DisplayWith in Slider type ([e76e243](https://github.com/ngx-formly/ngx-formly/commit/e76e243cdda4d38e97e577fbd98615a86e0eda65)), closes [#3574](https://github.com/ngx-formly/ngx-formly/issues/3574)
* **material:** use same reference for adding and removing event listener ([22c2ec1](https://github.com/ngx-formly/ngx-formly/commit/22c2ec1ad973be69ad83e716570cf753e72393d6))

### [6.1.1](https://github.com/ngx-formly/ngx-formly/compare/v6.1.0...v6.1.1) (2023-01-20)


### Bug Fixes

* **core:** ensure the model is a valid array for FieldArrayType ([f1add09](https://github.com/ngx-formly/ngx-formly/commit/f1add094250af2b0f179b7a13c0d10a16fd0928b)), closes [#3561](https://github.com/ngx-formly/ngx-formly/issues/3561)
* **material:** add subscriptSizing support for FormField ([8e6114a](https://github.com/ngx-formly/ngx-formly/commit/8e6114af040d58206d45c3de89ca76004f4d7c39)), closes [#3559](https://github.com/ngx-formly/ngx-formly/issues/3559)
* **material:** add support of text prefix / suffix ([2779cd2](https://github.com/ngx-formly/ngx-formly/commit/2779cd2adb6a70d487ff43d1b6772f4f8f04739b)), closes [#3556](https://github.com/ngx-formly/ngx-formly/issues/3556)
* **material:** fix select overlay position ([611a02f](https://github.com/ngx-formly/ngx-formly/commit/611a02fe61df9ed207284106ddfd0f9282440403)), closes [#3563](https://github.com/ngx-formly/ngx-formly/issues/3563)
* **material:** support thumb label in slider type ([8239de2](https://github.com/ngx-formly/ngx-formly/commit/8239de28f613fbe28464ad29131e805021f5677d)), closes [#3560](https://github.com/ngx-formly/ngx-formly/issues/3560)

## [6.1.0](https://github.com/ngx-formly/ngx-formly/compare/v6.0.4...v6.1.0) (2023-01-15)


### Features

* add Angular v15 support ([#3510](https://github.com/ngx-formly/ngx-formly/issues/3510)) ([6b131b1](https://github.com/ngx-formly/ngx-formly/commit/6b131b15cc243152634a5dc376eed6007004dc64))


### Bug Fixes

* **core:** hide empty formly-field element ([4713038](https://github.com/ngx-formly/ngx-formly/commit/471303890c9691eef61f5585d60da31f454349cc)), closes [#3516](https://github.com/ngx-formly/ngx-formly/issues/3516)
* **kendo:** take account of passing custom wrapper ([bcce565](https://github.com/ngx-formly/ngx-formly/commit/bcce565ba8fdbe6fd19e69a5e6cd19c5b233d56a)), closes [#3553](https://github.com/ngx-formly/ngx-formly/issues/3553)
* **material:** make slider compatible with v15 ([2466a5e](https://github.com/ngx-formly/ngx-formly/commit/2466a5e7b9ed6dd72849de1138bc3708c98fce59)), closes [#3503](https://github.com/ngx-formly/ngx-formly/issues/3503)
* **material:** set default color for mat-form-field ([78b9a90](https://github.com/ngx-formly/ngx-formly/commit/78b9a909227b9ab27d42ebca20de78aa28e6ba96)), closes [#3532](https://github.com/ngx-formly/ngx-formly/issues/3532)

### [6.0.4](https://github.com/ngx-formly/ngx-formly/compare/v6.0.3...v6.0.4) (2022-11-30)


### Bug Fixes

* **core:** handle component destroy error ([8e93d4c](https://github.com/ngx-formly/ngx-formly/commit/8e93d4cb8c152560e397caf0192595988dda2372))
* **core:** import error in rxjs v6 ([7f2cd96](https://github.com/ngx-formly/ngx-formly/commit/7f2cd96ad4b78ad5bb6099c6b21d287563a1e013)), closes [#3513](https://github.com/ngx-formly/ngx-formly/issues/3513)

### [6.0.3](https://github.com/ngx-formly/ngx-formly/compare/v6.0.2...v6.0.3) (2022-11-29)


### Bug Fixes

* **core:** detect changes of connected fields in array type ([#3507](https://github.com/ngx-formly/ngx-formly/issues/3507)) ([734b79d](https://github.com/ngx-formly/ngx-formly/commit/734b79de2cedeeb367f0de01f7ca64a9a4d612cc)), closes [#3409](https://github.com/ngx-formly/ngx-formly/issues/3409)
* **core:** detect changes of observable expressions ([#3508](https://github.com/ngx-formly/ngx-formly/issues/3508)) ([4246126](https://github.com/ngx-formly/ngx-formly/commit/4246126d1f172c88e989ea6ba18f3f77d89518f4)), closes [#3444](https://github.com/ngx-formly/ngx-formly/issues/3444)
* **core:** improve handling expression updates ([5418152](https://github.com/ngx-formly/ngx-formly/commit/5418152d3605876ffd7e96f6a6100895eecf31f9)), closes [#3505](https://github.com/ngx-formly/ngx-formly/issues/3505)
* **core:** support disabled radio option in Angular v15 ([#3509](https://github.com/ngx-formly/ngx-formly/issues/3509)) ([70099ca](https://github.com/ngx-formly/ngx-formly/commit/70099ca64bce6bc75433bdffb8ee2de40cc2476e)), closes [#3504](https://github.com/ngx-formly/ngx-formly/issues/3504)

### [6.0.2](https://github.com/ngx-formly/ngx-formly/compare/v6.0.1...v6.0.2) (2022-11-06)


### Bug Fixes

* **json-schema:** fix uniqueItems validator ([eb7c122](https://github.com/ngx-formly/ngx-formly/commit/eb7c1223107a7381a72821b03c4c0ebe941c08fa))
* **json-schema:** ignore optional array in minItems validator ([#3485](https://github.com/ngx-formly/ngx-formly/issues/3485)) ([71a921a](https://github.com/ngx-formly/ngx-formly/commit/71a921a9434974d12776ee0eae23abd6c209105f))
* **json-schema:** skip populate array default value for optional array ([#3486](https://github.com/ngx-formly/ngx-formly/issues/3486)) ([d63af4a](https://github.com/ngx-formly/ngx-formly/commit/d63af4a0c90f6ee5e54895554ae53280cc73a538))

### [6.0.1](https://github.com/ngx-formly/ngx-formly/compare/v6.0.0...v6.0.1) (2022-10-09)


### Bug Fixes

* **json-schema:** retrieve other field value from f.model ([#3441](https://github.com/ngx-formly/ngx-formly/issues/3441)) ([c282cde](https://github.com/ngx-formly/ngx-formly/commit/c282cde10f1e68667cf9b5af1ce37f07f44503de))
* **kendo:** remove duplicate formControl directive in input type ([276487f](https://github.com/ngx-formly/ngx-formly/commit/276487fc67b6d2ee5227fb22b074ea87117a6cf2)), closes [#3435](https://github.com/ngx-formly/ngx-formly/issues/3435)

## [6.0.0](https://github.com/ngx-formly/ngx-formly/compare/v6.0.0-rc.2...v6.0.0) (2022-08-28)

## [6.0.0-rc.2](https://github.com/ngx-formly/ngx-formly/compare/v6.0.0-rc.1...v6.0.0-rc.2) (2022-07-24)


### Bug Fixes

* **core:** detect changes of formState ([bd00fa1](https://github.com/ngx-formly/ngx-formly/commit/bd00fa13d92bd5a299cb17ef0f1487775055847e)), closes [#3388](https://github.com/ngx-formly/ngx-formly/issues/3388)
* **nativescript:** remove usage of deprecated module ([ae3f927](https://github.com/ngx-formly/ngx-formly/commit/ae3f927c3ebe45a1ccd880545b21030d8143807d)), closes [#3385](https://github.com/ngx-formly/ngx-formly/issues/3385)

## [6.0.0-rc.1](https://github.com/ngx-formly/ngx-formly/compare/v6.0.0-rc.0...v6.0.0-rc.1) (2022-07-14)


### Bug Fixes

* **core:** set field arg required in expressions ([#3382](https://github.com/ngx-formly/ngx-formly/issues/3382)) ([476a231](https://github.com/ngx-formly/ngx-formly/commit/476a2311a3ccd99610f33cc9a138609195c6c8f2)), closes [#3340](https://github.com/ngx-formly/ngx-formly/issues/3340)

## [6.0.0-rc.0](https://github.com/ngx-formly/ngx-formly/compare/v6.0.0-beta.3...v6.0.0-rc.0) (2022-07-11)


### Features

* **kendo:** update peerDependencies to Angular v13 ([735b8e5](https://github.com/ngx-formly/ngx-formly/commit/735b8e57829080501b24c22bee65ddf84f797f83))


### Bug Fixes

* **core:** add Angular 14 compatibility ([e1b9141](https://github.com/ngx-formly/ngx-formly/commit/e1b9141c28c54ec58b8e2337d54a9ee9dd4e1077)), closes [#3340](https://github.com/ngx-formly/ngx-formly/issues/3340)
* **core:** sync fieldGroup length on FieldArrayType remove ([8da376c](https://github.com/ngx-formly/ngx-formly/commit/8da376c8433b1542de9393c1f66cdfc9f2c2707a)), closes [#3353](https://github.com/ngx-formly/ngx-formly/issues/3353)
* **material:** remove usage of form-field deep import path ([#3359](https://github.com/ngx-formly/ngx-formly/issues/3359)) ([f0a7acf](https://github.com/ngx-formly/ngx-formly/commit/f0a7acfc48321404d909b0760029000c487d4b5d))

## [6.0.0-beta.3](https://github.com/ngx-formly/ngx-formly/compare/v6.0.0-beta.2...v6.0.0-beta.3) (2022-06-10)


### ⚠ BREAKING CHANGES

* **primeng:** `datepicker` type has been removed from `FormlyPrimeNGModule`, use `FormlyDatepickerModule` instead.

```ts
import { FormlyDatepickerModule } from '@ngx-formly/primeng/datepicker';

@NgModule({
  imports: [
      ...
      FormlyDatepickerModule,
  ],
})
export class AppModule {}
```

### Bug Fixes

* **core:** fixed FieldArrayTypeConfig props declaration ([#3342](https://github.com/ngx-formly/ngx-formly/issues/3342)) ([7f02170](https://github.com/ngx-formly/ngx-formly/commit/7f02170bb1bbb527f8fa386f5379404da6d0af60)), closes [#3341](https://github.com/ngx-formly/ngx-formly/issues/3341)
* **core:** handle passing undefined to select options pipe ([#3326](https://github.com/ngx-formly/ngx-formly/issues/3326)) ([2299818](https://github.com/ngx-formly/ngx-formly/commit/22998189e1416dbc30b2be7d03f8f208aa149f34))
* **primeng:** remove datepicker from main module ([fb623be](https://github.com/ngx-formly/ngx-formly/commit/fb623be83ae7032b769c93e3f3032eef11201041)), closes [#3339](https://github.com/ngx-formly/ngx-formly/issues/3339)

## [6.0.0-beta.2](https://github.com/ngx-formly/ngx-formly/compare/v6.0.0-beta.1...v6.0.0-beta.2) (2022-05-27)


### Bug Fixes

* **core:** use valid typescript syntax ([f7df8b3](https://github.com/ngx-formly/ngx-formly/commit/f7df8b39855eaa357b700a6672c77232f22ba4d8)), closes [#3314](https://github.com/ngx-formly/ngx-formly/issues/3314)

## [6.0.0-beta.1](https://github.com/ngx-formly/ngx-formly/compare/v6.0.0-beta.0...v6.0.0-beta.1) (2022-05-22)


### Bug Fixes

* **schematics:** use v6.0.0-beta ([47f08f5](https://github.com/ngx-formly/ngx-formly/commit/47f08f5e617091a8fd2689142350db86ba1a2944))

## [6.0.0-beta.0](https://github.com/ngx-formly/ngx-formly/compare/6.0.0-next.9...v6.0.0-beta.0) (2022-05-22)


### ⚠ BREAKING CHANGES

* **bootstrap:** To customize style of bootstrap types rely on `formly-wrapper-form-field` instead of the following selectors:
  - `formly-wrapper-addons`
  - `formly-field-checkbox`
  - `formly-field-input`
  - `formly-field-multicheckbox`
  - `formly-field-radio`
  - `formly-field-select`
  - `formly-field-textarea`

### Features

* add typings for Formly UI types ([#3303](https://github.com/ngx-formly/ngx-formly/issues/3303)) ([8f9d9aa](https://github.com/ngx-formly/ngx-formly/commit/8f9d9aacdf1bead2eba3d0ae6c998df6ff48c237)), closes [#3242](https://github.com/ngx-formly/ngx-formly/issues/3242)
* **bootstrap:** support floating labels ([7c4c64c](https://github.com/ngx-formly/ngx-formly/commit/7c4c64c6f86749957784c82d453fdf54a1997c86)), closes [#3265](https://github.com/ngx-formly/ngx-formly/issues/3265)
* **core:** add preset module to enable form config re-use ([#3256](https://github.com/ngx-formly/ngx-formly/issues/3256)) ([597f5fa](https://github.com/ngx-formly/ngx-formly/commit/597f5faf6c574eff4c8edd1371ae93ac317a6cc7)), closes [#3208](https://github.com/ngx-formly/ngx-formly/issues/3208)
* **core:** allow passing component to the field definition ([#3239](https://github.com/ngx-formly/ngx-formly/issues/3239)) ([d6bff72](https://github.com/ngx-formly/ngx-formly/commit/d6bff72edabdd2f21ab3521deb295c0d242a86f8)), closes [#2077](https://github.com/ngx-formly/ngx-formly/issues/2077)
* **core:** allow passing wrapper component to the field definition ([#3240](https://github.com/ngx-formly/ngx-formly/issues/3240)) ([b56e4be](https://github.com/ngx-formly/ngx-formly/commit/b56e4bed6da6ded556d89b7b05c23149bc3cc9af)), closes [#2077](https://github.com/ngx-formly/ngx-formly/issues/2077)
* **core:** deprecate `expressionProperties` in favor of `expressions` ([4df05ce](https://github.com/ngx-formly/ngx-formly/commit/4df05ce846d6c4159d298430bf61489f939e252e)), closes [#2853](https://github.com/ngx-formly/ngx-formly/issues/2853)
* **core:** deprecate `templateOptions` in favor of `props` ([6e9d949](https://github.com/ngx-formly/ngx-formly/commit/6e9d9498fbe9546e6945ba378cccd355091c3a0a)), closes [#2853](https://github.com/ngx-formly/ngx-formly/issues/2853)
* **json-schema:** rely on minItems to pre-populate array default value ([#3263](https://github.com/ngx-formly/ngx-formly/issues/3263)) ([4943c78](https://github.com/ngx-formly/ngx-formly/commit/4943c7825494fc6582a2e3532e7d44a462889294)), closes [#3246](https://github.com/ngx-formly/ngx-formly/issues/3246)


### Bug Fixes

* **core:** remove additionalProps from FormlyFieldProps interface ([#3295](https://github.com/ngx-formly/ngx-formly/issues/3295)) ([05891df](https://github.com/ngx-formly/ngx-formly/commit/05891dff4e4589d48c17d89dfc003241e77e4618)), closes [#3242](https://github.com/ngx-formly/ngx-formly/issues/3242)
* **material:** detect changes of datepicker opened property ([#3275](https://github.com/ngx-formly/ngx-formly/issues/3275)) ([30f45fd](https://github.com/ngx-formly/ngx-formly/commit/30f45fda734e28f7488e9f7a23bbf10a0cc319ad)), closes [#3257](https://github.com/ngx-formly/ngx-formly/issues/3257)

## [6.0.0-next.9](https://github.com/ngx-formly/ngx-formly/compare/v6.0.0-next.8...v6.0.0-next.9) (2022-03-13)


### ⚠ BREAKING CHANGES

* **core:** minimal required version of `@angular/forms` is `v13.2`.

### Features

* **core:** change Formly internal extensions priority to <=-1 ([#3226](https://github.com/ngx-formly/ngx-formly/issues/3226)) ([9885067](https://github.com/ngx-formly/ngx-formly/commit/98850679c61912d20f431101dd8686ae37779f70))
* **core:** enable initialValueIsDefault for all fields ([#3219](https://github.com/ngx-formly/ngx-formly/issues/3219)) ([3388a9a](https://github.com/ngx-formly/ngx-formly/commit/3388a9a88885a129df2298be88be9540520c5b92))
* **core:** introduce priority to sort extensions ([#3203](https://github.com/ngx-formly/ngx-formly/issues/3203)) ([6ecf382](https://github.com/ngx-formly/ngx-formly/commit/6ecf382e2e13577d5c62b9d82ee8fbf3f055b634))
* **core:** partial support strict mode ([#3217](https://github.com/ngx-formly/ngx-formly/issues/3217)) ([ecc3ee1](https://github.com/ngx-formly/ngx-formly/commit/ecc3ee1a19ba33d1edb7115687d53345d8202a02))
* **kendo:** use the new formfield layout ([#3220](https://github.com/ngx-formly/ngx-formly/issues/3220)) ([f49dd7e](https://github.com/ngx-formly/ngx-formly/commit/f49dd7eadeef56f0361d2187031429dc0fc3d0fc)), closes [#2511](https://github.com/ngx-formly/ngx-formly/issues/2511)


### Bug Fixes

* **core:** remove OnPush change detection in wrappers ([#3227](https://github.com/ngx-formly/ngx-formly/issues/3227)) ([b507a51](https://github.com/ngx-formly/ngx-formly/commit/b507a514ba4592019f3cc5c976bbf9ce9954b20f)), closes [#3207](https://github.com/ngx-formly/ngx-formly/issues/3207)
* **core:** removes usage of deprecated ComponentFactoryResolver ([#3225](https://github.com/ngx-formly/ngx-formly/issues/3225)) ([21905b1](https://github.com/ngx-formly/ngx-formly/commit/21905b1d0ed382693b29188a820c98967b0bf413))
* **core:** update validation messages signature ([#3206](https://github.com/ngx-formly/ngx-formly/issues/3206)) ([e6d309e](https://github.com/ngx-formly/ngx-formly/commit/e6d309e35ee196bad967aaa3004d46ae88e3bae9)), closes [#3201](https://github.com/ngx-formly/ngx-formly/issues/3201)

## [6.0.0-next.8](https://github.com/ngx-formly/ngx-formly/compare/v5.10.33...v6.0.0-next.8) (2022-02-22)


### ⚠ BREAKING CHANGES

* **ionic:** minimal required version of `@ionic/angular` is `v6`.

### Features

* **bootstrap:** remove usage of inline-styles in addons ([#3153](https://github.com/ngx-formly/ngx-formly/issues/3153)) ([3e80086](https://github.com/ngx-formly/ngx-formly/commit/3e800865130e9a7f0c3f1444482f07c1f5b46446)), closes [#2496](https://github.com/ngx-formly/ngx-formly/issues/2496)
* **core:** use minLength, maxLength for message validations ([#3164](https://github.com/ngx-formly/ngx-formly/issues/3164)) ([74e8dd5](https://github.com/ngx-formly/ngx-formly/commit/74e8dd54e077c9b5f8e87585b023741472ef9928)), closes [#1896](https://github.com/ngx-formly/ngx-formly/issues/1896)
* **ionic:** update peerDependencies to v6 ([3e66e69](https://github.com/ngx-formly/ngx-formly/commit/3e66e69b8c6ff861df03be608281e3caea037880))
* **ionic:** use modal for datetime type ([1c2e4a8](https://github.com/ngx-formly/ngx-formly/commit/1c2e4a8cccd320a5f82fa29fe04d0202a4de5f2a))
* **json-schema:** support oneOf for non-object type ([#3152](https://github.com/ngx-formly/ngx-formly/issues/3152)) ([17bdf07](https://github.com/ngx-formly/ngx-formly/commit/17bdf0705b5668d4b28890922f26642003ad0695)), closes [#2528](https://github.com/ngx-formly/ngx-formly/issues/2528)


### Bug Fixes

* **core:** detect changes when building a child field ([#3151](https://github.com/ngx-formly/ngx-formly/issues/3151)) ([7d17f20](https://github.com/ngx-formly/ngx-formly/commit/7d17f20adb5d7961aab78955bc2ff7f26bea468c))
* **core:** do not emit `modelChange` when a field without key changes ([#3154](https://github.com/ngx-formly/ngx-formly/issues/3154)) ([95f5cd2](https://github.com/ngx-formly/ngx-formly/commit/95f5cd2f64ba0be24117ce272174f1bd34e87d72))
* **core:** ignore passing empty string to field key ([#3193](https://github.com/ngx-formly/ngx-formly/issues/3193)) ([33e8a8a](https://github.com/ngx-formly/ngx-formly/commit/33e8a8a5cc1229ed1ba063f2664c48d87ecff383)), closes [#3175](https://github.com/ngx-formly/ngx-formly/issues/3175)
* **ng-zorro-antd:** add missing change event for select and radio type ([#3197](https://github.com/ngx-formly/ngx-formly/issues/3197)) ([eca28f7](https://github.com/ngx-formly/ngx-formly/commit/eca28f79113e73824f1ef24e36d43d492fb46476))
* **testing:** build field on createField::setInputs call ([#3150](https://github.com/ngx-formly/ngx-formly/issues/3150)) ([e0e0243](https://github.com/ngx-formly/ngx-formly/commit/e0e0243176198bf5a227e5bfad30caf9fbe58161))

## [6.0.0-next.7](https://github.com/ngx-formly/ngx-formly/compare/v5.10.30...v6.0.0-next.7) (2022-01-23)


### ⚠ BREAKING CHANGES

* **nativescript:** minimal required version of `@nativescript/angular` is `v13`.

### Features

* **core:** add support of strictTemplates in FieldType ([#3139](https://github.com/ngx-formly/ngx-formly/issues/3139)) ([86a3c37](https://github.com/ngx-formly/ngx-formly/commit/86a3c375afc8b38a0d89e195df279067df3528b0)), closes [#2842](https://github.com/ngx-formly/ngx-formly/issues/2842)
* **json-schema:** add schema type validation ([#3148](https://github.com/ngx-formly/ngx-formly/issues/3148)) ([8151910](https://github.com/ngx-formly/ngx-formly/commit/8151910e8f7554f68d0970af61af6eb285228505)), closes [#2360](https://github.com/ngx-formly/ngx-formly/issues/2360) [#2750](https://github.com/ngx-formly/ngx-formly/issues/2750)
* **nativescript:** update peerDependencies to v13 ([#3137](https://github.com/ngx-formly/ngx-formly/issues/3137)) ([0106cb8](https://github.com/ngx-formly/ngx-formly/commit/0106cb8fe8628facdca420f820cfe1decc21cbd1)), closes [#3007](https://github.com/ngx-formly/ngx-formly/issues/3007)


### Bug Fixes

* **core:** detect fields input changes after the first render ([#3146](https://github.com/ngx-formly/ngx-formly/issues/3146)) ([61b17f8](https://github.com/ngx-formly/ngx-formly/commit/61b17f83a43398ba4978f42d81a1fc11cc25551f))
* **core:** detect formControl status changes ([#3136](https://github.com/ngx-formly/ngx-formly/issues/3136)) ([da76615](https://github.com/ngx-formly/ngx-formly/commit/da766157b0d5ce1c8647cc483063f35c32b4d659)), closes [#3123](https://github.com/ngx-formly/ngx-formly/issues/3123)
* **core:** update field component instance used in onPopulate ([#3145](https://github.com/ngx-formly/ngx-formly/issues/3145)) ([179c2ec](https://github.com/ngx-formly/ngx-formly/commit/179c2ec8d09e3f2cd8f7e5af5b8f70b8455f3f2e)), closes [#2285](https://github.com/ngx-formly/ngx-formly/issues/2285)
* **upgrade:** update incorrect spread operator in upgrade docs ([#3102](https://github.com/ngx-formly/ngx-formly/issues/3102)) ([7e1ad6e](https://github.com/ngx-formly/ngx-formly/commit/7e1ad6ef9014639e058f0f3ba396177400ff9fa5))

## [6.0.0-next.6](https://github.com/ngx-formly/ngx-formly/compare/v5.10.26...v6.0.0-next.6) (2021-12-06)


### Bug Fixes

* **core:** emit valueChanges when FormControl value changes ([#3079](https://github.com/ngx-formly/ngx-formly/issues/3079)) ([4bd37b8](https://github.com/ngx-formly/ngx-formly/commit/4bd37b80a73035e63a687e11a42704b57b7f8d39)), closes [#3076](https://github.com/ngx-formly/ngx-formly/issues/3076)

## [6.0.0-next.5](https://github.com/ngx-formly/ngx-formly/compare/v6.0.0-next.4...v6.0.0-next.5) (2021-12-04)


### Bug Fixes

* **core:** clear cached value of observed object ([#3071](https://github.com/ngx-formly/ngx-formly/issues/3071)) ([c598ea0](https://github.com/ngx-formly/ngx-formly/commit/c598ea03f86689e8344ab0e7b74cc0c8a4465a82)), closes [#3068](https://github.com/ngx-formly/ngx-formly/issues/3068)
* **material:** assign prefix to templateOptions instead of field ([#3072](https://github.com/ngx-formly/ngx-formly/issues/3072)) ([110e24d](https://github.com/ngx-formly/ngx-formly/commit/110e24d1e3f7d09a385379fd50b997a5e0c58157)), closes [#3070](https://github.com/ngx-formly/ngx-formly/issues/3070)

## [6.0.0-next.4](https://github.com/ngx-formly/ngx-formly/compare/v6.0.0-next.1...v6.0.0-next.4) (2021-12-01)


### ⚠ BREAKING CHANGES

* Formly v6 now requires Angular Version >= 13
* **bootstrap:** The two first argument of `onClick` handler has been replaced by `field` instance

### Features

* **bootstrap:** change `add-on::onClick` callback signature ([f063d2b](https://github.com/ngx-formly/ngx-formly/commit/f063d2b7621b0ba2043b1063aeeb4eab3d65ca43)), closes [#2617](https://github.com/ngx-formly/ngx-formly/issues/2617)
* **bootstrap:** update bootstrap to v5 ([#2846](https://github.com/ngx-formly/ngx-formly/issues/2846)) ([6130804](https://github.com/ngx-formly/ngx-formly/commit/61308046c8b061f66ec7384dd7f34113261517fb))
* **core:**  add helper function to get the field by key ([#3040](https://github.com/ngx-formly/ngx-formly/issues/3040)) ([43cce72](https://github.com/ngx-formly/ngx-formly/commit/43cce72d1c12e57fbe9583536436ffb8bdaa6417)), closes [#2854](https://github.com/ngx-formly/ngx-formly/issues/2854)
* **core:** allow passing function to fieldArray ([#3014](https://github.com/ngx-formly/ngx-formly/issues/3014)) ([ed4ec31](https://github.com/ngx-formly/ngx-formly/commit/ed4ec311a19f153c26f5317c64dd17255b637de2)), closes [#2809](https://github.com/ngx-formly/ngx-formly/issues/2809) [#1882](https://github.com/ngx-formly/ngx-formly/issues/1882)
* **core:** Allow passing model to updateInitialValue ([#3022](https://github.com/ngx-formly/ngx-formly/issues/3022)) ([81e8f82](https://github.com/ngx-formly/ngx-formly/commit/81e8f82903ea0e0075b70fdfc6547acab7fbd0ad)), closes [#2943](https://github.com/ngx-formly/ngx-formly/issues/2943)
* **material:** add calendarHeaderComponent input for datepicker ([#2871](https://github.com/ngx-formly/ngx-formly/issues/2871)) ([bc172ad](https://github.com/ngx-formly/ngx-formly/commit/bc172adb0fc9fea48c71baa1a27f59e4fb09fbd4)), closes [#2814](https://github.com/ngx-formly/ngx-formly/issues/2814)
* **material:** add label position input to toggle type ([#3013](https://github.com/ngx-formly/ngx-formly/issues/3013)) ([30e83a2](https://github.com/ngx-formly/ngx-formly/commit/30e83a2e84f58574e0dced090a70f8bba9c75e41)), closes [#3006](https://github.com/ngx-formly/ngx-formly/issues/3006)
* **material:** add slider missing inputs ([#2873](https://github.com/ngx-formly/ngx-formly/issues/2873)) ([015c25f](https://github.com/ngx-formly/ngx-formly/commit/015c25f0c9fd09700773a7a00c61a227061b9b84)), closes [#2110](https://github.com/ngx-formly/ngx-formly/issues/2110)
* **material:** add typeaheadDebounceInterval input for select ([#2872](https://github.com/ngx-formly/ngx-formly/issues/2872)) ([f3b8137](https://github.com/ngx-formly/ngx-formly/commit/f3b81374de56bc4e5581ce395b47deb2d190a597)), closes [#2649](https://github.com/ngx-formly/ngx-formly/issues/2649)
* **material:** pass field to suffix/prefix material template ([#3023](https://github.com/ngx-formly/ngx-formly/issues/3023)) ([1fcbb03](https://github.com/ngx-formly/ngx-formly/commit/1fcbb036e917463c24a3aa40b079d8f2f033b47c)), closes [#2895](https://github.com/ngx-formly/ngx-formly/issues/2895)
* upgrade to angular v13 ([#3062](https://github.com/ngx-formly/ngx-formly/issues/3062)) ([7dbfdec](https://github.com/ngx-formly/ngx-formly/commit/7dbfdecb37c8c97de028c3946e8ddb9c8e0d64f8)), closes [#3053](https://github.com/ngx-formly/ngx-formly/issues/3053) [#3049](https://github.com/ngx-formly/ngx-formly/issues/3049) [#2701](https://github.com/ngx-formly/ngx-formly/issues/2701) [#2958](https://github.com/ngx-formly/ngx-formly/issues/2958)


### Bug Fixes

* **core:** improve detection changes of templateOptions props ([#2971](https://github.com/ngx-formly/ngx-formly/issues/2971)) ([5996c90](https://github.com/ngx-formly/ngx-formly/commit/5996c90bcc45f6d0732f1f598e52e79d6606f015)), closes [#2961](https://github.com/ngx-formly/ngx-formly/issues/2961)
* **schematics:** use angular v13 ([71aacb3](https://github.com/ngx-formly/ngx-formly/commit/71aacb3672ed3b1dd8d42b9e0658d29a62ad05f9))

## [6.0.0-next.1](https://github.com/ngx-formly/ngx-formly/compare/v5.10.24...v6.0.0-next.1) (2021-11-30)


### ⚠ BREAKING CHANGES

* **core:** The checkExpressionOn option is set to modelChange instead of changeDetectionCheck
* Formly v6 now requires Angular Version >= 11
* **core:** The `resetFieldOnHide` option is enabled by default
* **core:** The `lazyRender` option is enabled by default
* **core:** The initial value of the created FormControl has been changed from `null` to
`undefined` to match the field model value.
* **core:** The defaultValue for fieldGroup and fieldArray has been removed.

### Features

* **bootstrap:** move types into separate entry points ([f08d787](https://github.com/ngx-formly/ngx-formly/commit/f08d787ed80928dae44689d7153e777370dcd950))
* **core:** add `@ngx-formly/core/testing` package ([866cb26](https://github.com/ngx-formly/ngx-formly/commit/866cb26253d778cd0c7526f50723c1c091340e66))
* **core:** add support for inline type ([#2759](https://github.com/ngx-formly/ngx-formly/issues/2759)) ([9d8069e](https://github.com/ngx-formly/ngx-formly/commit/9d8069eae8428161aa7aee63d71ce43e0a706bcf)), closes [#2707](https://github.com/ngx-formly/ngx-formly/issues/2707) [#2086](https://github.com/ngx-formly/ngx-formly/issues/2086)
* **core:** add type of templateOptions accessor "to" ([#2745](https://github.com/ngx-formly/ngx-formly/issues/2745)) ([21775b9](https://github.com/ngx-formly/ngx-formly/commit/21775b94f0ac96ede27f76dca1abf0003315313d))
* **core:** add v6 migration guide ([#2716](https://github.com/ngx-formly/ngx-formly/issues/2716)) ([8c274d9](https://github.com/ngx-formly/ngx-formly/commit/8c274d960697e56fda71cc964d156ab1281bd780))
* **core:** allow control resetOnHide for a specific field ([#2721](https://github.com/ngx-formly/ngx-formly/issues/2721)) ([057dcce](https://github.com/ngx-formly/ngx-formly/commit/057dcce63657b3b6e435b47480fbd9c204bcd7e1))
* **core:** allow omit formly-field element ([#2761](https://github.com/ngx-formly/ngx-formly/issues/2761)) ([edb11d9](https://github.com/ngx-formly/ngx-formly/commit/edb11d94a997fe758229226fcdd369318557f549)), closes [#2710](https://github.com/ngx-formly/ngx-formly/issues/2710) [#2756](https://github.com/ngx-formly/ngx-formly/issues/2756)
* **core:** allow pass already grouped structure to select opti… ([#2091](https://github.com/ngx-formly/ngx-formly/issues/2091)) ([6b5fb3d](https://github.com/ngx-formly/ngx-formly/commit/6b5fb3dd91dab0b6ef1b0d12dd63a6b69ded189e)), closes [#1580](https://github.com/ngx-formly/ngx-formly/issues/1580)
* **core:** allow passing observable for expression asyncValidators ([#1849](https://github.com/ngx-formly/ngx-formly/issues/1849)) ([51c5f3d](https://github.com/ngx-formly/ngx-formly/commit/51c5f3dad6d0af8df8b7806d501996b320a6a4f3))
* **core:** avoid unnecessary model changes for group/array type ([#1901](https://github.com/ngx-formly/ngx-formly/issues/1901)) ([3d255c0](https://github.com/ngx-formly/ngx-formly/commit/3d255c0274512bda95d39680b398b7bb07a2f50c))
* **core:** check expression on change only ([#2743](https://github.com/ngx-formly/ngx-formly/issues/2743)) ([0fd6f01](https://github.com/ngx-formly/ngx-formly/commit/0fd6f01b3f98f80ab4cff096506ecab5cf9a2280))
* **core:** expose build, detectChanges and checkExpressions in options ([#2328](https://github.com/ngx-formly/ngx-formly/issues/2328)) ([fa91dfa](https://github.com/ngx-formly/ngx-formly/commit/fa91dfa35541a307a68fcbb3c9dea3bb52d7ed3a)), closes [#1773](https://github.com/ngx-formly/ngx-formly/issues/1773) [#1583](https://github.com/ngx-formly/ngx-formly/issues/1583)
* **core:** lazy render hidden fields by default ([#2720](https://github.com/ngx-formly/ngx-formly/issues/2720)) ([e0bcb7c](https://github.com/ngx-formly/ngx-formly/commit/e0bcb7c19988bb340f82aee70efe2a4001a5c8fd))
* **core:** remove deprecated hook methods ([#2347](https://github.com/ngx-formly/ngx-formly/issues/2347)) ([d45ca37](https://github.com/ngx-formly/ngx-formly/commit/d45ca37178d0c4897256855aff7307655e0327b2))
* **core:** remove deprecated methods and configs ([#1665](https://github.com/ngx-formly/ngx-formly/issues/1665)) ([b6eb1de](https://github.com/ngx-formly/ngx-formly/commit/b6eb1decde3dab5f21953449b62aa47d7306198e))
* **core:** remove deprecated template manipulators ([069fb3f](https://github.com/ngx-formly/ngx-formly/commit/069fb3f6bf8b4e48f6f08096424f39f6e0047a1a))
* **core:** remove v5.5 deprecations ([#1842](https://github.com/ngx-formly/ngx-formly/issues/1842)) ([1c7b5c6](https://github.com/ngx-formly/ngx-formly/commit/1c7b5c64edc0e4af5024e1f21817275a8a11644f))
* **core:** switch to OnPush change detection ([#2317](https://github.com/ngx-formly/ngx-formly/issues/2317)) ([5132292](https://github.com/ngx-formly/ngx-formly/commit/5132292871ebc77e2bd434e4b5e986f248810bf6))
* **core:** use undefined as defaultValue for control to match the model ([#1917](https://github.com/ngx-formly/ngx-formly/issues/1917)) ([52b294b](https://github.com/ngx-formly/ngx-formly/commit/52b294b0c8399ba5ebfd4848e1673745c6c868ec)), closes [#1861](https://github.com/ngx-formly/ngx-formly/issues/1861)
* **ionic:** move types into separate entry points ([#1570](https://github.com/ngx-formly/ngx-formly/issues/1570)) ([2c4ef82](https://github.com/ngx-formly/ngx-formly/commit/2c4ef8274e7ebd93979278bfa01481a0df529a96))
* **json-schema:** map 'boolean', 'string', 'number', 'integer', 'enum' types ([#2232](https://github.com/ngx-formly/ngx-formly/issues/2232)) ([64bd68c](https://github.com/ngx-formly/ngx-formly/commit/64bd68c257794db1c57172c686da525e912c3c00))
* **kendo:** move types into separate entry points ([#1569](https://github.com/ngx-formly/ngx-formly/issues/1569)) ([0e785b4](https://github.com/ngx-formly/ngx-formly/commit/0e785b44452e998678e435eaa04e4202ac1a5f45))
* **material:** mat-hint alignment support ([#2646](https://github.com/ngx-formly/ngx-formly/issues/2646)) ([1217745](https://github.com/ngx-formly/ngx-formly/commit/12177457d9506e4cae0a634fcf5c6ad09abc2844)), closes [#2494](https://github.com/ngx-formly/ngx-formly/issues/2494)
* **material:** simplify extending custom field type ([#2742](https://github.com/ngx-formly/ngx-formly/issues/2742)) ([7ec909d](https://github.com/ngx-formly/ngx-formly/commit/7ec909db45526e642292d2625052097efe962f27))
* **ng-zorro-antd:** add ui-ng-zorro-antd ([ee6c0fd](https://github.com/ngx-formly/ngx-formly/commit/ee6c0fd064c5f369b596a156ed61eeb1a17d1fd0))
* **ng-zorro-antd:** move types into separate entry points ([9ba6c63](https://github.com/ngx-formly/ngx-formly/commit/9ba6c630170d2186c073b8f53a0873c758ab940a))
* **primeng:** calendar support ([#2615](https://github.com/ngx-formly/ngx-formly/issues/2615)) ([7d29e4f](https://github.com/ngx-formly/ngx-formly/commit/7d29e4f22ec3c8248438cd84aa05161cf2d519bc))
* **primeng:** move types into separate entry points ([#1568](https://github.com/ngx-formly/ngx-formly/issues/1568)) ([6ec3c4f](https://github.com/ngx-formly/ngx-formly/commit/6ec3c4fc8e3ca9a0aa67164ba8a4728de1ed5060))
* upgrade to Angular 9 ([#2316](https://github.com/ngx-formly/ngx-formly/issues/2316)) ([d31b2a6](https://github.com/ngx-formly/ngx-formly/commit/d31b2a6cf09bc4c58bcbedd2a58a01630f047fd3))
* upgrade to angular v10 ([#2741](https://github.com/ngx-formly/ngx-formly/issues/2741)) ([b3cc18a](https://github.com/ngx-formly/ngx-formly/commit/b3cc18a2bdd870c605fb3ddc511665e203727e2f))


### Bug Fixes

* **core:** detect changes of formState and on rebuild ([#2335](https://github.com/ngx-formly/ngx-formly/issues/2335)) ([c75acc1](https://github.com/ngx-formly/ngx-formly/commit/c75acc1a6eb95644497f24dacd892838f6c491c5))
* **core:** skip emitting modelChange on inputs changes ([67a1919](https://github.com/ngx-formly/ngx-formly/commit/67a1919bf4129cf36a947b2e960612fd59c8ff05))
* **material:** removed double tag closing in datepicker type ([#2327](https://github.com/ngx-formly/ngx-formly/issues/2327)) ([7969ac9](https://github.com/ngx-formly/ngx-formly/commit/7969ac913420e4b7b829c230f33e9ac44a8f4236))
* sync v5 branch ([2acc4ea](https://github.com/ngx-formly/ngx-formly/commit/2acc4eaccb481df6f2931744a9a5cf00fbf2abd1))



<a name="5.12.7"></a>
## [5.12.7](https://github.com/ngx-formly/ngx-formly/compare/v5.12.6...v5.12.7) (2022-10-02)


### Bug Fixes

* **core:** detect change of expressionChanges in formlySelectOptions ([9f729d3](https://github.com/ngx-formly/ngx-formly/commit/9f729d3)), closes [#3420](https://github.com/ngx-formly/ngx-formly/issues/3420)



<a name="5.12.6"></a>
## [5.12.6](https://github.com/ngx-formly/ngx-formly/compare/v5.12.5...v5.12.6) (2022-07-14)


### Bug Fixes

* **core:** update form validity of nested key field ([#3383](https://github.com/ngx-formly/ngx-formly/issues/3383)) ([3c1e4da](https://github.com/ngx-formly/ngx-formly/commit/3c1e4da)), closes [#3380](https://github.com/ngx-formly/ngx-formly/issues/3380)



<a name="5.12.5"></a>
## [5.12.5](https://github.com/ngx-formly/ngx-formly/compare/v5.12.4...v5.12.5) (2022-06-10)


### Bug Fixes

* **core:** detect changes when focusing a repeatable field ([#3347](https://github.com/ngx-formly/ngx-formly/issues/3347)) ([5f600c2](https://github.com/ngx-formly/ngx-formly/commit/5f600c2)), closes [#3344](https://github.com/ngx-formly/ngx-formly/issues/3344)



<a name="5.12.4"></a>
## [5.12.4](https://github.com/ngx-formly/ngx-formly/compare/v5.12.3...v5.12.4) (2022-06-03)


### Bug Fixes

* **core:** detect validation message changes in expressionProperties ([#3330](https://github.com/ngx-formly/ngx-formly/issues/3330)) ([c7692d9](https://github.com/ngx-formly/ngx-formly/commit/c7692d9)), closes [#3317](https://github.com/ngx-formly/ngx-formly/issues/3317)
* **core:** trigger validation in ArrayType on field update ([#3328](https://github.com/ngx-formly/ngx-formly/issues/3328)) ([90ef367](https://github.com/ngx-formly/ngx-formly/commit/90ef367)), closes [#3327](https://github.com/ngx-formly/ngx-formly/issues/3327)


### Performance Improvements

* **core:** improve initial build time ([#3333](https://github.com/ngx-formly/ngx-formly/issues/3333)) ([8d8ac6c](https://github.com/ngx-formly/ngx-formly/commit/8d8ac6c))
* **json-schema:** improve oneOf initial build time ([#3334](https://github.com/ngx-formly/ngx-formly/issues/3334)) ([8a684b2](https://github.com/ngx-formly/ngx-formly/commit/8a684b2))



<a name="5.12.3"></a>
## [5.12.3](https://github.com/ngx-formly/ngx-formly/compare/v5.12.2...v5.12.3) (2022-05-27)


### Bug Fixes

* **bootstrap:** updates dirty state before modelChange in multicheckbox ([1ea4463](https://github.com/ngx-formly/ngx-formly/commit/1ea4463)), closes [#3302](https://github.com/ngx-formly/ngx-formly/issues/3302)
* **core:** keep display: none for hidden fields when lazyRender is true ([cc10cb9](https://github.com/ngx-formly/ngx-formly/commit/cc10cb9)), closes [#3313](https://github.com/ngx-formly/ngx-formly/issues/3313)
* **material:** add null check for datepicker errors property ([9fcabef](https://github.com/ngx-formly/ngx-formly/commit/9fcabef)), closes [#3315](https://github.com/ngx-formly/ngx-formly/issues/3315)



<a name="5.12.2"></a>
## [5.12.2](https://github.com/ngx-formly/ngx-formly/compare/v5.12.1...v5.12.2) (2022-05-19)


### Performance Improvements

* **core:** avoid rebuild all fields on FieldArray update ([#3301](https://github.com/ngx-formly/ngx-formly/issues/3301)) ([2f17e73](https://github.com/ngx-formly/ngx-formly/commit/2f17e73))



<a name="5.12.1"></a>
## [5.12.1](https://github.com/ngx-formly/ngx-formly/compare/v5.12.0...v5.12.1) (2022-04-22)


### Bug Fixes

* **core:** emit valueChanges when fieldArray length is decreasing ([#3279](https://github.com/ngx-formly/ngx-formly/issues/3279)) ([169bc62](https://github.com/ngx-formly/ngx-formly/commit/169bc62)), closes [#3250](https://github.com/ngx-formly/ngx-formly/issues/3250)
* **core:** improve eval array notation in expressions ([#3278](https://github.com/ngx-formly/ngx-formly/issues/3278)) ([17c0bd6](https://github.com/ngx-formly/ngx-formly/commit/17c0bd6)), closes [#3264](https://github.com/ngx-formly/ngx-formly/issues/3264)



<a name="5.12.0"></a>
# [5.12.0](https://github.com/ngx-formly/ngx-formly/compare/v5.11.2...v5.12.0) (2022-03-30)


### Bug Fixes

* **json-schema:** improve oneOf selection of mixed type ([#3248](https://github.com/ngx-formly/ngx-formly/issues/3248)) ([39d41a3](https://github.com/ngx-formly/ngx-formly/commit/39d41a3)), closes [#3245](https://github.com/ngx-formly/ngx-formly/issues/3245)


### Features

* **core:** export FormlySelectOptionsPipe ([#3249](https://github.com/ngx-formly/ngx-formly/issues/3249)) ([e93ccff](https://github.com/ngx-formly/ngx-formly/commit/e93ccff)), closes [#3236](https://github.com/ngx-formly/ngx-formly/issues/3236)
* **json-schema:** support oneOf for non-object type ([#3152](https://github.com/ngx-formly/ngx-formly/issues/3152)) ([f3a7e70](https://github.com/ngx-formly/ngx-formly/commit/f3a7e70)), closes [#2528](https://github.com/ngx-formly/ngx-formly/issues/2528)



<a name="5.11.2"></a>
## [5.11.2](https://github.com/ngx-formly/ngx-formly/compare/v5.11.1...v5.11.2) (2022-03-16)


### Bug Fixes

* **core:** allow override typing for field property in FieldArrayType ([#3230](https://github.com/ngx-formly/ngx-formly/issues/3230)) ([3aa5537](https://github.com/ngx-formly/ngx-formly/commit/3aa5537)), closes [#3218](https://github.com/ngx-formly/ngx-formly/issues/3218)



<a name="5.11.1"></a>
## [5.11.1](https://github.com/ngx-formly/ngx-formly/compare/v5.11.0...v5.11.1) (2022-03-13)


### Bug Fixes

* **core:** mark defaultOptions as optional ([c71d799](https://github.com/ngx-formly/ngx-formly/commit/c71d799))



<a name="5.11.0"></a>
# [5.11.0](https://github.com/ngx-formly/ngx-formly/compare/v5.10.33...v5.11.0) (2022-03-13)


### Features

* **core:** add support of strictTemplates in FieldType ([#3218](https://github.com/ngx-formly/ngx-formly/issues/3218)) ([99e7e2b](https://github.com/ngx-formly/ngx-formly/commit/99e7e2b))



<a name="5.10.33"></a>
## [5.10.33](https://github.com/ngx-formly/ngx-formly/compare/v5.10.32...v5.10.33) (2022-02-22)


### Bug Fixes

* **bootstrap:** support disable a specific multicheckbox option ([#3192](https://github.com/ngx-formly/ngx-formly/issues/3192)) ([bed082f](https://github.com/ngx-formly/ngx-formly/commit/bed082f)), closes [#3184](https://github.com/ngx-formly/ngx-formly/issues/3184)
* **core:** use host listener to catch custom change events ([#3196](https://github.com/ngx-formly/ngx-formly/issues/3196)) ([f7831c8](https://github.com/ngx-formly/ngx-formly/commit/f7831c8)), closes [#2353](https://github.com/ngx-formly/ngx-formly/issues/2353)
* **material:** prioritize matDatepickerParse error over required ([#3195](https://github.com/ngx-formly/ngx-formly/issues/3195)) ([8c9a397](https://github.com/ngx-formly/ngx-formly/commit/8c9a397)), closes [#3190](https://github.com/ngx-formly/ngx-formly/issues/3190)



<a name="5.10.32"></a>
## [5.10.32](https://github.com/ngx-formly/ngx-formly/compare/v5.10.31...v5.10.32) (2022-02-05)


### Bug Fixes

* **core:** keep disabled state of field group consistent ([#3163](https://github.com/ngx-formly/ngx-formly/issues/3163)) ([d4e4758](https://github.com/ngx-formly/ngx-formly/commit/d4e4758)), closes [#3160](https://github.com/ngx-formly/ngx-formly/issues/3160)
* **core:** take account passing a non-string value for field id ([962b190](https://github.com/ngx-formly/ngx-formly/commit/962b190))



<a name="5.10.31"></a>
## [5.10.31](https://github.com/ngx-formly/ngx-formly/compare/v5.10.30...v5.10.31) (2022-01-27)


### Bug Fixes

* **core:** call change callback after formControl update ([#3155](https://github.com/ngx-formly/ngx-formly/issues/3155)) ([f07e13b](https://github.com/ngx-formly/ngx-formly/commit/f07e13b))
* **core:** ignore handle attr by formlyAttributes if already set ([#3156](https://github.com/ngx-formly/ngx-formly/issues/3156)) ([3ee0164](https://github.com/ngx-formly/ngx-formly/commit/3ee0164)), closes [#2532](https://github.com/ngx-formly/ngx-formly/issues/2532)


### Performance Improvements

* **core:** remove unnecessary validation calls during the build step ([#3157](https://github.com/ngx-formly/ngx-formly/issues/3157)) ([3bf8760](https://github.com/ngx-formly/ngx-formly/commit/3bf8760))



<a name="5.10.30"></a>
## [5.10.30](https://github.com/ngx-formly/ngx-formly/compare/v5.10.29...v5.10.30) (2022-01-23)


### Bug Fixes

* **core:** optimize emitted valueChanges for fieldArray items ([#3143](https://github.com/ngx-formly/ngx-formly/issues/3143)) ([6b95b50](https://github.com/ngx-formly/ngx-formly/commit/6b95b50)), closes [#3130](https://github.com/ngx-formly/ngx-formly/issues/3130)
* **material:** fix invalid ARIA attributes in MultiCheckbox type ([#3144](https://github.com/ngx-formly/ngx-formly/issues/3144)) ([ca44093](https://github.com/ngx-formly/ngx-formly/commit/ca44093)), closes [#3004](https://github.com/ngx-formly/ngx-formly/issues/3004)



<a name="5.10.29"></a>
## [5.10.29](https://github.com/ngx-formly/ngx-formly/compare/v5.10.28...v5.10.29) (2022-01-13)


### Bug Fixes

* **core:** detect validation message changes in expressions ([84581bc](https://github.com/ngx-formly/ngx-formly/commit/84581bc)), closes [#3104](https://github.com/ngx-formly/ngx-formly/issues/3104)
* **json-schema:** improve detecting oneOf selected item for object & array ([b71dabe](https://github.com/ngx-formly/ngx-formly/commit/b71dabe))
* **json-schema:** improve handling oneOf array select change ([c11334a](https://github.com/ngx-formly/ngx-formly/commit/c11334a)), closes [#3124](https://github.com/ngx-formly/ngx-formly/issues/3124)



<a name="5.10.28"></a>
## [5.10.28](https://github.com/ngx-formly/ngx-formly/compare/v5.10.27...v5.10.28) (2022-01-08)


### Bug Fixes

* **material:** export datepicker and toggle types ([#3117](https://github.com/ngx-formly/ngx-formly/issues/3117)) ([cebf97d](https://github.com/ngx-formly/ngx-formly/commit/cebf97d)), closes [#3094](https://github.com/ngx-formly/ngx-formly/issues/3094) [#3116](https://github.com/ngx-formly/ngx-formly/issues/3116)



<a name="5.10.27"></a>
## [5.10.27](https://github.com/ngx-formly/ngx-formly/compare/v5.10.26...v5.10.27) (2021-12-11)


### Bug Fixes

* **core:** clear cache of registered fields on hide. ([#3089](https://github.com/ngx-formly/ngx-formly/issues/3089)) ([4d2367a](https://github.com/ngx-formly/ngx-formly/commit/4d2367a)), closes [#3083](https://github.com/ngx-formly/ngx-formly/issues/3083)
* **core:** update validation of root form on fields change ([#3099](https://github.com/ngx-formly/ngx-formly/issues/3099)) ([3fc0c66](https://github.com/ngx-formly/ngx-formly/commit/3fc0c66)), closes [#2965](https://github.com/ngx-formly/ngx-formly/issues/2965)
* **material:** export slider type ([#3098](https://github.com/ngx-formly/ngx-formly/issues/3098)) ([bd63ffe](https://github.com/ngx-formly/ngx-formly/commit/bd63ffe)), closes [#3094](https://github.com/ngx-formly/ngx-formly/issues/3094)
* **material:** remove mat-form-field static position ([#3090](https://github.com/ngx-formly/ngx-formly/issues/3090)) ([1d3d706](https://github.com/ngx-formly/ngx-formly/commit/1d3d706)), closes [#3082](https://github.com/ngx-formly/ngx-formly/issues/3082)



<a name="5.10.26"></a>
## [5.10.26](https://github.com/ngx-formly/ngx-formly/compare/v5.10.25...v5.10.26) (2021-12-06)


### Bug Fixes

* **core:** improve detecting changes when using Function in expression ([#3080](https://github.com/ngx-formly/ngx-formly/issues/3080)) ([73551ee](https://github.com/ngx-formly/ngx-formly/commit/73551ee)), closes [#2993](https://github.com/ngx-formly/ngx-formly/issues/2993)
* **json-schema:** take account of oneOf model change ([#3077](https://github.com/ngx-formly/ngx-formly/issues/3077)) ([1cbdc3e](https://github.com/ngx-formly/ngx-formly/commit/1cbdc3e)), closes [#3059](https://github.com/ngx-formly/ngx-formly/issues/3059)
* **json-schema:** take account of undefined value for integer type ([#3078](https://github.com/ngx-formly/ngx-formly/issues/3078)) ([7bdd137](https://github.com/ngx-formly/ngx-formly/commit/7bdd137)), closes [#3075](https://github.com/ngx-formly/ngx-formly/issues/3075)



<a name="5.10.25"></a>
## [5.10.25](https://github.com/ngx-formly/ngx-formly/compare/v5.10.24...v5.10.25) (2021-12-04)


### Bug Fixes

* **core:** handle TemplateRef clone ([#3067](https://github.com/ngx-formly/ngx-formly/issues/3067)) ([8e1ba9f](https://github.com/ngx-formly/ngx-formly/commit/8e1ba9f)), closes [#2574](https://github.com/ngx-formly/ngx-formly/issues/2574)
* **material:** assign prefix to templateOptions instead of field ([ecca5d3](https://github.com/ngx-formly/ngx-formly/commit/ecca5d3)), closes [#3074](https://github.com/ngx-formly/ngx-formly/issues/3074)



<a name="5.10.24"></a>
## [5.10.24](https://github.com/ngx-formly/ngx-formly/compare/v5.10.23...v5.10.24) (2021-11-30)


### Bug Fixes

* **core:** remove className when lazyRender is enable ([#3060](https://github.com/ngx-formly/ngx-formly/issues/3060)) ([b0d612a](https://github.com/ngx-formly/ngx-formly/commit/b0d612a)), closes [#3043](https://github.com/ngx-formly/ngx-formly/issues/3043) [#3024](https://github.com/ngx-formly/ngx-formly/issues/3024)



<a name="5.10.23"></a>
## [5.10.23](https://github.com/ngx-formly/ngx-formly/compare/v5.10.22...v5.10.23) (2021-09-22)


### Bug Fixes

* **core:** improve handling fields changes while building ([#2972](https://github.com/ngx-formly/ngx-formly/issues/2972)) ([a27e031](https://github.com/ngx-formly/ngx-formly/commit/a27e031)), closes [#2818](https://github.com/ngx-formly/ngx-formly/issues/2818)
* **core:** re-check expression when detecting new field changes ([#2973](https://github.com/ngx-formly/ngx-formly/issues/2973)) ([7209e0e](https://github.com/ngx-formly/ngx-formly/commit/7209e0e)), closes [#2167](https://github.com/ngx-formly/ngx-formly/issues/2167) [#2966](https://github.com/ngx-formly/ngx-formly/issues/2966)
* **json-schema:** add removable prop to array tuples ([#2976](https://github.com/ngx-formly/ngx-formly/issues/2976)) ([5b59bcb](https://github.com/ngx-formly/ngx-formly/commit/5b59bcb)), closes [#2862](https://github.com/ngx-formly/ngx-formly/issues/2862)
* **kendo:** support rows and cols in text-area ([#2974](https://github.com/ngx-formly/ngx-formly/issues/2974)) ([370993b](https://github.com/ngx-formly/ngx-formly/commit/370993b)), closes [#2963](https://github.com/ngx-formly/ngx-formly/issues/2963)



<a name="5.10.22"></a>
## [5.10.22](https://github.com/ngx-formly/ngx-formly/compare/v5.10.21...v5.10.22) (2021-07-10)


### Bug Fixes

* **core:** allow overriding the default build-in html attributes ([#2915](https://github.com/ngx-formly/ngx-formly/issues/2915)) ([a20df51](https://github.com/ngx-formly/ngx-formly/commit/a20df51)), closes [#2908](https://github.com/ngx-formly/ngx-formly/issues/2908)
* **core:** improve parse array notation in expression property ([#2924](https://github.com/ngx-formly/ngx-formly/issues/2924)) ([05d714f](https://github.com/ngx-formly/ngx-formly/commit/05d714f)), closes [#2916](https://github.com/ngx-formly/ngx-formly/issues/2916)
* **core:** improve stream source comparison of expressionProperties ([#2923](https://github.com/ngx-formly/ngx-formly/issues/2923)) ([ce1ca29](https://github.com/ngx-formly/ngx-formly/commit/ce1ca29)), closes [#2922](https://github.com/ngx-formly/ngx-formly/issues/2922)
* **core:** set aria-hidden to required marker ([#2913](https://github.com/ngx-formly/ngx-formly/issues/2913)) ([2d70d9f](https://github.com/ngx-formly/ngx-formly/commit/2d70d9f)), closes [#2887](https://github.com/ngx-formly/ngx-formly/issues/2887)
* **core:** take account of previously disabled control ([#2910](https://github.com/ngx-formly/ngx-formly/issues/2910)) ([65c8a95](https://github.com/ngx-formly/ngx-formly/commit/65c8a95)), closes [#2907](https://github.com/ngx-formly/ngx-formly/issues/2907)
* **json-schema:** handle array type without items keyword ([#2914](https://github.com/ngx-formly/ngx-formly/issues/2914)) ([6cb40ec](https://github.com/ngx-formly/ngx-formly/commit/6cb40ec)), closes [#2884](https://github.com/ngx-formly/ngx-formly/issues/2884)
* **json-schema:** take account of empty model in required expr ([#2904](https://github.com/ngx-formly/ngx-formly/issues/2904)) ([22451d9](https://github.com/ngx-formly/ngx-formly/commit/22451d9)), closes [#2898](https://github.com/ngx-formly/ngx-formly/issues/2898)
* **material:** support passing long error message ([#2912](https://github.com/ngx-formly/ngx-formly/issues/2912)) ([32fac5b](https://github.com/ngx-formly/ngx-formly/commit/32fac5b)), closes [#2892](https://github.com/ngx-formly/ngx-formly/issues/2892)



<a name="5.10.21"></a>
## [5.10.21](https://github.com/ngx-formly/ngx-formly/compare/v5.10.20...v5.10.21) (2021-06-01)


### Bug Fixes

* **json-schema:** improve validation of multipleOf with decimal numbers ([#2869](https://github.com/ngx-formly/ngx-formly/issues/2869)) ([faece37](https://github.com/ngx-formly/ngx-formly/commit/faece37)), closes [#2863](https://github.com/ngx-formly/ngx-formly/issues/2863)
* **json-schema:** support passing widget with $ref definition ([#2870](https://github.com/ngx-formly/ngx-formly/issues/2870)) ([fee312d](https://github.com/ngx-formly/ngx-formly/commit/fee312d)), closes [#2865](https://github.com/ngx-formly/ngx-formly/issues/2865)



<a name="5.10.20"></a>
## [5.10.20](https://github.com/ngx-formly/ngx-formly/compare/v5.10.19...v5.10.20) (2021-05-23)


### Bug Fixes

* **core:** detect form validation changes on build ([#2856](https://github.com/ngx-formly/ngx-formly/issues/2856)) ([c9c26f4](https://github.com/ngx-formly/ngx-formly/commit/c9c26f4)), closes [#2843](https://github.com/ngx-formly/ngx-formly/issues/2843)
* **core:** prevent unnecessary wrapper re-render ([#2855](https://github.com/ngx-formly/ngx-formly/issues/2855)) ([b26d64f](https://github.com/ngx-formly/ngx-formly/commit/b26d64f)), closes [#2847](https://github.com/ngx-formly/ngx-formly/issues/2847)
* **core:** support Set/Map in immutable mode ([#2852](https://github.com/ngx-formly/ngx-formly/issues/2852)) ([4d688fe](https://github.com/ngx-formly/ngx-formly/commit/4d688fe)), closes [#2848](https://github.com/ngx-formly/ngx-formly/issues/2848)
* **core:** take account of previously disabled control ([#2857](https://github.com/ngx-formly/ngx-formly/issues/2857)) ([84f47e5](https://github.com/ngx-formly/ngx-formly/commit/84f47e5)), closes [#2829](https://github.com/ngx-formly/ngx-formly/issues/2829)
* **json-schema:** detect change of multischema ([#2858](https://github.com/ngx-formly/ngx-formly/issues/2858)) ([2296330](https://github.com/ngx-formly/ngx-formly/commit/2296330)), closes [#2815](https://github.com/ngx-formly/ngx-formly/issues/2815)
* **json-schema:** do not replace expression properties if required fi… ([#2839](https://github.com/ngx-formly/ngx-formly/issues/2839)) ([56ee55c](https://github.com/ngx-formly/ngx-formly/commit/56ee55c))
* **json-schema:** take account of multischema required prop ([#2845](https://github.com/ngx-formly/ngx-formly/issues/2845)) ([b9bb77f](https://github.com/ngx-formly/ngx-formly/commit/b9bb77f)), closes [#2831](https://github.com/ngx-formly/ngx-formly/issues/2831)
* **material:** use ViewChild static query for checkbox ([#2844](https://github.com/ngx-formly/ngx-formly/issues/2844)) ([fd52a4c](https://github.com/ngx-formly/ngx-formly/commit/fd52a4c)), closes [#2838](https://github.com/ngx-formly/ngx-formly/issues/2838)



<a name="5.10.19"></a>
## [5.10.19](https://github.com/ngx-formly/ngx-formly/compare/v5.10.18...v5.10.19) (2021-05-05)


### Bug Fixes

* **core:** ensure validators key is defined on build ([#2820](https://github.com/ngx-formly/ngx-formly/issues/2820)) ([51300c8](https://github.com/ngx-formly/ngx-formly/commit/51300c8)), closes [#2818](https://github.com/ngx-formly/ngx-formly/issues/2818)
* **json-schema:** do not override widget.formlyConfig.key ([#2807](https://github.com/ngx-formly/ngx-formly/issues/2807)) ([69140f0](https://github.com/ngx-formly/ngx-formly/commit/69140f0))
* **json-schema:** resolve recursive schema when using widget ([#2827](https://github.com/ngx-formly/ngx-formly/issues/2827)) ([055c268](https://github.com/ngx-formly/ngx-formly/commit/055c268)), closes [#2823](https://github.com/ngx-formly/ngx-formly/issues/2823)
* **json-schema:** take account of optional object with required props ([#2817](https://github.com/ngx-formly/ngx-formly/issues/2817)) ([6a97932](https://github.com/ngx-formly/ngx-formly/commit/6a97932)), closes [#2752](https://github.com/ngx-formly/ngx-formly/issues/2752)
* **material:** allow passing aria-label to mat-select ([#2828](https://github.com/ngx-formly/ngx-formly/issues/2828)) ([f26d7e2](https://github.com/ngx-formly/ngx-formly/commit/f26d7e2)), closes [#2821](https://github.com/ngx-formly/ngx-formly/issues/2821)



<a name="5.10.18"></a>
## [5.10.18](https://github.com/ngx-formly/ngx-formly/compare/v5.10.17...v5.10.18) (2021-04-17)


### Bug Fixes

* **json-schema:** select all populated anyOf schemas ([#2804](https://github.com/ngx-formly/ngx-formly/issues/2804)) ([43aa184](https://github.com/ngx-formly/ngx-formly/commit/43aa184)), closes [#2802](https://github.com/ngx-formly/ngx-formly/issues/2802)
* **material:** mark as dirty on selectAll options ([#2805](https://github.com/ngx-formly/ngx-formly/issues/2805)) ([a9c5b0f](https://github.com/ngx-formly/ngx-formly/commit/a9c5b0f)), closes [#2800](https://github.com/ngx-formly/ngx-formly/issues/2800)



<a name="5.10.17"></a>
## [5.10.17](https://github.com/ngx-formly/ngx-formly/compare/v5.10.16...v5.10.17) (2021-04-09)


### Bug Fixes

* **schematics:** handle not found project ([af27dee](https://github.com/ngx-formly/ngx-formly/commit/af27dee))



<a name="5.10.16"></a>
## [5.10.16](https://github.com/ngx-formly/ngx-formly/compare/v5.10.15...v5.10.16) (2021-04-09)


### Bug Fixes

* **core:** preserve validation cache for detached fields ([#2794](https://github.com/ngx-formly/ngx-formly/issues/2794)) ([896c965](https://github.com/ngx-formly/ngx-formly/commit/896c965)), closes [#2786](https://github.com/ngx-formly/ngx-formly/issues/2786)
* **json-schema:** remove console ([d2d8734](https://github.com/ngx-formly/ngx-formly/commit/d2d8734)), closes [#2777](https://github.com/ngx-formly/ngx-formly/issues/2777)
* **material:** allow re-use internal prefix & suffix ([#2796](https://github.com/ngx-formly/ngx-formly/issues/2796)) ([bb9df21](https://github.com/ngx-formly/ngx-formly/commit/bb9df21)), closes [#2775](https://github.com/ngx-formly/ngx-formly/issues/2775)
* **schematics:** allow passing --project option to ng-add ([#2793](https://github.com/ngx-formly/ngx-formly/issues/2793)) ([5f11350](https://github.com/ngx-formly/ngx-formly/commit/5f11350)), closes [#2791](https://github.com/ngx-formly/ngx-formly/issues/2791)
* clean dist folder on build ([#2792](https://github.com/ngx-formly/ngx-formly/issues/2792)) ([99cd35c](https://github.com/ngx-formly/ngx-formly/commit/99cd35c))
* **schematics:** move to dev dependencies ([#2753](https://github.com/ngx-formly/ngx-formly/issues/2753)) ([9ef4f38](https://github.com/ngx-formly/ngx-formly/commit/9ef4f38))



<a name="5.10.15"></a>
## [5.10.15](https://github.com/ngx-formly/ngx-formly/compare/v5.10.14...v5.10.15) (2021-03-16)


### Bug Fixes

* **schematics:** restrict angular dependencies ([5b18126](https://github.com/ngx-formly/ngx-formly/commit/5b18126)), closes [#2701](https://github.com/ngx-formly/ngx-formly/issues/2701)



<a name="5.10.14"></a>
## [5.10.14](https://github.com/ngx-formly/ngx-formly/compare/v5.10.13...v5.10.14) (2021-02-13)


### Bug Fixes

* **core:** ignore whitespaces for content projection check ([#2703](https://github.com/ngx-formly/ngx-formly/issues/2703)) ([41922fb](https://github.com/ngx-formly/ngx-formly/commit/41922fb)), closes [#2692](https://github.com/ngx-formly/ngx-formly/issues/2692)
* **schematics:** add support for Angular 11.1 ([#2702](https://github.com/ngx-formly/ngx-formly/issues/2702)) ([517e176](https://github.com/ngx-formly/ngx-formly/commit/517e176)), closes [#2701](https://github.com/ngx-formly/ngx-formly/issues/2701)



<a name="5.10.13"></a>
## [5.10.13](https://github.com/ngx-formly/ngx-formly/compare/v5.10.12...v5.10.13) (2021-01-31)


### Bug Fixes

* **core:** detect mutable value changes ([#2686](https://github.com/ngx-formly/ngx-formly/issues/2686)) ([d51cf6c](https://github.com/ngx-formly/ngx-formly/commit/d51cf6c)), closes [#2684](https://github.com/ngx-formly/ngx-formly/issues/2684)
* **core:** emit statusChange on field hide ([#2687](https://github.com/ngx-formly/ngx-formly/issues/2687)) ([05278ff](https://github.com/ngx-formly/ngx-formly/commit/05278ff)), closes [#2658](https://github.com/ngx-formly/ngx-formly/issues/2658)
* **core:** make FieldArray compatible with Angular 11 ([#2685](https://github.com/ngx-formly/ngx-formly/issues/2685)) ([1c0f537](https://github.com/ngx-formly/ngx-formly/commit/1c0f537)), closes [#2674](https://github.com/ngx-formly/ngx-formly/issues/2674)



<a name="5.10.12"></a>
## [5.10.12](https://github.com/ngx-formly/ngx-formly/compare/v5.10.11...v5.10.12) (2021-01-23)


### Bug Fixes

* **core:** skip merge wrappers when explicitly set ([#2673](https://github.com/ngx-formly/ngx-formly/issues/2673)) ([13f7f72](https://github.com/ngx-formly/ngx-formly/commit/13f7f72)), closes [#2665](https://github.com/ngx-formly/ngx-formly/issues/2665)
* **ionic:** add alternative way to specify min/max date ([#2677](https://github.com/ngx-formly/ngx-formly/issues/2677)) ([de2f359](https://github.com/ngx-formly/ngx-formly/commit/de2f359)), closes [#2666](https://github.com/ngx-formly/ngx-formly/issues/2666)
* **json-schema:** avoid calling map twice ([#2675](https://github.com/ngx-formly/ngx-formly/issues/2675)) ([7f83787](https://github.com/ngx-formly/ngx-formly/commit/7f83787)), closes [#2667](https://github.com/ngx-formly/ngx-formly/issues/2667)
* **json-schema:** support readOnly for oneOf/AnyOf schema ([#2676](https://github.com/ngx-formly/ngx-formly/issues/2676)) ([17ccdf1](https://github.com/ngx-formly/ngx-formly/commit/17ccdf1)), closes [#2656](https://github.com/ngx-formly/ngx-formly/issues/2656)
* **json-schema:** use disabled for readOnly option ([#2660](https://github.com/ngx-formly/ngx-formly/issues/2660)) ([ce1be94](https://github.com/ngx-formly/ngx-formly/commit/ce1be94)), closes [#2652](https://github.com/ngx-formly/ngx-formly/issues/2652)



<a name="5.10.11"></a>
## [5.10.11](https://github.com/ngx-formly/ngx-formly/compare/v5.10.10...v5.10.11) (2021-01-02)


### Bug Fixes

* **core:** always run first core extensions ([#2647](https://github.com/ngx-formly/ngx-formly/issues/2647)) ([4975544](https://github.com/ngx-formly/ngx-formly/commit/4975544)), closes [#2637](https://github.com/ngx-formly/ngx-formly/issues/2637)
* **ionic:** apply full width for select floating position ([#2645](https://github.com/ngx-formly/ngx-formly/issues/2645)) ([9b58116](https://github.com/ngx-formly/ngx-formly/commit/9b58116)), closes [#2635](https://github.com/ngx-formly/ngx-formly/issues/2635)



<a name="5.10.10"></a>
## [5.10.10](https://github.com/ngx-formly/ngx-formly/compare/v5.10.9...v5.10.10) (2020-12-20)


### Bug Fixes

* **core:** take account of default value on resetModel ([#2632](https://github.com/ngx-formly/ngx-formly/issues/2632)) ([d1f8f43](https://github.com/ngx-formly/ngx-formly/commit/d1f8f43)), closes [#2621](https://github.com/ngx-formly/ngx-formly/issues/2621)



<a name="5.10.9"></a>
## [5.10.9](https://github.com/ngx-formly/ngx-formly/compare/v5.10.8...v5.10.9) (2020-12-14)


### Reverts

* **core:** take account of parent disable state on init ([0e0980a](https://github.com/ngx-formly/ngx-formly/commit/0e0980a)), closes [#2624](https://github.com/ngx-formly/ngx-formly/issues/2624)



<a name="5.10.8"></a>
## [5.10.8](https://github.com/ngx-formly/ngx-formly/compare/v5.10.7...v5.10.8) (2020-12-11)


### Bug Fixes

* **core:** allow control resetOnHide for a specific field ([#2619](https://github.com/ngx-formly/ngx-formly/issues/2619)) ([f51a9df](https://github.com/ngx-formly/ngx-formly/commit/f51a9df)), closes [#2570](https://github.com/ngx-formly/ngx-formly/issues/2570)
* **material:** handle checkbox destroy ([#2618](https://github.com/ngx-formly/ngx-formly/issues/2618)) ([ddb26a7](https://github.com/ngx-formly/ngx-formly/commit/ddb26a7)), closes [#2602](https://github.com/ngx-formly/ngx-formly/issues/2602)



<a name="5.10.7"></a>
## [5.10.7](https://github.com/ngx-formly/ngx-formly/compare/v5.10.6...v5.10.7) (2020-12-08)


### Bug Fixes

* **core:** detect disabled state for CD OnPush components ([#2612](https://github.com/ngx-formly/ngx-formly/issues/2612)) ([81038e2](https://github.com/ngx-formly/ngx-formly/commit/81038e2)), closes [#2588](https://github.com/ngx-formly/ngx-formly/issues/2588)
* **core:** take account of parent disable state on init ([#2610](https://github.com/ngx-formly/ngx-formly/issues/2610)) ([22ff9ca](https://github.com/ngx-formly/ngx-formly/commit/22ff9ca)), closes [#2598](https://github.com/ngx-formly/ngx-formly/issues/2598)
* **material:** assign disable state to datepicker-toggle ([#2613](https://github.com/ngx-formly/ngx-formly/issues/2613)) ([f0284f3](https://github.com/ngx-formly/ngx-formly/commit/f0284f3)), closes [#2221](https://github.com/ngx-formly/ngx-formly/issues/2221)
* **material:** trigger focus/blur event for mat-checkbox ([#2611](https://github.com/ngx-formly/ngx-formly/issues/2611)) ([81f523f](https://github.com/ngx-formly/ngx-formly/commit/81f523f)), closes [#2602](https://github.com/ngx-formly/ngx-formly/issues/2602)



<a name="5.10.6"></a>
## [5.10.6](https://github.com/ngx-formly/ngx-formly/compare/v5.10.5...v5.10.6) (2020-10-31)


### Bug Fixes

* **core:** apply default value on hide changes for nested object ([#2578](https://github.com/ngx-formly/ngx-formly/issues/2578)) ([b2d4951](https://github.com/ngx-formly/ngx-formly/commit/b2d4951)), closes [#2569](https://github.com/ngx-formly/ngx-formly/issues/2569)
* **ionic:** add v5 to peer dependencies ([#2576](https://github.com/ngx-formly/ngx-formly/issues/2576)) ([037f13d](https://github.com/ngx-formly/ngx-formly/commit/037f13d)), closes [#2575](https://github.com/ngx-formly/ngx-formly/issues/2575)
* **material:** ignore disabled option on selectAll ([#2577](https://github.com/ngx-formly/ngx-formly/issues/2577)) ([8744c11](https://github.com/ngx-formly/ngx-formly/commit/8744c11)), closes [#2568](https://github.com/ngx-formly/ngx-formly/issues/2568)



<a name="5.10.5"></a>
## [5.10.5](https://github.com/ngx-formly/ngx-formly/compare/v5.10.4...v5.10.5) (2020-10-25)


### Bug Fixes

* **core:** avoid creation a dummy field for nested key ([#2560](https://github.com/ngx-formly/ngx-formly/issues/2560)) ([0b9caa4](https://github.com/ngx-formly/ngx-formly/commit/0b9caa4)), closes [#2547](https://github.com/ngx-formly/ngx-formly/issues/2547)
* **core:** avoid overriding accessor by property ([#2559](https://github.com/ngx-formly/ngx-formly/issues/2559)) ([deefd4e](https://github.com/ngx-formly/ngx-formly/commit/deefd4e)), closes [#2552](https://github.com/ngx-formly/ngx-formly/issues/2552)
* **material:** prevent scroll on focus for radio and checkbox ([#2562](https://github.com/ngx-formly/ngx-formly/issues/2562)) ([fd0ccd2](https://github.com/ngx-formly/ngx-formly/commit/fd0ccd2))



<a name="5.10.4"></a>
## [5.10.4](https://github.com/ngx-formly/ngx-formly/compare/v5.10.3...v5.10.4) (2020-10-17)


### Bug Fixes

* **core:** assign validator for field with empty key ([#2544](https://github.com/ngx-formly/ngx-formly/issues/2544)) ([116e454](https://github.com/ngx-formly/ngx-formly/commit/116e454))
* support disable a specific select/radio option ([#2543](https://github.com/ngx-formly/ngx-formly/issues/2543)) ([6159cb0](https://github.com/ngx-formly/ngx-formly/commit/6159cb0)), closes [#2532](https://github.com/ngx-formly/ngx-formly/issues/2532)



<a name="5.10.3"></a>
## [5.10.3](https://github.com/ngx-formly/ngx-formly/compare/v5.10.2...v5.10.3) (2020-10-03)


### Bug Fixes

* **core:** clear validation cache on fields input change ([#2527](https://github.com/ngx-formly/ngx-formly/issues/2527)) ([5ef8c67](https://github.com/ngx-formly/ngx-formly/commit/5ef8c67)), closes [#2524](https://github.com/ngx-formly/ngx-formly/issues/2524)
* **core:** supports array notation in expression property ([#2526](https://github.com/ngx-formly/ngx-formly/issues/2526)) ([485bc32](https://github.com/ngx-formly/ngx-formly/commit/485bc32)), closes [#2525](https://github.com/ngx-formly/ngx-formly/issues/2525)



<a name="5.10.2"></a>
## [5.10.2](https://github.com/ngx-formly/ngx-formly/compare/v5.10.1...v5.10.2) (2020-09-26)


### Bug Fixes

* **core:** clear value on hide for array type ([#2522](https://github.com/ngx-formly/ngx-formly/issues/2522)) ([49b3775](https://github.com/ngx-formly/ngx-formly/commit/49b3775)), closes [#2480](https://github.com/ngx-formly/ngx-formly/issues/2480)
* **core:** improve expression error message ([#2521](https://github.com/ngx-formly/ngx-formly/issues/2521)) ([a8fe97d](https://github.com/ngx-formly/ngx-formly/commit/a8fe97d)), closes [#2492](https://github.com/ngx-formly/ngx-formly/issues/2492)
* **core:** move eval expression to post populate ([#2516](https://github.com/ngx-formly/ngx-formly/issues/2516)) ([e1e7598](https://github.com/ngx-formly/ngx-formly/commit/e1e7598)), closes [#2515](https://github.com/ngx-formly/ngx-formly/issues/2515)
* **core:** rely on internal model when model input is empty ([#2520](https://github.com/ngx-formly/ngx-formly/issues/2520)) ([efe68f9](https://github.com/ngx-formly/ngx-formly/commit/efe68f9)), closes [#2493](https://github.com/ngx-formly/ngx-formly/issues/2493)
* **core:** remove parent check on assign nullable value ([#2518](https://github.com/ngx-formly/ngx-formly/issues/2518)) ([ab26e3b](https://github.com/ngx-formly/ngx-formly/commit/ab26e3b)), closes [#2491](https://github.com/ngx-formly/ngx-formly/issues/2491)
* **material:** delay radio focus on status changes ([#2519](https://github.com/ngx-formly/ngx-formly/issues/2519)) ([a430b3b](https://github.com/ngx-formly/ngx-formly/commit/a430b3b)), closes [#2498](https://github.com/ngx-formly/ngx-formly/issues/2498)
* **material:** rely on tabIndex input instead of attr ([#2517](https://github.com/ngx-formly/ngx-formly/issues/2517)) ([110efee](https://github.com/ngx-formly/ngx-formly/commit/110efee)), closes [#2501](https://github.com/ngx-formly/ngx-formly/issues/2501)



<a name="5.10.1"></a>
## [5.10.1](https://github.com/ngx-formly/ngx-formly/compare/v5.10.0...v5.10.1) (2020-09-04)


### Bug Fixes

* **core:** apply defaultValue for array when resetFieldOnHide enabled ([#2488](https://github.com/ngx-formly/ngx-formly/issues/2488)) ([4049e00](https://github.com/ngx-formly/ngx-formly/commit/4049e00))



<a name="5.10.0"></a>
# [5.10.0](https://github.com/ngx-formly/ngx-formly/compare/v5.9.3...v5.10.0) (2020-08-30)


### Bug Fixes

* **core:** avoid memory leakes for internal componentRefs ([#2474](https://github.com/ngx-formly/ngx-formly/issues/2474)) ([e3d29e5](https://github.com/ngx-formly/ngx-formly/commit/e3d29e5))
* **core:** share formControl for array field when key is duplicated ([#2422](https://github.com/ngx-formly/ngx-formly/issues/2422)) ([8e461f4](https://github.com/ngx-formly/ngx-formly/commit/8e461f4)), closes [#2420](https://github.com/ngx-formly/ngx-formly/issues/2420)
* **json-schema:** avoid rely on default value for select oneOf item ([#2431](https://github.com/ngx-formly/ngx-formly/issues/2431)) ([1c182bf](https://github.com/ngx-formly/ngx-formly/commit/1c182bf)), closes [#2429](https://github.com/ngx-formly/ngx-formly/issues/2429)
* **json-schema:** avoid reset on hide during the build step ([#2426](https://github.com/ngx-formly/ngx-formly/issues/2426)) ([07fb1f6](https://github.com/ngx-formly/ngx-formly/commit/07fb1f6)), closes [#2420](https://github.com/ngx-formly/ngx-formly/issues/2420)
* **json-schema:** support nested oneOf ([#2428](https://github.com/ngx-formly/ngx-formly/issues/2428)) ([085f32c](https://github.com/ngx-formly/ngx-formly/commit/085f32c)), closes [#2403](https://github.com/ngx-formly/ngx-formly/issues/2403)
* **json-schema:** take account of passing float to multipleOf validation ([#2441](https://github.com/ngx-formly/ngx-formly/issues/2441)) ([f0ba4be](https://github.com/ngx-formly/ngx-formly/commit/f0ba4be)), closes [#2435](https://github.com/ngx-formly/ngx-formly/issues/2435)
* **material:** apply a11y for validation messages ([#2464](https://github.com/ngx-formly/ngx-formly/issues/2464)) ([c35a73b](https://github.com/ngx-formly/ngx-formly/commit/c35a73b))
* **material:** remove empty mat-prefix and mat-suffix ([#2444](https://github.com/ngx-formly/ngx-formly/issues/2444)) ([108fe95](https://github.com/ngx-formly/ngx-formly/commit/108fe95)), closes [#2443](https://github.com/ngx-formly/ngx-formly/issues/2443)
* **schematics:** update angular-devkit deps ([#2413](https://github.com/ngx-formly/ngx-formly/issues/2413)) ([6e232e1](https://github.com/ngx-formly/ngx-formly/commit/6e232e1))


### Features

* **core:** add option to resetFieldOnHide ([#2476](https://github.com/ngx-formly/ngx-formly/issues/2476)) ([fff80de](https://github.com/ngx-formly/ngx-formly/commit/fff80de)), closes [#1847](https://github.com/ngx-formly/ngx-formly/issues/1847) [#2381](https://github.com/ngx-formly/ngx-formly/issues/2381) [#2439](https://github.com/ngx-formly/ngx-formly/issues/2439)
* **core:** allow passing observable for expression asyncValidators ([#2440](https://github.com/ngx-formly/ngx-formly/issues/2440)) ([dbbca7f](https://github.com/ngx-formly/ngx-formly/commit/dbbca7f))
* **core:** lazily render component field type ([#2416](https://github.com/ngx-formly/ngx-formly/issues/2416)) ([429b3ec](https://github.com/ngx-formly/ngx-formly/commit/429b3ec)), closes [#1215](https://github.com/ngx-formly/ngx-formly/issues/1215)
* **core:** support form control for field with empty key ([#2404](https://github.com/ngx-formly/ngx-formly/issues/2404)) ([3b47e0e](https://github.com/ngx-formly/ngx-formly/commit/3b47e0e)), closes [#2403](https://github.com/ngx-formly/ngx-formly/issues/2403)
* **core:** support multiple errors from a single validator ([#2392](https://github.com/ngx-formly/ngx-formly/issues/2392)) ([d12be59](https://github.com/ngx-formly/ngx-formly/commit/d12be59)), closes [#2378](https://github.com/ngx-formly/ngx-formly/issues/2378)
* **json-schema:** allow passing mixed type in oneOf ([#2425](https://github.com/ngx-formly/ngx-formly/issues/2425)) ([ce47591](https://github.com/ngx-formly/ngx-formly/commit/ce47591)), closes [#2420](https://github.com/ngx-formly/ngx-formly/issues/2420)
* **material:** allow disable a single radio button ([391257c](https://github.com/ngx-formly/ngx-formly/commit/391257c))



<a name="5.9.3"></a>
## [5.9.3](https://github.com/ngx-formly/ngx-formly/compare/v5.9.2...v5.9.3) (2020-07-26)


### Bug Fixes

* **core:** revert change event to host ([#2397](https://github.com/ngx-formly/ngx-formly/issues/2397)) ([b4d50d9](https://github.com/ngx-formly/ngx-formly/commit/b4d50d9)), closes [#2390](https://github.com/ngx-formly/ngx-formly/issues/2390)
* **json-schema:** support oneOf with $ref definition ([#2396](https://github.com/ngx-formly/ngx-formly/issues/2396)) ([d027020](https://github.com/ngx-formly/ngx-formly/commit/d027020)), closes [#2394](https://github.com/ngx-formly/ngx-formly/issues/2394)



<a name="5.9.2"></a>
## [5.9.2](https://github.com/ngx-formly/ngx-formly/compare/v5.9.1...v5.9.2) (2020-07-24)


### Bug Fixes

* **core:** pass a valid event instance for change fn ([#2391](https://github.com/ngx-formly/ngx-formly/issues/2391)) ([49daa5a](https://github.com/ngx-formly/ngx-formly/commit/49daa5a)), closes [#2390](https://github.com/ngx-formly/ngx-formly/issues/2390)



<a name="5.9.1"></a>
## [5.9.1](https://github.com/ngx-formly/ngx-formly/compare/v5.9.0...v5.9.1) (2020-07-20)


### Bug Fixes

* **core:** avoid re-parse nested field key ([#2367](https://github.com/ngx-formly/ngx-formly/issues/2367)) ([7464955](https://github.com/ngx-formly/ngx-formly/commit/7464955)), closes [#2344](https://github.com/ngx-formly/ngx-formly/issues/2344)
* **core:** take account of async validators errorPath ([#2377](https://github.com/ngx-formly/ngx-formly/issues/2377)) ([62c731c](https://github.com/ngx-formly/ngx-formly/commit/62c731c)), closes [#2373](https://github.com/ngx-formly/ngx-formly/issues/2373)
* **json-schema:** manage oneOf of duplicated field property ([#2376](https://github.com/ngx-formly/ngx-formly/issues/2376)) ([66f62f8](https://github.com/ngx-formly/ngx-formly/commit/66f62f8)), closes [#2374](https://github.com/ngx-formly/ngx-formly/issues/2374)
* **material:** add change event for toggle and slider types ([#2366](https://github.com/ngx-formly/ngx-formly/issues/2366)) ([88c12e7](https://github.com/ngx-formly/ngx-formly/commit/88c12e7)), closes [#2353](https://github.com/ngx-formly/ngx-formly/issues/2353)



<a name="5.9.0"></a>
# [5.9.0](https://github.com/ngx-formly/ngx-formly/compare/v5.8.0...v5.9.0) (2020-07-14)


### Bug Fixes

* **core:** avoid unnecessary valueChanges on add/remove field array ([#2361](https://github.com/ngx-formly/ngx-formly/issues/2361)) ([26370ce](https://github.com/ngx-formly/ngx-formly/commit/26370ce)), closes [#2355](https://github.com/ngx-formly/ngx-formly/issues/2355)
* **material:** rely on checkbox change input instead of formly attr ([#2356](https://github.com/ngx-formly/ngx-formly/issues/2356)) ([eaa66ed](https://github.com/ngx-formly/ngx-formly/commit/eaa66ed)), closes [#2353](https://github.com/ngx-formly/ngx-formly/issues/2353)
* **material:** revert required behavior for checkbox ([#2358](https://github.com/ngx-formly/ngx-formly/issues/2358)) ([3c08c38](https://github.com/ngx-formly/ngx-formly/commit/3c08c38)), closes [#2349](https://github.com/ngx-formly/ngx-formly/issues/2349)
* **schematics:** include ng-zorro-antd in uiTheme schema.json ([ffad0db](https://github.com/ngx-formly/ngx-formly/commit/ffad0db)), closes [#2333](https://github.com/ngx-formly/ngx-formly/issues/2333)


### Features

* **core:** allow passing number or array to field key ([#2359](https://github.com/ngx-formly/ngx-formly/issues/2359)) ([edf7f27](https://github.com/ngx-formly/ngx-formly/commit/edf7f27)), closes [#2344](https://github.com/ngx-formly/ngx-formly/issues/2344)
* **core:** emit expressionChanges event through fieldChanges option ([#2357](https://github.com/ngx-formly/ngx-formly/issues/2357)) ([5d19b9f](https://github.com/ngx-formly/ngx-formly/commit/5d19b9f)), closes [#2350](https://github.com/ngx-formly/ngx-formly/issues/2350)



<a name="5.8.0"></a>
# [5.8.0](https://github.com/ngx-formly/ngx-formly/compare/v5.7.2...v5.8.0) (2020-06-29)


### Bug Fixes

* **core:** ensure change event is called after the formControl change ([#2336](https://github.com/ngx-formly/ngx-formly/issues/2336)) ([051480d](https://github.com/ngx-formly/ngx-formly/commit/051480d)), closes [#2324](https://github.com/ngx-formly/ngx-formly/issues/2324)
* **schematics:** add ng-zorro-antd to ui-theme option ([#2337](https://github.com/ngx-formly/ngx-formly/issues/2337)) ([e2274a7](https://github.com/ngx-formly/ngx-formly/commit/e2274a7)), closes [#2333](https://github.com/ngx-formly/ngx-formly/issues/2333)


### Features

* **bootstrap:** support checkbox without label ([#2339](https://github.com/ngx-formly/ngx-formly/issues/2339)) ([989dec0](https://github.com/ngx-formly/ngx-formly/commit/989dec0)), closes [#2313](https://github.com/ngx-formly/ngx-formly/issues/2313)
* **core:** support attach error to specific field from a validator ([#2342](https://github.com/ngx-formly/ngx-formly/issues/2342)) ([d8b612d](https://github.com/ngx-formly/ngx-formly/commit/d8b612d)), closes [#2332](https://github.com/ngx-formly/ngx-formly/issues/2332)
* **ionic:** add Names && ShortNames inputs for datetime picker ([#2338](https://github.com/ngx-formly/ngx-formly/issues/2338)) ([2e74cb3](https://github.com/ngx-formly/ngx-formly/commit/2e74cb3)), closes [#2331](https://github.com/ngx-formly/ngx-formly/issues/2331)
* **material:** add monthSelected && yearSelected outputs for datepicker ([#2340](https://github.com/ngx-formly/ngx-formly/issues/2340)) ([f1f0cc9](https://github.com/ngx-formly/ngx-formly/commit/f1f0cc9)), closes [#2308](https://github.com/ngx-formly/ngx-formly/issues/2308)



<a name="5.7.2"></a>
## [5.7.2](https://github.com/ngx-formly/ngx-formly/compare/v5.7.1...v5.7.2) (2020-06-20)


### Bug Fixes

* **core:** allow Observable for `validation.messages` property ([#2297](https://github.com/ngx-formly/ngx-formly/issues/2297)) ([af6ecf8](https://github.com/ngx-formly/ngx-formly/commit/af6ecf8))
* **core:** provide more details on missing type declaration ([#2320](https://github.com/ngx-formly/ngx-formly/issues/2320)) ([c98b242](https://github.com/ngx-formly/ngx-formly/commit/c98b242)), closes [#2305](https://github.com/ngx-formly/ngx-formly/issues/2305)
* **material:** use false for input static query ([#2319](https://github.com/ngx-formly/ngx-formly/issues/2319)) ([cd53629](https://github.com/ngx-formly/ngx-formly/commit/cd53629)), closes [#2314](https://github.com/ngx-formly/ngx-formly/issues/2314)



## [5.7.1](https://github.com/ngx-formly/ngx-formly/compare/v5.7.0...v5.7.1) (2020-06-03)


### Bug Fixes

* **core:** keep the model in-sync with the root field ([#2296](https://github.com/ngx-formly/ngx-formly/issues/2296)) ([b645a77](https://github.com/ngx-formly/ngx-formly/commit/b645a7731813af0a3c72d45c63829e68a4ead1fd)), closes [#2294](https://github.com/ngx-formly/ngx-formly/issues/2294)

<a name="5.7.0"></a>
# [5.7.0](https://github.com/ngx-formly/ngx-formly/compare/v5.6.2...v5.7.0) (2020-06-01)


### Bug Fixes

* **schematics:** rely sourceRoot to get the project path ([#2292](https://github.com/ngx-formly/ngx-formly/issues/2292)) ([46885e9](https://github.com/ngx-formly/ngx-formly/commit/46885e9)), closes [#2291](https://github.com/ngx-formly/ngx-formly/issues/2291)


### Features

* **bootstrap:** support switch style checkboxes ([#2263](https://github.com/ngx-formly/ngx-formly/issues/2263)) ([5b1a771](https://github.com/ngx-formly/ngx-formly/commit/5b1a771)), closes [#2257](https://github.com/ngx-formly/ngx-formly/issues/2257)
* **core:** add an alternative way for passing parameters to validation ([#2269](https://github.com/ngx-formly/ngx-formly/issues/2269)) ([0295bd9](https://github.com/ngx-formly/ngx-formly/commit/0295bd9)), closes [#1828](https://github.com/ngx-formly/ngx-formly/issues/1828)
* **core:** allow nullable value for group type ([#2267](https://github.com/ngx-formly/ngx-formly/issues/2267)) ([a34d384](https://github.com/ngx-formly/ngx-formly/commit/a34d384)), closes [#2265](https://github.com/ngx-formly/ngx-formly/issues/2265)
* **core:** allow onInit/afterView/afterContent to return observables ([#2242](https://github.com/ngx-formly/ngx-formly/issues/2242)) ([f91637e](https://github.com/ngx-formly/ngx-formly/commit/f91637e)), closes [#1986](https://github.com/ngx-formly/ngx-formly/issues/1986)
* **core:** deprecate doCheck, afterContent and afterView Checked hooks ([#2245](https://github.com/ngx-formly/ngx-formly/issues/2245)) ([aea28e1](https://github.com/ngx-formly/ngx-formly/commit/aea28e1))
* **core:** support passing observable for validation message ([#2241](https://github.com/ngx-formly/ngx-formly/issues/2241)) ([a53a737](https://github.com/ngx-formly/ngx-formly/commit/a53a737)), closes [#2214](https://github.com/ngx-formly/ngx-formly/issues/2214)
* **core:** support validations for fieldGroup with empty key ([#2271](https://github.com/ngx-formly/ngx-formly/issues/2271)) ([ffe7df0](https://github.com/ngx-formly/ngx-formly/commit/ffe7df0)), closes [#2059](https://github.com/ngx-formly/ngx-formly/issues/2059) [#2255](https://github.com/ngx-formly/ngx-formly/issues/2255)
* **ionic:** add compareWith input for select type ([#2277](https://github.com/ngx-formly/ngx-formly/issues/2277)) ([7ef2b8e](https://github.com/ngx-formly/ngx-formly/commit/7ef2b8e)), closes [#2275](https://github.com/ngx-formly/ngx-formly/issues/2275)
* **material:** add missing mat-datepicker inputs to datepickerOptions ([#2274](https://github.com/ngx-formly/ngx-formly/issues/2274)) ([4003729](https://github.com/ngx-formly/ngx-formly/commit/4003729)), closes [#2221](https://github.com/ngx-formly/ngx-formly/issues/2221)



<a name="5.6.2"></a>
## [5.6.2](https://github.com/ngx-formly/ngx-formly/compare/v5.6.1...v5.6.2) (2020-05-21)


### Bug Fixes

* **material:** take account of disabled state for multicheckbox type ([#2225](https://github.com/ngx-formly/ngx-formly/issues/2225)) ([741df7a](https://github.com/ngx-formly/ngx-formly/commit/741df7a)), closes [#2224](https://github.com/ngx-formly/ngx-formly/issues/2224)
* **material:** take account of radio button focus on page load ([#2249](https://github.com/ngx-formly/ngx-formly/issues/2249)) ([35602e5](https://github.com/ngx-formly/ngx-formly/commit/35602e5)), closes [#2248](https://github.com/ngx-formly/ngx-formly/issues/2248)



<a name="5.6.1"></a>
## [5.6.1](https://github.com/ngx-formly/ngx-formly/compare/v5.6.0...v5.6.1) (2020-04-30)


### Bug Fixes

* **core:** resubscribe to expr prop when re-rendering the field ([#2216](https://github.com/ngx-formly/ngx-formly/issues/2216)) ([1269f57](https://github.com/ngx-formly/ngx-formly/commit/1269f57)), closes [#2214](https://github.com/ngx-formly/ngx-formly/issues/2214)
* **ionic:** allow async options for ion-select ([#2202](https://github.com/ngx-formly/ngx-formly/issues/2202)) ([7a3247d](https://github.com/ngx-formly/ngx-formly/commit/7a3247d))
* **material:** make sure required attribute is present in mat types ([#2213](https://github.com/ngx-formly/ngx-formly/issues/2213)) ([89ea2ac](https://github.com/ngx-formly/ngx-formly/commit/89ea2ac)), closes [#2212](https://github.com/ngx-formly/ngx-formly/issues/2212)



<a name="5.6.0"></a>
# [5.6.0](https://github.com/ngx-formly/ngx-formly/compare/v5.5.15...v5.6.0) (2020-04-22)


### Bug Fixes

* **core:** ensure field is not empty when calling hooks ([#2198](https://github.com/ngx-formly/ngx-formly/issues/2198)) ([7019161](https://github.com/ngx-formly/ngx-formly/commit/7019161)), closes [#1864](https://github.com/ngx-formly/ngx-formly/issues/1864)
* **core:** fix OnPush FieldTypes not being change detected ([#2192](https://github.com/ngx-formly/ngx-formly/issues/2192)) ([3234118](https://github.com/ngx-formly/ngx-formly/commit/3234118))
* **core:** support Content-Security-Policy header script-src 's… ([#2199](https://github.com/ngx-formly/ngx-formly/issues/2199)) ([23edc3e](https://github.com/ngx-formly/ngx-formly/commit/23edc3e)), closes [#2157](https://github.com/ngx-formly/ngx-formly/issues/2157)
* **json-schema:** take acocunt of total matched oneOf props ([#2196](https://github.com/ngx-formly/ngx-formly/issues/2196)) ([9367216](https://github.com/ngx-formly/ngx-formly/commit/9367216)), closes [#2195](https://github.com/ngx-formly/ngx-formly/issues/2195)
* **schematics:** remove comments in collection.json ([#2178](https://github.com/ngx-formly/ngx-formly/issues/2178)) ([5514f59](https://github.com/ngx-formly/ngx-formly/commit/5514f59))


### Features

* **bootstrap:** support custom-inline for radio/checkbox ([#2133](https://github.com/ngx-formly/ngx-formly/issues/2133)) ([8b46f95](https://github.com/ngx-formly/ngx-formly/commit/8b46f95)), closes [#2103](https://github.com/ngx-formly/ngx-formly/issues/2103)
* **core:** add safeHtml opt to bypass sanitizing template HTML… ([#2090](https://github.com/ngx-formly/ngx-formly/issues/2090)) ([bbd7009](https://github.com/ngx-formly/ngx-formly/commit/bbd7009)), closes [#2039](https://github.com/ngx-formly/ngx-formly/issues/2039)
* **core:** all Add/Remove field array without triggering form… ([#2087](https://github.com/ngx-formly/ngx-formly/issues/2087)) ([a96cae6](https://github.com/ngx-formly/ngx-formly/commit/a96cae6)), closes [#2044](https://github.com/ngx-formly/ngx-formly/issues/2044)
* **ionic:** add missing properties to datetime type ([#2141](https://github.com/ngx-formly/ngx-formly/issues/2141)) ([56705dc](https://github.com/ngx-formly/ngx-formly/commit/56705dc))
* **material:** add dateInput and dateChange options to datepic… ([#2132](https://github.com/ngx-formly/ngx-formly/issues/2132)) ([666e960](https://github.com/ngx-formly/ngx-formly/commit/666e960)), closes [#2127](https://github.com/ngx-formly/ngx-formly/issues/2127)
* **material:** mat-slide-toggle color support ([#2186](https://github.com/ngx-formly/ngx-formly/issues/2186)) ([3e3b121](https://github.com/ngx-formly/ngx-formly/commit/3e3b121))
* **material:** mat-slider thumbLabel support ([#2190](https://github.com/ngx-formly/ngx-formly/issues/2190)) ([6266881](https://github.com/ngx-formly/ngx-formly/commit/6266881))



<a name="5.5.15"></a>
## [5.5.15](https://github.com/ngx-formly/ngx-formly/compare/v5.5.14...v5.5.15) (2020-03-17)


### Bug Fixes

* **core:** allow using FieldArray without a key ([#2142](https://github.com/ngx-formly/ngx-formly/issues/2142)) ([32a3a9d](https://github.com/ngx-formly/ngx-formly/commit/32a3a9d))
* **core:** ensure showError option return a boolean value ([#2146](https://github.com/ngx-formly/ngx-formly/issues/2146)) ([0ed6f9a](https://github.com/ngx-formly/ngx-formly/commit/0ed6f9a)), closes [#2144](https://github.com/ngx-formly/ngx-formly/issues/2144)
* **primeng:** change class ui-messages-error to ui-message-error ([#2136](https://github.com/ngx-formly/ngx-formly/issues/2136)) ([1b41aaa](https://github.com/ngx-formly/ngx-formly/commit/1b41aaa)), closes [#2135](https://github.com/ngx-formly/ngx-formly/issues/2135)



<a name="5.5.14"></a>
## [5.5.14](https://github.com/ngx-formly/ngx-formly/compare/v5.5.13...v5.5.14) (2020-03-06)


### Bug Fixes

* **core:** allow passing a custom type when template is null ([#2126](https://github.com/ngx-formly/ngx-formly/issues/2126)) ([2129892](https://github.com/ngx-formly/ngx-formly/commit/2129892)), closes [#2121](https://github.com/ngx-formly/ngx-formly/issues/2121)
* **core:** disabled expression should not overwrites child expr… ([#2130](https://github.com/ngx-formly/ngx-formly/issues/2130)) ([f779edb](https://github.com/ngx-formly/ngx-formly/commit/f779edb)), closes [#2129](https://github.com/ngx-formly/ngx-formly/issues/2129) [#2128](https://github.com/ngx-formly/ngx-formly/issues/2128)



<a name="5.5.13"></a>
## [5.5.13](https://github.com/ngx-formly/ngx-formly/compare/v5.5.12...v5.5.13) (2020-02-20)


### Bug Fixes

* **core:** emit statusChanges on updateValueAndValidity ([#2107](https://github.com/ngx-formly/ngx-formly/issues/2107)) ([7deac1a](https://github.com/ngx-formly/ngx-formly/commit/7deac1a)), closes [#2106](https://github.com/ngx-formly/ngx-formly/issues/2106)
* **material:** handle undefined color palette for checkbox ([#2109](https://github.com/ngx-formly/ngx-formly/issues/2109)) ([8998b61](https://github.com/ngx-formly/ngx-formly/commit/8998b61)), closes [#2101](https://github.com/ngx-formly/ngx-formly/issues/2101)



<a name="5.5.12"></a>
## [5.5.12](https://github.com/ngx-formly/ngx-formly/compare/v5.5.11...v5.5.12) (2020-02-12)


### Bug Fixes

* **core:** ensure UI is in sync when using custom checkExpressi… ([#2097](https://github.com/ngx-formly/ngx-formly/issues/2097)) ([80c2f7b](https://github.com/ngx-formly/ngx-formly/commit/80c2f7b)), closes [#2095](https://github.com/ngx-formly/ngx-formly/issues/2095)
* **core:** take account of passing observable to model expr ([#2096](https://github.com/ngx-formly/ngx-formly/issues/2096)) ([4bf1445](https://github.com/ngx-formly/ngx-formly/commit/4bf1445)), closes [#2094](https://github.com/ngx-formly/ngx-formly/issues/2094)
* **core:** take account of the emitted modelChange value as mod… ([#2098](https://github.com/ngx-formly/ngx-formly/issues/2098)) ([ad99519](https://github.com/ngx-formly/ngx-formly/commit/ad99519)), closes [#2093](https://github.com/ngx-formly/ngx-formly/issues/2093)


### Performance Improvements

* **core:** reduce form _updateTreeValidity calls ([#2078](https://github.com/ngx-formly/ngx-formly/issues/2078)) ([dad2ef6](https://github.com/ngx-formly/ngx-formly/commit/dad2ef6))



<a name="5.5.11"></a>
## [5.5.11](https://github.com/ngx-formly/ngx-formly/compare/v5.5.10...v5.5.11) (2020-02-03)


### Bug Fixes

* **bootstrap:** rely on accessor to select empty option ([#2047](https://github.com/ngx-formly/ngx-formly/issues/2047)) ([890c5aa](https://github.com/ngx-formly/ngx-formly/commit/890c5aa)), closes [#2043](https://github.com/ngx-formly/ngx-formly/issues/2043)
* **core:** avoid using includes for IE compatibility ([#2062](https://github.com/ngx-formly/ngx-formly/issues/2062)) ([1f9b0ae](https://github.com/ngx-formly/ngx-formly/commit/1f9b0ae)), closes [#2058](https://github.com/ngx-formly/ngx-formly/issues/2058)
* **core:** create field type instance for each formly-field com… ([#2068](https://github.com/ngx-formly/ngx-formly/issues/2068)) ([ecc632d](https://github.com/ngx-formly/ngx-formly/commit/ecc632d)), closes [#2060](https://github.com/ngx-formly/ngx-formly/issues/2060) [#2065](https://github.com/ngx-formly/ngx-formly/issues/2065) [#2045](https://github.com/ngx-formly/ngx-formly/issues/2045)
* **core:** detach the rendered field from the destroyed wrapper… ([#2073](https://github.com/ngx-formly/ngx-formly/issues/2073)) ([cca863e](https://github.com/ngx-formly/ngx-formly/commit/cca863e))
* **core:** detect expression changes on submit ([#2046](https://github.com/ngx-formly/ngx-formly/issues/2046)) ([9947906](https://github.com/ngx-formly/ngx-formly/commit/9947906)), closes [#1845](https://github.com/ngx-formly/ngx-formly/issues/1845)
* **core:** detect observable expression changes when using OnPush CD ([#2051](https://github.com/ngx-formly/ngx-formly/issues/2051)) ([960ee42](https://github.com/ngx-formly/ngx-formly/commit/960ee42)), closes [#2050](https://github.com/ngx-formly/ngx-formly/issues/2050)
* **core:** ensure wrapProperty fn is removed after unsubscribe ([#2067](https://github.com/ngx-formly/ngx-formly/issues/2067)) ([ef77b49](https://github.com/ngx-formly/ngx-formly/commit/ef77b49)), closes [#2066](https://github.com/ngx-formly/ngx-formly/issues/2066)
* **core:** keep order of value subscriptions consistent on rebu… ([#2063](https://github.com/ngx-formly/ngx-formly/issues/2063)) ([d667122](https://github.com/ngx-formly/ngx-formly/commit/d667122)), closes [#2061](https://github.com/ngx-formly/ngx-formly/issues/2061)
* **core:** set id attr to the first formlyAttributes elements only ([ed3ea3c](https://github.com/ngx-formly/ngx-formly/commit/ed3ea3c))
* **core:** use id @Input when is set instead of field id ([dfda03b](https://github.com/ngx-formly/ngx-formly/commit/dfda03b)), closes [#2071](https://github.com/ngx-formly/ngx-formly/issues/2071)
* **material:** remove textarea autosize attributes when disabled ([#2052](https://github.com/ngx-formly/ngx-formly/issues/2052)) ([80e7c14](https://github.com/ngx-formly/ngx-formly/commit/80e7c14)), closes [#2042](https://github.com/ngx-formly/ngx-formly/issues/2042)


### Performance Improvements

* **core:** reduce number of created components during the buil… ([#2069](https://github.com/ngx-formly/ngx-formly/issues/2069)) ([f371aad](https://github.com/ngx-formly/ngx-formly/commit/f371aad))



<a name="5.5.10"></a>
## [5.5.10](https://github.com/ngx-formly/ngx-formly/compare/v5.5.9...v5.5.10) (2020-01-20)


### Bug Fixes

* **core:** improve detect changes of formly-field host binding ([#2033](https://github.com/ngx-formly/ngx-formly/issues/2033)) ([47fe101](https://github.com/ngx-formly/ngx-formly/commit/47fe101)), closes [#2031](https://github.com/ngx-formly/ngx-formly/issues/2031)
* **material:** allow overriding tabindex on mat-radio-group ([#2034](https://github.com/ngx-formly/ngx-formly/issues/2034)) ([4f397ae](https://github.com/ngx-formly/ngx-formly/commit/4f397ae)), closes [#2032](https://github.com/ngx-formly/ngx-formly/issues/2032)



<a name="5.5.9"></a>
## [5.5.9](https://github.com/ngx-formly/ngx-formly/compare/v5.5.8...v5.5.9) (2020-01-13)


### Bug Fixes

* **core:** avoid re-use the removed controls of fieldArray ([ce02649](https://github.com/ngx-formly/ngx-formly/commit/ce02649))
* **core:** rely on ngZone to detect changes instead of changeDe… ([#2027](https://github.com/ngx-formly/ngx-formly/issues/2027)) ([2e838a0](https://github.com/ngx-formly/ngx-formly/commit/2e838a0)), closes [#2018](https://github.com/ngx-formly/ngx-formly/issues/2018)
* **core:** take account of custom formControl value changes ([#2017](https://github.com/ngx-formly/ngx-formly/issues/2017)) ([c8dacb5](https://github.com/ngx-formly/ngx-formly/commit/c8dacb5)), closes [#2016](https://github.com/ngx-formly/ngx-formly/issues/2016)
* **core:** update validity of detached field control ([503e793](https://github.com/ngx-formly/ngx-formly/commit/503e793))
* **json-schema:** ensure default value is applied on switch oneOf schema ([f04cdde](https://github.com/ngx-formly/ngx-formly/commit/f04cdde))


### Performance Improvements

* **bootstrap:** improve render time of long list for select ty… ([#2023](https://github.com/ngx-formly/ngx-formly/issues/2023)) ([cd198f3](https://github.com/ngx-formly/ngx-formly/commit/cd198f3)), closes [#2022](https://github.com/ngx-formly/ngx-formly/issues/2022)



<a name="5.5.8"></a>
## [5.5.8](https://github.com/ngx-formly/ngx-formly/compare/v5.5.7...v5.5.8) (2020-01-06)


### Bug Fixes

* **core:** avoid touching hidden field control on re-build ([#1989](https://github.com/ngx-formly/ngx-formly/issues/1989)) ([f982c32](https://github.com/ngx-formly/ngx-formly/commit/f982c32)), closes [#1987](https://github.com/ngx-formly/ngx-formly/issues/1987)
* **core:** detect changes before emitting `modelChange` ([#2001](https://github.com/ngx-formly/ngx-formly/issues/2001)) ([73e1651](https://github.com/ngx-formly/ngx-formly/commit/73e1651))
* **core:** eval expressions after `reset` is fully processed ([#1998](https://github.com/ngx-formly/ngx-formly/issues/1998)) ([2f785e0](https://github.com/ngx-formly/ngx-formly/commit/2f785e0))
* **core:** ignore removed controls on reset ([#1997](https://github.com/ngx-formly/ngx-formly/issues/1997)) ([0d76f50](https://github.com/ngx-formly/ngx-formly/commit/0d76f50))
* **core:** improve handling validation of hidden fields ([#2008](https://github.com/ngx-formly/ngx-formly/issues/2008)) ([298a152](https://github.com/ngx-formly/ngx-formly/commit/298a152))
* **core:** reduce the amount of emitted valueChanges event ([#1990](https://github.com/ngx-formly/ngx-formly/issues/1990)) ([b940a8e](https://github.com/ngx-formly/ngx-formly/commit/b940a8e)), closes [#1970](https://github.com/ngx-formly/ngx-formly/issues/1970)
* **core:** render template type when used in expressionProperti… ([#2010](https://github.com/ngx-formly/ngx-formly/issues/2010)) ([796547a](https://github.com/ngx-formly/ngx-formly/commit/796547a))
* **json-schema:** assign default value when the field is shown ([#2006](https://github.com/ngx-formly/ngx-formly/issues/2006)) ([fb65684](https://github.com/ngx-formly/ngx-formly/commit/fb65684)), closes [#1995](https://github.com/ngx-formly/ngx-formly/issues/1995)
* **json-schema:** enable autclear for extended schema with oneOf ([#2014](https://github.com/ngx-formly/ngx-formly/issues/2014)) ([a92c88f](https://github.com/ngx-formly/ngx-formly/commit/a92c88f))
* **json-schema:** rely on initialModel to resolve oneOf schema ([#2009](https://github.com/ngx-formly/ngx-formly/issues/2009)) ([8ce506b](https://github.com/ngx-formly/ngx-formly/commit/8ce506b))
* **material:** take account of min/max and step attr for slider type ([#2015](https://github.com/ngx-formly/ngx-formly/issues/2015)) ([3476948](https://github.com/ngx-formly/ngx-formly/commit/3476948))


### Performance Improvements

* **core:** reduce the emitted `modelChange` events ([#1999](https://github.com/ngx-formly/ngx-formly/issues/1999)) ([b7567a1](https://github.com/ngx-formly/ngx-formly/commit/b7567a1))
* **core:** reduce the registered formlyAttributes event listen… ([#1992](https://github.com/ngx-formly/ngx-formly/issues/1992)) ([e1ef87e](https://github.com/ngx-formly/ngx-formly/commit/e1ef87e)), closes [#1991](https://github.com/ngx-formly/ngx-formly/issues/1991)
* **core:** use OnPush change detection on FormlyValidationMess… ([#1996](https://github.com/ngx-formly/ngx-formly/issues/1996)) ([70ffd5d](https://github.com/ngx-formly/ngx-formly/commit/70ffd5d))



<a name="5.5.7"></a>
## [5.5.7](https://github.com/ngx-formly/ngx-formly/compare/v5.5.6...v5.5.7) (2019-12-17)


### Bug Fixes

* **bootstrap:** add missing compareWith input to the select type ([#1978](https://github.com/ngx-formly/ngx-formly/issues/1978)) ([14f9964](https://github.com/ngx-formly/ngx-formly/commit/14f9964)), closes [#1974](https://github.com/ngx-formly/ngx-formly/issues/1974)
* **core:** check expressions before emitting modelChange ([#1977](https://github.com/ngx-formly/ngx-formly/issues/1977)) ([510570e](https://github.com/ngx-formly/ngx-formly/commit/510570e))
* **core:** fix max calls error when dealing with sync valueChanges ([#1973](https://github.com/ngx-formly/ngx-formly/issues/1973)) ([f685d3b](https://github.com/ngx-formly/ngx-formly/commit/f685d3b))
* **ionic:** add missing dialog text inputs ([#1979](https://github.com/ngx-formly/ngx-formly/issues/1979)) ([95b0815](https://github.com/ngx-formly/ngx-formly/commit/95b0815)), closes [#1963](https://github.com/ngx-formly/ngx-formly/issues/1963)
* **json-schema:** take account of model value on resolve oneOf schema ([#1968](https://github.com/ngx-formly/ngx-formly/issues/1968)) ([0330789](https://github.com/ngx-formly/ngx-formly/commit/0330789)), closes [#1957](https://github.com/ngx-formly/ngx-formly/issues/1957)
* **material:** avoid unnecessary focus when Radio Button is selected ([0665700](https://github.com/ngx-formly/ngx-formly/commit/0665700)), closes [#1969](https://github.com/ngx-formly/ngx-formly/issues/1969)
* **material:** disable tabindex for MatRadioGroup element ([26bea8f](https://github.com/ngx-formly/ngx-formly/commit/26bea8f)), closes [#1969](https://github.com/ngx-formly/ngx-formly/issues/1969)



<a name="5.5.6"></a>
## [5.5.6](https://github.com/ngx-formly/ngx-formly/compare/v5.5.5...v5.5.6) (2019-11-20)


### Bug Fixes

* **core:** init disabled state to avoid emit change on re-build ([#1949](https://github.com/ngx-formly/ngx-formly/issues/1949)) ([c2842b9](https://github.com/ngx-formly/ngx-formly/commit/c2842b9))
* **core:** move field first render call to onChanges ([#1941](https://github.com/ngx-formly/ngx-formly/issues/1941)) ([56f1032](https://github.com/ngx-formly/ngx-formly/commit/56f1032)), closes [#1938](https://github.com/ngx-formly/ngx-formly/issues/1938)
* **core:** propagate disabled state to subfields ([#1943](https://github.com/ngx-formly/ngx-formly/issues/1943)) ([f0d9695](https://github.com/ngx-formly/ngx-formly/commit/f0d9695)), closes [#1528](https://github.com/ngx-formly/ngx-formly/issues/1528) [#1722](https://github.com/ngx-formly/ngx-formly/issues/1722) [#1743](https://github.com/ngx-formly/ngx-formly/issues/1743)
* **json-schema:** verify templateOptions exists on field ([#1948](https://github.com/ngx-formly/ngx-formly/issues/1948)) ([29a0b0e](https://github.com/ngx-formly/ngx-formly/commit/29a0b0e))
* **material:** allow prefix/suffix focus ([#1940](https://github.com/ngx-formly/ngx-formly/issues/1940)) ([5907dc5](https://github.com/ngx-formly/ngx-formly/commit/5907dc5)), closes [#1935](https://github.com/ngx-formly/ngx-formly/issues/1935)



<a name="5.5.5"></a>
## [5.5.5](https://github.com/ngx-formly/ngx-formly/compare/v5.5.4...v5.5.5) (2019-11-18)


### Bug Fixes

* **core:** avoid recursive focus/blur calls ([#1936](https://github.com/ngx-formly/ngx-formly/issues/1936)) ([1ea96f9](https://github.com/ngx-formly/ngx-formly/commit/1ea96f9)), closes [#1935](https://github.com/ngx-formly/ngx-formly/issues/1935)
* **core:** check if content is defined ([#1925](https://github.com/ngx-formly/ngx-formly/issues/1925)) ([a68a719](https://github.com/ngx-formly/ngx-formly/commit/a68a719))
* **core:** propagate disabled state to hidden fields ([#1939](https://github.com/ngx-formly/ngx-formly/issues/1939)) ([2cc9170](https://github.com/ngx-formly/ngx-formly/commit/2cc9170)), closes [#1932](https://github.com/ngx-formly/ngx-formly/issues/1932)
* **core:** use bind of the cloned object for enumerable getter ([#1924](https://github.com/ngx-formly/ngx-formly/issues/1924)) ([927151b](https://github.com/ngx-formly/ngx-formly/commit/927151b)), closes [#1923](https://github.com/ngx-formly/ngx-formly/issues/1923)
* **json-schema:** allow adjusting field Array before build step ([#1919](https://github.com/ngx-formly/ngx-formly/issues/1919)) ([3ae0e8a](https://github.com/ngx-formly/ngx-formly/commit/3ae0e8a))
* **json-schema:** handle oneOf when resolving schema deps ([#1933](https://github.com/ngx-formly/ngx-formly/issues/1933)) ([9ee889e](https://github.com/ngx-formly/ngx-formly/commit/9ee889e)), closes [#1928](https://github.com/ngx-formly/ngx-formly/issues/1928)
* **material:** force static query for FormField wrapper ([#1927](https://github.com/ngx-formly/ngx-formly/issues/1927)) ([7e7c4ca](https://github.com/ngx-formly/ngx-formly/commit/7e7c4ca)), closes [#1900](https://github.com/ngx-formly/ngx-formly/issues/1900)



<a name="5.5.4"></a>
## [5.5.4](https://github.com/ngx-formly/ngx-formly/compare/v5.5.3...v5.5.4) (2019-11-10)


### Bug Fixes

* **core:** emit a valid model when using array notation key in group ([#1910](https://github.com/ngx-formly/ngx-formly/issues/1910)) ([e4cd721](https://github.com/ngx-formly/ngx-formly/commit/e4cd721)), closes [#1857](https://github.com/ngx-formly/ngx-formly/issues/1857)
* **core:** ignore default debounce when using updateOn blur/submit ([#1903](https://github.com/ngx-formly/ngx-formly/issues/1903)) ([2d73fb9](https://github.com/ngx-formly/ngx-formly/commit/2d73fb9)), closes [#1898](https://github.com/ngx-formly/ngx-formly/issues/1898)
* **core:** include field without key on hide changed programmatically ([#1904](https://github.com/ngx-formly/ngx-formly/issues/1904)) ([39a9051](https://github.com/ngx-formly/ngx-formly/commit/39a9051))
* **core:** skip detectChanges call on first render ([#1905](https://github.com/ngx-formly/ngx-formly/issues/1905)) ([24396a3](https://github.com/ngx-formly/ngx-formly/commit/24396a3)), closes [#1900](https://github.com/ngx-formly/ngx-formly/issues/1900)



<a name="5.5.3"></a>
## [5.5.3](https://github.com/ngx-formly/ngx-formly/compare/v5.5.2...v5.5.3) (2019-11-01)


### Bug Fixes

* **core:** ensure the first render is called after onInit ([#1881](https://github.com/ngx-formly/ngx-formly/issues/1881)) ([73f0316](https://github.com/ngx-formly/ngx-formly/commit/73f0316))
* **core:** set static flag to false for ivy support ([#1893](https://github.com/ngx-formly/ngx-formly/issues/1893)) ([9a63c3e](https://github.com/ngx-formly/ngx-formly/commit/9a63c3e))
* **core:** toggle control when hide changed programmatically ([#1888](https://github.com/ngx-formly/ngx-formly/issues/1888)) ([fdb1cbe](https://github.com/ngx-formly/ngx-formly/commit/fdb1cbe)), closes [#1817](https://github.com/ngx-formly/ngx-formly/issues/1817) [#1742](https://github.com/ngx-formly/ngx-formly/issues/1742)
* **core:** update form validity when changing built-in validations ([#1887](https://github.com/ngx-formly/ngx-formly/issues/1887)) ([fb8485d](https://github.com/ngx-formly/ngx-formly/commit/fb8485d)), closes [#1493](https://github.com/ngx-formly/ngx-formly/issues/1493)



<a name="5.5.2"></a>
## [5.5.2](https://github.com/ngx-formly/ngx-formly/compare/v5.5.1...v5.5.2) (2019-10-29)


### Bug Fixes

* **core:** change the check File instance for SSR compatibility ([#1865](https://github.com/ngx-formly/ngx-formly/issues/1865)) ([7883f1a](https://github.com/ngx-formly/ngx-formly/commit/7883f1a)), closes [#1864](https://github.com/ngx-formly/ngx-formly/issues/1864)
* **core:** clone initialModel during reset model ([#1874](https://github.com/ngx-formly/ngx-formly/issues/1874)) ([e706cf8](https://github.com/ngx-formly/ngx-formly/commit/e706cf8)), closes [#1872](https://github.com/ngx-formly/ngx-formly/issues/1872)
* **core:** ensure array notation for key emit a valid model ([#1859](https://github.com/ngx-formly/ngx-formly/issues/1859)) ([0b3ab37](https://github.com/ngx-formly/ngx-formly/commit/0b3ab37)), closes [#1857](https://github.com/ngx-formly/ngx-formly/issues/1857)
* **core:** ensure the validation calls occurs only once during build ([#1866](https://github.com/ngx-formly/ngx-formly/issues/1866)) ([770bea9](https://github.com/ngx-formly/ngx-formly/commit/770bea9)), closes [#1754](https://github.com/ngx-formly/ngx-formly/issues/1754)
* **core:** support resolving non static fieldComponent query ([#1878](https://github.com/ngx-formly/ngx-formly/issues/1878)) ([ac7e9a2](https://github.com/ngx-formly/ngx-formly/commit/ac7e9a2)), closes [#1868](https://github.com/ngx-formly/ngx-formly/issues/1868)
* **core:** toggle controls of the hidden fields before the visible ones ([#1875](https://github.com/ngx-formly/ngx-formly/issues/1875)) ([d35460e](https://github.com/ngx-formly/ngx-formly/commit/d35460e)), closes [#1700](https://github.com/ngx-formly/ngx-formly/issues/1700)
* **ionic:** add missing export of ionFormlyAttributes ([#1880](https://github.com/ngx-formly/ngx-formly/issues/1880)) ([679ee10](https://github.com/ngx-formly/ngx-formly/commit/679ee10)), closes [#1879](https://github.com/ngx-formly/ngx-formly/issues/1879)
* **json-schema:** use multi-select to handle anyOf schema ([eb71a68](https://github.com/ngx-formly/ngx-formly/commit/eb71a68))
* **material:** avoid using deprecated underlineRef ([#1860](https://github.com/ngx-formly/ngx-formly/issues/1860)) ([807218f](https://github.com/ngx-formly/ngx-formly/commit/807218f))
* **material:** support selectAll in multiselect with group ([#1867](https://github.com/ngx-formly/ngx-formly/issues/1867)) ([f5625ea](https://github.com/ngx-formly/ngx-formly/commit/f5625ea)), closes [#1852](https://github.com/ngx-formly/ngx-formly/issues/1852)
* make FormlyModule ModuleWithProviders generic for ng9 support ([#1854](https://github.com/ngx-formly/ngx-formly/issues/1854)) ([dbb860d](https://github.com/ngx-formly/ngx-formly/commit/dbb860d))



<a name="5.5.1"></a>
## [5.5.1](https://github.com/ngx-formly/ngx-formly/compare/v5.5.0...v5.5.1) (2019-10-15)


### Bug Fixes

* **core:** add warn when using legacy select option ([#1840](https://github.com/ngx-formly/ngx-formly/issues/1840)) ([bf2448d](https://github.com/ngx-formly/ngx-formly/commit/bf2448d))
* **core:** apply sync value only when key is duplicated ([#1837](https://github.com/ngx-formly/ngx-formly/issues/1837)) ([4a34464](https://github.com/ngx-formly/ngx-formly/commit/4a34464))
* **core:** merge existing options when replacing a field type ([#1838](https://github.com/ngx-formly/ngx-formly/issues/1838)) ([177c4f4](https://github.com/ngx-formly/ngx-formly/commit/177c4f4)), closes [#1836](https://github.com/ngx-formly/ngx-formly/issues/1836)



<a name="5.5.0"></a>
# [5.5.0](https://github.com/ngx-formly/ngx-formly/compare/v5.4.3...v5.5.0) (2019-10-09)


### Bug Fixes

* **core:** fix various errors during SSR ([921a451](https://github.com/ngx-formly/ngx-formly/commit/921a451)), closes [#1821](https://github.com/ngx-formly/ngx-formly/issues/1821)
* **core:** sync value changes for fields with same key ([#1820](https://github.com/ngx-formly/ngx-formly/issues/1820)) ([6f7a10a](https://github.com/ngx-formly/ngx-formly/commit/6f7a10a)), closes [#1358](https://github.com/ngx-formly/ngx-formly/issues/1358)
* **kendo:** add name attr to radio type ([#1807](https://github.com/ngx-formly/ngx-formly/issues/1807)) ([10348bf](https://github.com/ngx-formly/ngx-formly/commit/10348bf)), closes [#1805](https://github.com/ngx-formly/ngx-formly/issues/1805)


### Features

* **core:** deprecate passing content inside the 'formly-form' tag ([#1826](https://github.com/ngx-formly/ngx-formly/issues/1826)) ([0f168f7](https://github.com/ngx-formly/ngx-formly/commit/0f168f7))
* **core:** deprecate passing immutable attr to formly-form component ([#1827](https://github.com/ngx-formly/ngx-formly/issues/1827)) ([61f9391](https://github.com/ngx-formly/ngx-formly/commit/61f9391))
* **core:** mark the form array dirty on Add/Remove ([#1824](https://github.com/ngx-formly/ngx-formly/issues/1824)) ([92bb6d7](https://github.com/ngx-formly/ngx-formly/commit/92bb6d7)), closes [#1679](https://github.com/ngx-formly/ngx-formly/issues/1679)
* **ionic:** allow customize <ion-item> lines ([#1809](https://github.com/ngx-formly/ngx-formly/issues/1809)) ([94dd5cc](https://github.com/ngx-formly/ngx-formly/commit/94dd5cc)), closes [#1732](https://github.com/ngx-formly/ngx-formly/issues/1732)
* **json-schema:** add const validator ([#1825](https://github.com/ngx-formly/ngx-formly/issues/1825)) ([4607b1c](https://github.com/ngx-formly/ngx-formly/commit/4607b1c))
* **json-schema:** add support for adding custom labels to enum ([#1802](https://github.com/ngx-formly/ngx-formly/issues/1802)) ([a96c8fe](https://github.com/ngx-formly/ngx-formly/commit/a96c8fe))
* **json-schema:** add support for uniqueItems ([#1812](https://github.com/ngx-formly/ngx-formly/issues/1812)) ([9164c74](https://github.com/ngx-formly/ngx-formly/commit/9164c74))
* **json-schema:** partial support of anyOf/oneOf keyword ([#1811](https://github.com/ngx-formly/ngx-formly/issues/1811)) ([d60e0f5](https://github.com/ngx-formly/ngx-formly/commit/d60e0f5))
* **json-schema:** support multiselect type ([#1813](https://github.com/ngx-formly/ngx-formly/issues/1813)) ([371723e](https://github.com/ngx-formly/ngx-formly/commit/371723e))



<a name="5.4.3"></a>
## [5.4.3](https://github.com/ngx-formly/ngx-formly/compare/v5.4.2...v5.4.3) (2019-09-20)


### Bug Fixes

* **core:** better clone for File and moment.js instance ([#1789](https://github.com/ngx-formly/ngx-formly/issues/1789)) ([d810035](https://github.com/ngx-formly/ngx-formly/commit/d810035)), closes [#1788](https://github.com/ngx-formly/ngx-formly/issues/1788)
* **core:** skip _markForCheck call during init ([#1792](https://github.com/ngx-formly/ngx-formly/issues/1792)) ([718920a](https://github.com/ngx-formly/ngx-formly/commit/718920a))
* **json-schema:** set nullable string type to `null` if empty ([#1787](https://github.com/ngx-formly/ngx-formly/issues/1787)) ([8d4985b](https://github.com/ngx-formly/ngx-formly/commit/8d4985b))



<a name="5.4.2"></a>
## [5.4.2](https://github.com/ngx-formly/ngx-formly/compare/v5.4.1...v5.4.2) (2019-09-16)


### Bug Fixes

* **core:** allow nullable value for array type ([#1780](https://github.com/ngx-formly/ngx-formly/issues/1780)) ([d8f5f61](https://github.com/ngx-formly/ngx-formly/commit/d8f5f61)), closes [#1764](https://github.com/ngx-formly/ngx-formly/issues/1764)
* **core:** avoid checking parent field on eval hide expression ([#1749](https://github.com/ngx-formly/ngx-formly/issues/1749)) ([087523b](https://github.com/ngx-formly/ngx-formly/commit/087523b)), closes [#1700](https://github.com/ngx-formly/ngx-formly/issues/1700)
* **json-schema:** guess nullable and single array type ([#1781](https://github.com/ngx-formly/ngx-formly/issues/1781)) ([dabf2a6](https://github.com/ngx-formly/ngx-formly/commit/dabf2a6)), closes [#1777](https://github.com/ngx-formly/ngx-formly/issues/1777)
* **json-schema:** set valid fieldArray when additionalItems is empty ([#1784](https://github.com/ngx-formly/ngx-formly/issues/1784)) ([4413193](https://github.com/ngx-formly/ngx-formly/commit/4413193)), closes [#1777](https://github.com/ngx-formly/ngx-formly/issues/1777)
* **material:** ensure showing datepicker icon when OnPush enabled ([#1767](https://github.com/ngx-formly/ngx-formly/issues/1767)) ([6ef3e57](https://github.com/ngx-formly/ngx-formly/commit/6ef3e57)), closes [#1766](https://github.com/ngx-formly/ngx-formly/issues/1766)
* **material:** use passed aria-labelledby attr for select type ([#1748](https://github.com/ngx-formly/ngx-formly/issues/1748)) ([b8f1834](https://github.com/ngx-formly/ngx-formly/commit/b8f1834)), closes [#1746](https://github.com/ngx-formly/ngx-formly/issues/1746)



<a name="5.4.1"></a>
## [5.4.1](https://github.com/ngx-formly/ngx-formly/compare/v5.4.0...v5.4.1) (2019-08-26)


### Bug Fixes

* **core:** avoid removing the wrong formControl instance on hide ([#1741](https://github.com/ngx-formly/ngx-formly/issues/1741)) ([9a68aaf](https://github.com/ngx-formly/ngx-formly/commit/9a68aaf)), closes [#1700](https://github.com/ngx-formly/ngx-formly/issues/1700)
* **material:** enable static query for formFieldControl ([#1740](https://github.com/ngx-formly/ngx-formly/issues/1740)) ([512befe](https://github.com/ngx-formly/ngx-formly/commit/512befe))
* **material:** enable static query for MatFormField ([#1733](https://github.com/ngx-formly/ngx-formly/issues/1733)) ([038c22d](https://github.com/ngx-formly/ngx-formly/commit/038c22d))



<a name="5.4.0"></a>
# [5.4.0](https://github.com/ngx-formly/ngx-formly/compare/v5.3.0...v5.4.0) (2019-08-19)


### Bug Fixes

* **core:** better cloning ([#1725](https://github.com/ngx-formly/ngx-formly/issues/1725)) ([0b71eba](https://github.com/ngx-formly/ngx-formly/commit/0b71eba)), closes [#1719](https://github.com/ngx-formly/ngx-formly/issues/1719)
* **core:** mark formControl as dirty on change event ([#1727](https://github.com/ngx-formly/ngx-formly/issues/1727)) ([8c29130](https://github.com/ngx-formly/ngx-formly/commit/8c29130)), closes [#1721](https://github.com/ngx-formly/ngx-formly/issues/1721)
* **material:** disable floating label when select value is empty ([#1707](https://github.com/ngx-formly/ngx-formly/issues/1707)) ([a462a72](https://github.com/ngx-formly/ngx-formly/commit/a462a72))
* **material:** float textarea label when value is set ([#1697](https://github.com/ngx-formly/ngx-formly/issues/1697)) ([c6461d4](https://github.com/ngx-formly/ngx-formly/commit/c6461d4)), closes [#1688](https://github.com/ngx-formly/ngx-formly/issues/1688)
* **material:** improve handling focus for custom form-field ([#1696](https://github.com/ngx-formly/ngx-formly/issues/1696)) ([057eaa9](https://github.com/ngx-formly/ngx-formly/commit/057eaa9)), closes [#1691](https://github.com/ngx-formly/ngx-formly/issues/1691)


### Features

* **core:** add support of ivy ([#1695](https://github.com/ngx-formly/ngx-formly/issues/1695)) ([ce3759d](https://github.com/ngx-formly/ngx-formly/commit/ce3759d)), closes [#1693](https://github.com/ngx-formly/ngx-formly/issues/1693)
* **core:** generate FormControl when `key` is set ([#1714](https://github.com/ngx-formly/ngx-formly/issues/1714)) ([562cb44](https://github.com/ngx-formly/ngx-formly/commit/562cb44)), closes [#1711](https://github.com/ngx-formly/ngx-formly/issues/1711)
* **core:** mark define fieldComponent optional for custom wrapper ([#1694](https://github.com/ngx-formly/ngx-formly/issues/1694)) ([a013fe2](https://github.com/ngx-formly/ngx-formly/commit/a013fe2))
* **json-schema:** add support for minItems and maxItems ([#1698](https://github.com/ngx-formly/ngx-formly/issues/1698)) ([2d6fcd4](https://github.com/ngx-formly/ngx-formly/commit/2d6fcd4))
* **json-schema:** adds allOf support ([#1683](https://github.com/ngx-formly/ngx-formly/issues/1683)) ([d8e9585](https://github.com/ngx-formly/ngx-formly/commit/d8e9585))
* **json-schema:** merge required and base schema on resolve allOf ([#1728](https://github.com/ngx-formly/ngx-formly/issues/1728)) ([f43ad58](https://github.com/ngx-formly/ngx-formly/commit/f43ad58))
* **json-schema:** resolve allOf merge conflits ([#1729](https://github.com/ngx-formly/ngx-formly/issues/1729)) ([bf108ba](https://github.com/ngx-formly/ngx-formly/commit/bf108ba))
* **json-schema:** support null type ([#1730](https://github.com/ngx-formly/ngx-formly/issues/1730)) ([7d5ac6a](https://github.com/ngx-formly/ngx-formly/commit/7d5ac6a))



<a name="5.3.0"></a>
# [5.3.0](https://github.com/ngx-formly/ngx-formly/compare/v5.2.0...v5.3.0) (2019-07-24)


### Bug Fixes

* **core:** add warn for missing static flag for @ViewChild ([#1673](https://github.com/ngx-formly/ngx-formly/issues/1673)) ([b0972a2](https://github.com/ngx-formly/ngx-formly/commit/b0972a2)), closes [#1633](https://github.com/ngx-formly/ngx-formly/issues/1633)
* **core:** avoid assigning defaultValue by reference ([#1687](https://github.com/ngx-formly/ngx-formly/issues/1687)) ([4ac1fe3](https://github.com/ngx-formly/ngx-formly/commit/4ac1fe3)), closes [#1684](https://github.com/ngx-formly/ngx-formly/issues/1684)
* **core:** override existing form group instance on re-build ([#1680](https://github.com/ngx-formly/ngx-formly/issues/1680)) ([8ddffee](https://github.com/ngx-formly/ngx-formly/commit/8ddffee)), closes [#1677](https://github.com/ngx-formly/ngx-formly/issues/1677)
* **json-schema:** handle passing empty value for number type ([#1657](https://github.com/ngx-formly/ngx-formly/issues/1657)) ([070f558](https://github.com/ngx-formly/ngx-formly/commit/070f558))


### Features

* **core:** allow check expression on model changes only ([#1662](https://github.com/ngx-formly/ngx-formly/issues/1662)) ([32cde3c](https://github.com/ngx-formly/ngx-formly/commit/32cde3c)), closes [#1620](https://github.com/ngx-formly/ngx-formly/issues/1620)
* **json-schema:** add support for $ref ([#1658](https://github.com/ngx-formly/ngx-formly/issues/1658)) ([2e52ffa](https://github.com/ngx-formly/ngx-formly/commit/2e52ffa))
* **json-schema:** add support for dependencies ([#1659](https://github.com/ngx-formly/ngx-formly/issues/1659)) ([af5d5ac](https://github.com/ngx-formly/ngx-formly/commit/af5d5ac))
* **json-schema:** add support for exclusiveMinimum & exclusiveMaximum ([#1682](https://github.com/ngx-formly/ngx-formly/issues/1682)) ([99da1bf](https://github.com/ngx-formly/ngx-formly/commit/99da1bf))
* **json-schema:** add support for multipleOf ([#1655](https://github.com/ngx-formly/ngx-formly/issues/1655)) ([c7601e7](https://github.com/ngx-formly/ngx-formly/commit/c7601e7))
* **json-schema:** guess object type ([#1656](https://github.com/ngx-formly/ngx-formly/issues/1656)) ([912edf7](https://github.com/ngx-formly/ngx-formly/commit/912edf7))
* **material:** add textarea autosize ([#1672](https://github.com/ngx-formly/ngx-formly/issues/1672)) ([3937eca](https://github.com/ngx-formly/ngx-formly/commit/3937eca)), closes [#1670](https://github.com/ngx-formly/ngx-formly/issues/1670)



<a name="5.2.0"></a>
# [5.2.0](https://github.com/ngx-formly/ngx-formly/compare/v5.1.9...v5.2.0) (2019-07-08)


### Bug Fixes

* **bootstrap:** select empty option when value is null ([#1652](https://github.com/ngx-formly/ngx-formly/issues/1652)) ([50a1138](https://github.com/ngx-formly/ngx-formly/commit/50a1138)), closes [#1625](https://github.com/ngx-formly/ngx-formly/issues/1625)
* **core:** restore support component-level injectors for types ([#1651](https://github.com/ngx-formly/ngx-formly/issues/1651)) ([165ac75](https://github.com/ngx-formly/ngx-formly/commit/165ac75)), closes [#1622](https://github.com/ngx-formly/ngx-formly/issues/1622)
* **material:** avoid handling focus for selected radio option ([#1648](https://github.com/ngx-formly/ngx-formly/issues/1648)) ([44535ac](https://github.com/ngx-formly/ngx-formly/commit/44535ac)), closes [#1631](https://github.com/ngx-formly/ngx-formly/issues/1631)
* **material:** remove duplicated change event listener ([#1649](https://github.com/ngx-formly/ngx-formly/issues/1649)) ([d28f7a8](https://github.com/ngx-formly/ngx-formly/commit/d28f7a8)), closes [#1644](https://github.com/ngx-formly/ngx-formly/issues/1644)


### Features

* **core:** take account of enumerable getter on clone ([#1637](https://github.com/ngx-formly/ngx-formly/issues/1637)) ([66239d9](https://github.com/ngx-formly/ngx-formly/commit/66239d9))



<a name="5.1.9"></a>
## [5.1.9](https://github.com/ngx-formly/ngx-formly/compare/v5.1.8...v5.1.9) (2019-06-04)


### Bug Fixes

* **material:** multi-select when passing observable data ([#1614](https://github.com/ngx-formly/ngx-formly/issues/1614)) ([e74bd4e](https://github.com/ngx-formly/ngx-formly/commit/e74bd4e))



<a name="5.1.8"></a>
## [5.1.8](https://github.com/ngx-formly/ngx-formly/compare/v5.1.7...v5.1.8) (2019-05-31)


### Bug Fixes

* **core:** avoid rerender on model change with immutable mode ([#1610](https://github.com/ngx-formly/ngx-formly/issues/1610)) ([16fc39e](https://github.com/ngx-formly/ngx-formly/commit/16fc39e)), closes [#1429](https://github.com/ngx-formly/ngx-formly/issues/1429)



<a name="5.1.7"></a>
## [5.1.7](https://github.com/ngx-formly/ngx-formly/compare/v5.1.6...v5.1.7) (2019-05-28)


### Bug Fixes

* **core:** add missing disabled & required html attribute ([#1603](https://github.com/ngx-formly/ngx-formly/issues/1603)) ([cbb3f91](https://github.com/ngx-formly/ngx-formly/commit/cbb3f91)), closes [#1582](https://github.com/ngx-formly/ngx-formly/issues/1582) [#1601](https://github.com/ngx-formly/ngx-formly/issues/1601)
* **core:** keep formcontrol state on remove fieldArray ([#1602](https://github.com/ngx-formly/ngx-formly/issues/1602)) ([85433eb](https://github.com/ngx-formly/ngx-formly/commit/85433eb))
* **core:** throw Error when `forRoot` call is missing ([#1604](https://github.com/ngx-formly/ngx-formly/issues/1604)) ([48d9dae](https://github.com/ngx-formly/ngx-formly/commit/48d9dae))



<a name="5.1.6"></a>
## [5.1.6](https://github.com/ngx-formly/ngx-formly/compare/v5.1.5...v5.1.6) (2019-05-24)


### Bug Fixes

* add missing change event for primeng & kendo ([#1596](https://github.com/ngx-formly/ngx-formly/issues/1596)) ([258afa0](https://github.com/ngx-formly/ngx-formly/commit/258afa0)), closes [#1595](https://github.com/ngx-formly/ngx-formly/issues/1595)



<a name="5.1.5"></a>
## [5.1.5](https://github.com/ngx-formly/ngx-formly/compare/v5.1.4...v5.1.5) (2019-05-20)


### Bug Fixes

* **core:** rely on option componentFactoryResolver for wrapper ([#1590](https://github.com/ngx-formly/ngx-formly/issues/1590)) ([7c8fc00](https://github.com/ngx-formly/ngx-formly/commit/7c8fc00))



<a name="5.1.4"></a>
## [5.1.4](https://github.com/ngx-formly/ngx-formly/compare/v5.1.3...v5.1.4) (2019-05-13)


### Bug Fixes

* **core:** assign a valid model for array index key ([#1587](https://github.com/ngx-formly/ngx-formly/issues/1587)) ([54024c9](https://github.com/ngx-formly/ngx-formly/commit/54024c9)), closes [#1584](https://github.com/ngx-formly/ngx-formly/issues/1584)



<a name="5.1.3"></a>
## [5.1.3](https://github.com/ngx-formly/ngx-formly/compare/v5.1.2...v5.1.3) (2019-05-07)


### Bug Fixes

* **core:** avoid overriding validators from directive ([#1579](https://github.com/ngx-formly/ngx-formly/issues/1579)) ([a9eecd2](https://github.com/ngx-formly/ngx-formly/commit/a9eecd2)), closes [#1578](https://github.com/ngx-formly/ngx-formly/issues/1578)



<a name="5.1.2"></a>
## [5.1.2](https://github.com/ngx-formly/ngx-formly/compare/v5.1.1...v5.1.2) (2019-05-06)


### Bug Fixes

* **core:** remove readonly when passing falsy value ([#1576](https://github.com/ngx-formly/ngx-formly/issues/1576)) ([2aaa80a](https://github.com/ngx-formly/ngx-formly/commit/2aaa80a)), closes [#1566](https://github.com/ngx-formly/ngx-formly/issues/1566)



<a name="5.1.1"></a>
## [5.1.1](https://github.com/ngx-formly/ngx-formly/compare/v5.1.0...v5.1.1) (2019-05-03)


### Bug Fixes

* **core:** allow passing a non array to the validation property ([#1575](https://github.com/ngx-formly/ngx-formly/issues/1575)) ([3cdc8fa](https://github.com/ngx-formly/ngx-formly/commit/3cdc8fa)), closes [#1573](https://github.com/ngx-formly/ngx-formly/issues/1573)



<a name="5.1.0"></a>
# [5.1.0](https://github.com/ngx-formly/ngx-formly/compare/v5.0.4...v5.1.0) (2019-04-28)


### Features

* **core:** add field arg to hideExpression and expressionProperties ([#1544](https://github.com/ngx-formly/ngx-formly/issues/1544)) ([24998ad](https://github.com/ngx-formly/ngx-formly/commit/24998ad)), closes [#704](https://github.com/ngx-formly/ngx-formly/issues/704)
* **core:** deprecate usage of `this.field` in expressionProperties ([#1550](https://github.com/ngx-formly/ngx-formly/issues/1550)) ([b6172b4](https://github.com/ngx-formly/ngx-formly/commit/b6172b4))
* **material:** add disableOptionCentering support for mat-select ([#1545](https://github.com/ngx-formly/ngx-formly/issues/1545)) ([9c655c6](https://github.com/ngx-formly/ngx-formly/commit/9c655c6))
* **material:** add select all option to multiselect ([#1552](https://github.com/ngx-formly/ngx-formly/issues/1552)) ([144f5fa](https://github.com/ngx-formly/ngx-formly/commit/144f5fa))
* **material:** adds datepicker toggle positioning support ([#1560](https://github.com/ngx-formly/ngx-formly/issues/1560)) ([63698b3](https://github.com/ngx-formly/ngx-formly/commit/63698b3))



<a name="5.0.4"></a>
## [5.0.4](https://github.com/ngx-formly/ngx-formly/compare/v5.0.3...v5.0.4) (2019-04-17)


### Bug Fixes

* **core:** fallback null fields to empty array ([#1534](https://github.com/ngx-formly/ngx-formly/issues/1534)) ([3608925](https://github.com/ngx-formly/ngx-formly/commit/3608925)), closes [#1530](https://github.com/ngx-formly/ngx-formly/issues/1530)
* avoid using forRoot for UI ([#1537](https://github.com/ngx-formly/ngx-formly/issues/1537)) ([72a6b7f](https://github.com/ngx-formly/ngx-formly/commit/72a6b7f)), closes [#1535](https://github.com/ngx-formly/ngx-formly/issues/1535)
* **material:** adjust empty value for number/bool type ([#1538](https://github.com/ngx-formly/ngx-formly/issues/1538)) ([5916765](https://github.com/ngx-formly/ngx-formly/commit/5916765))
* **material:** take account of formFieldControl changes ([#1533](https://github.com/ngx-formly/ngx-formly/issues/1533)) ([aa5c645](https://github.com/ngx-formly/ngx-formly/commit/aa5c645)), closes [#1029](https://github.com/ngx-formly/ngx-formly/issues/1029)


### Reverts

* disable control when parent is disabled ([#1539](https://github.com/ngx-formly/ngx-formly/issues/1539)) ([9f033d4](https://github.com/ngx-formly/ngx-formly/commit/9f033d4))



<a name="5.0.3"></a>
## [5.0.3](https://github.com/ngx-formly/ngx-formly/compare/v5.0.2...v5.0.3) (2019-04-15)


### Bug Fixes

* **core:** disable control when parent is disabled ([#1529](https://github.com/ngx-formly/ngx-formly/issues/1529)) ([2434984](https://github.com/ngx-formly/ngx-formly/commit/2434984)), closes [#1528](https://github.com/ngx-formly/ngx-formly/issues/1528)



<a name="5.0.2"></a>
## [5.0.2](https://github.com/ngx-formly/ngx-formly/compare/v5.0.1...v5.0.2) (2019-04-08)


### Bug Fixes

* **material:** add errorStateMatcher to autocomplete example ([#1517](https://github.com/ngx-formly/ngx-formly/issues/1517)) ([4606db9](https://github.com/ngx-formly/ngx-formly/commit/4606db9))
* **material:** add FieldType set value ([#1515](https://github.com/ngx-formly/ngx-formly/issues/1515)) ([93268e4](https://github.com/ngx-formly/ngx-formly/commit/93268e4))
* **material:** add missing attrs to native-select ([#1514](https://github.com/ngx-formly/ngx-formly/issues/1514)) ([8200078](https://github.com/ngx-formly/ngx-formly/commit/8200078))



<a name="5.0.1"></a>
## [5.0.1](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0...v5.0.1) (2019-04-03)


### Bug Fixes

* **core:** improve performance for FieldArrayType ([#1511](https://github.com/ngx-formly/ngx-formly/issues/1511)) ([cef8b96](https://github.com/ngx-formly/ngx-formly/commit/cef8b96)), closes [#1489](https://github.com/ngx-formly/ngx-formly/issues/1489)


### Performance Improvements

* **core:** avoid mixin string and number for KeyPath ([dffe082](https://github.com/ngx-formly/ngx-formly/commit/dffe082))
* **core:** avoid recursive calls for assignModelValue ([63310d2](https://github.com/ngx-formly/ngx-formly/commit/63310d2))
* **core:** avoid using unnecessary rxjs operators ([#1499](https://github.com/ngx-formly/ngx-formly/issues/1499)) ([cc59fcf](https://github.com/ngx-formly/ngx-formly/commit/cc59fcf))
* **core:** check date type using instanceof ([2d108db](https://github.com/ngx-formly/ngx-formly/commit/2d108db))
* **core:** reduce regex calls for getKeyPath ([#1501](https://github.com/ngx-formly/ngx-formly/issues/1501)) ([9e78c04](https://github.com/ngx-formly/ngx-formly/commit/9e78c04))
* **core:** rely on push instead of spread operaror ([4c363b2](https://github.com/ngx-formly/ngx-formly/commit/4c363b2))
* **core:** skip fieldParentFormControl call when field has parent ([#1500](https://github.com/ngx-formly/ngx-formly/issues/1500)) ([f5de20b](https://github.com/ngx-formly/ngx-formly/commit/f5de20b))
* **core:** updateValidity only when validators/asyncValidator change ([#1504](https://github.com/ngx-formly/ngx-formly/issues/1504)) ([57a2087](https://github.com/ngx-formly/ngx-formly/commit/57a2087))
* **core:** use for-of instead of while for getFieldValue ([a9841fb](https://github.com/ngx-formly/ngx-formly/commit/a9841fb))



<a name="5.0.0"></a>
# [5.0.0](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-rc.12...v5.0.0) (2019-03-23)

To upgrade from 4.0 to 5.0 see [UPGRADE-5.0](./UPGRADE-5.0.md)

<a name="5.0.0-rc.12"></a>
# [5.0.0-rc.12](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-rc.11...v5.0.0-rc.12) (2019-03-17)


### Bug Fixes

* **material:** assign formly formField to MatDatepickerInput ([#1471](https://github.com/ngx-formly/ngx-formly/issues/1471)) ([c22b751](https://github.com/ngx-formly/ngx-formly/commit/c22b751))


### Features

* **core:** deep merge widget prop & add map callback ([#1467](https://github.com/ngx-formly/ngx-formly/issues/1467)) ([cdb33bb](https://github.com/ngx-formly/ngx-formly/commit/cdb33bb))



<a name="5.0.0-rc.11"></a>
# [5.0.0-rc.11](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-rc.10...v5.0.0-rc.11) (2019-03-07)


### Bug Fixes

* **core:** pass a valid key for nested json-schema prop ([#1462](https://github.com/ngx-formly/ngx-formly/issues/1462)) ([dabe153](https://github.com/ngx-formly/ngx-formly/commit/dabe153))


### Features

* **core:** allow enable immutable mode through NgModule config ([#1460](https://github.com/ngx-formly/ngx-formly/issues/1460)) ([07438b2](https://github.com/ngx-formly/ngx-formly/commit/07438b2))



<a name="5.0.0-rc.10"></a>
# [5.0.0-rc.10](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-rc.9...v5.0.0-rc.10) (2019-03-06)


### Bug Fixes

* **core:** avoid init model during addFormControl ([#1458](https://github.com/ngx-formly/ngx-formly/issues/1458)) ([2396d49](https://github.com/ngx-formly/ngx-formly/commit/2396d49)), closes [#1457](https://github.com/ngx-formly/ngx-formly/issues/1457)



<a name="5.0.0-rc.9"></a>
# [5.0.0-rc.9](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-rc.8...v5.0.0-rc.9) (2019-03-03)


### Bug Fixes

* **core:** ensure repeat form is in sync with the model val ([#1451](https://github.com/ngx-formly/ngx-formly/issues/1451)) ([77feb5b](https://github.com/ngx-formly/ngx-formly/commit/77feb5b)), closes [#1450](https://github.com/ngx-formly/ngx-formly/issues/1450)



<a name="5.0.0-rc.8"></a>
# [5.0.0-rc.8](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-rc.7...v5.0.0-rc.8) (2019-02-26)


### Bug Fixes

* **core:** avoid override hide field within fieldGroup ([#1444](https://github.com/ngx-formly/ngx-formly/issues/1444)) ([92057d4](https://github.com/ngx-formly/ngx-formly/commit/92057d4)), closes [#1259](https://github.com/ngx-formly/ngx-formly/issues/1259)



<a name="5.0.0-rc.7"></a>
# [5.0.0-rc.7](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-rc.6...v5.0.0-rc.7) (2019-02-22)


### Bug Fixes

* **core:** assign a valid value for nested key model ([#1438](https://github.com/ngx-formly/ngx-formly/issues/1438)) ([1ac2c39](https://github.com/ngx-formly/ngx-formly/commit/1ac2c39)), closes [#1437](https://github.com/ngx-formly/ngx-formly/issues/1437)
* **ionic:** user setFocus instead of native focus callback ([#1442](https://github.com/ngx-formly/ngx-formly/issues/1442)) ([309a9d6](https://github.com/ngx-formly/ngx-formly/commit/309a9d6)), closes [#1374](https://github.com/ngx-formly/ngx-formly/issues/1374)



<a name="5.0.0-rc.6"></a>
# [5.0.0-rc.6](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-rc.5...v5.0.0-rc.6) (2019-02-21)


### Bug Fixes

* **core:** fix memory leak when using immutable attr ([#1434](https://github.com/ngx-formly/ngx-formly/issues/1434)) ([0885836](https://github.com/ngx-formly/ngx-formly/commit/0885836))



<a name="5.0.0-rc.5"></a>
# [5.0.0-rc.5](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-rc.4...v5.0.0-rc.5) (2019-02-19)


### Bug Fixes

* **core:** manage field focus of multi formlyAttributes ([#1433](https://github.com/ngx-formly/ngx-formly/issues/1433)) ([bcae130](https://github.com/ngx-formly/ngx-formly/commit/bcae130)), closes [#1428](https://github.com/ngx-formly/ngx-formly/issues/1428)
* **core:** revert [#1427](https://github.com/ngx-formly/ngx-formly/issues/1427) in favor of immutable mode ([#1430](https://github.com/ngx-formly/ngx-formly/issues/1430)) ([#1431](https://github.com/ngx-formly/ngx-formly/issues/1431)) ([54dfcd4](https://github.com/ngx-formly/ngx-formly/commit/54dfcd4))


### Features

* **core:** add support for immutable mode ([#1430](https://github.com/ngx-formly/ngx-formly/issues/1430)) ([e6560c6](https://github.com/ngx-formly/ngx-formly/commit/e6560c6)), closes [#1429](https://github.com/ngx-formly/ngx-formly/issues/1429)



<a name="5.0.0-rc.4"></a>
# [5.0.0-rc.4](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-rc.3...v5.0.0-rc.4) (2019-02-18)


### Bug Fixes

* **core:** cleanup fields on destroy ([#1427](https://github.com/ngx-formly/ngx-formly/issues/1427)) ([b494515](https://github.com/ngx-formly/ngx-formly/commit/b494515)), closes [#1426](https://github.com/ngx-formly/ngx-formly/issues/1426)



<a name="5.0.0-rc.3"></a>
# [5.0.0-rc.3](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-rc.2...v5.0.0-rc.3) (2019-02-15)


### Bug Fixes

* **core:** display async validation message for OnPush CD ([#1419](https://github.com/ngx-formly/ngx-formly/issues/1419)) ([344b697](https://github.com/ngx-formly/ngx-formly/commit/344b697)), closes [#1417](https://github.com/ngx-formly/ngx-formly/issues/1417)
* **core:** improve managing focus with expressionProperties ([#1421](https://github.com/ngx-formly/ngx-formly/issues/1421)) ([405d8cc](https://github.com/ngx-formly/ngx-formly/commit/405d8cc)), closes [#1413](https://github.com/ngx-formly/ngx-formly/issues/1413)


### Features

* **core:** mark builder optional for FieldArrayType ([#1418](https://github.com/ngx-formly/ngx-formly/issues/1418)) ([692f84e](https://github.com/ngx-formly/ngx-formly/commit/692f84e))



<a name="5.0.0-rc.0"></a>
# [5.0.0-rc.0](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.24...v5.0.0-rc.0) (2019-02-07)

To upgrade from 4.0 to 5.0 see [UPGRADE-5.0](./UPGRADE-5.0.md)


<a name="5.0.0-beta.24"></a>
# [5.0.0-beta.24](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.23...v5.0.0-beta.24) (2019-02-03)


### Features

* **bootstrap:** add inline support for multicheckboxe and radio ([#1407](https://github.com/ngx-formly/ngx-formly/issues/1407)) ([31a5784](https://github.com/ngx-formly/ngx-formly/commit/31a5784)), closes [#1400](https://github.com/ngx-formly/ngx-formly/issues/1400)



<a name="5.0.0-beta.23"></a>
# [5.0.0-beta.23](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.22...v5.0.0-beta.23) (2019-01-20)


### Features

* **core:** export FORMLY_CONFIG ([#1392](https://github.com/ngx-formly/ngx-formly/issues/1392)) ([f793c59](https://github.com/ngx-formly/ngx-formly/commit/f793c59))



<a name="5.0.0-beta.22"></a>
# [5.0.0-beta.22](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.21...v5.0.0-beta.22) (2019-01-17)


### Bug Fixes

* **material:** add readonly and tabindex to number input ([#1383](https://github.com/ngx-formly/ngx-formly/issues/1383)) ([8c6fee7](https://github.com/ngx-formly/ngx-formly/commit/8c6fee7))
* **material:** remove duplicated readonly prop ([#1372](https://github.com/ngx-formly/ngx-formly/issues/1372)) ([34eccf5](https://github.com/ngx-formly/ngx-formly/commit/34eccf5))


### Features

* **bootstrap:** add addons to select ([#1381](https://github.com/ngx-formly/ngx-formly/issues/1381)) ([2479091](https://github.com/ngx-formly/ngx-formly/commit/2479091)), closes [#1380](https://github.com/ngx-formly/ngx-formly/issues/1380)
* **ionic:** emit int value for number input type ([008a50c](https://github.com/ngx-formly/ngx-formly/commit/008a50c))
* **kendo:** emit int value for number input type ([f53eaa5](https://github.com/ngx-formly/ngx-formly/commit/f53eaa5))
* **primeng:** emit int value for number input type ([a088477](https://github.com/ngx-formly/ngx-formly/commit/a088477))



<a name="5.0.0-beta.21"></a>
# [5.0.0-beta.21](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.20...v5.0.0-beta.21) (2018-12-28)


### Bug Fixes

* **core:** create new component instance when hostView is destroyed ([#1343](https://github.com/ngx-formly/ngx-formly/issues/1343)) ([f603676](https://github.com/ngx-formly/ngx-formly/commit/f603676))


### Features

* move defaultOptions to FieldType declaration ([#1345](https://github.com/ngx-formly/ngx-formly/issues/1345)) ([dbc9ae2](https://github.com/ngx-formly/ngx-formly/commit/dbc9ae2))



<a name="5.0.0-beta.20"></a>
# [5.0.0-beta.20](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.19...v5.0.0-beta.20) (2018-12-13)


### Bug Fixes

* **core:** add FormlyFormBuilder to child module ([#1335](https://github.com/ngx-formly/ngx-formly/issues/1335)) ([e662ac1](https://github.com/ngx-formly/ngx-formly/commit/e662ac1)), closes [#1334](https://github.com/ngx-formly/ngx-formly/issues/1334)
* **core:** avoid create field component twice ([#1340](https://github.com/ngx-formly/ngx-formly/issues/1340)) ([50ae25f](https://github.com/ngx-formly/ngx-formly/commit/50ae25f))



<a name="5.0.0-beta.19"></a>
# [5.0.0-beta.19](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.18...v5.0.0-beta.19) (2018-12-06)


### Bug Fixes

* **core:** ensure init options during buildForm ([#1333](https://github.com/ngx-formly/ngx-formly/issues/1333)) ([ee958c1](https://github.com/ngx-formly/ngx-formly/commit/ee958c1))


### Features

* **core:** deprecate manipulators in favor of extensions ([#1332](https://github.com/ngx-formly/ngx-formly/issues/1332)) ([d8ec692](https://github.com/ngx-formly/ngx-formly/commit/d8ec692))



<a name="5.0.0-beta.18"></a>
# [5.0.0-beta.18](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.17...v5.0.0-beta.18) (2018-12-03)


### Bug Fixes

* **core:** use Renderer2 instead of HostBinding ([7d1cc2c](https://github.com/ngx-formly/ngx-formly/commit/7d1cc2c))


### Features

* **material:** warn missing FieldType for a custom field type ([031f704](https://github.com/ngx-formly/ngx-formly/commit/031f704))



<a name="5.0.0-beta.17"></a>
# [5.0.0-beta.17](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.16...v5.0.0-beta.17) (2018-11-24)


### Bug Fixes

* **core:** force eval disabled expr as a boolean ([#1290](https://github.com/ngx-formly/ngx-formly/issues/1290)) ([11dfb5a](https://github.com/ngx-formly/ngx-formly/commit/11dfb5a))
* **demo:** fixed missing primeng theme ([#1289](https://github.com/ngx-formly/ngx-formly/issues/1289)) ([bf5a405](https://github.com/ngx-formly/ngx-formly/commit/bf5a405))


### Features

* allow customize required-marker style ([#1301](https://github.com/ngx-formly/ngx-formly/issues/1301)) ([fa1acad](https://github.com/ngx-formly/ngx-formly/commit/fa1acad)), closes [#1298](https://github.com/ngx-formly/ngx-formly/issues/1298)
* **core:** allow passing defaultOptions through FieldType ([#1313](https://github.com/ngx-formly/ngx-formly/issues/1313)) ([dea3b49](https://github.com/ngx-formly/ngx-formly/commit/dea3b49))
* **core:** improved typing for FieldType ([#1312](https://github.com/ngx-formly/ngx-formly/issues/1312)) ([b724e2b](https://github.com/ngx-formly/ngx-formly/commit/b724e2b))



<a name="5.0.0-beta.16"></a>
# [5.0.0-beta.16](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.15...v5.0.0-beta.16) (2018-11-13)


### Bug Fixes

* **material:** fallback to default tabindex value ([#1282](https://github.com/ngx-formly/ngx-formly/issues/1282)) ([588be37](https://github.com/ngx-formly/ngx-formly/commit/588be37)), closes [#1281](https://github.com/ngx-formly/ngx-formly/issues/1281)
* **material:** use readonly input instead of formly-attributes ([#1279](https://github.com/ngx-formly/ngx-formly/issues/1279)) ([5c1bce7](https://github.com/ngx-formly/ngx-formly/commit/5c1bce7))


### Features

* **material:** add native-select type ([#1288](https://github.com/ngx-formly/ngx-formly/issues/1288)) ([24bcac1](https://github.com/ngx-formly/ngx-formly/commit/24bcac1))
* **nativescript:** add checkbox and textarea types ([#1283](https://github.com/ngx-formly/ngx-formly/issues/1283)) ([77a5900](https://github.com/ngx-formly/ngx-formly/commit/77a5900))
* **nativescript:** add radio and select types ([#1287](https://github.com/ngx-formly/ngx-formly/issues/1287)) ([3cfedb8](https://github.com/ngx-formly/ngx-formly/commit/3cfedb8))



<a name="5.0.0-beta.15"></a>
# [5.0.0-beta.15](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.14...v5.0.0-beta.15) (2018-11-04)


### Bug Fixes

* **core:** ensure setting active injector in child module ([#1268](https://github.com/ngx-formly/ngx-formly/issues/1268)) ([84e7b71](https://github.com/ngx-formly/ngx-formly/commit/84e7b71)), closes [#1240](https://github.com/ngx-formly/ngx-formly/issues/1240)


### Features

* **core:** initial support OnPush CD ([#1267](https://github.com/ngx-formly/ngx-formly/issues/1267)) ([a874e09](https://github.com/ngx-formly/ngx-formly/commit/a874e09))


### Performance Improvements

* **core:** markForCheck only changed fields ([#1269](https://github.com/ngx-formly/ngx-formly/issues/1269)) ([44c25c9](https://github.com/ngx-formly/ngx-formly/commit/44c25c9))



<a name="5.0.0-beta.14"></a>
# [5.0.0-beta.14](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.13...v5.0.0-beta.14) (2018-11-03)


### Bug Fixes

* **core:** ensure validation error is displayed while enabling onpush CD ([#1266](https://github.com/ngx-formly/ngx-formly/issues/1266)) ([7984729](https://github.com/ngx-formly/ngx-formly/commit/7984729)), closes [#1262](https://github.com/ngx-formly/ngx-formly/issues/1262)
* **core:** ignore clone SafeHtmlImpl value ([#1257](https://github.com/ngx-formly/ngx-formly/issues/1257)) ([a7c018b](https://github.com/ngx-formly/ngx-formly/commit/a7c018b)), closes [#1254](https://github.com/ngx-formly/ngx-formly/issues/1254)
* **material:** fallback to field.type for custom FieldControlType ([#1261](https://github.com/ngx-formly/ngx-formly/issues/1261)) ([6a116f7](https://github.com/ngx-formly/ngx-formly/commit/6a116f7))
* **material:** set select aria-labelledby to avoid ExpressionCheck Error ([#1265](https://github.com/ngx-formly/ngx-formly/issues/1265)) ([41fae5c](https://github.com/ngx-formly/ngx-formly/commit/41fae5c)), closes [#1251](https://github.com/ngx-formly/ngx-formly/issues/1251)


### Features

* **ionic:** support textarea rows & cols options ([#1258](https://github.com/ngx-formly/ngx-formly/issues/1258)) ([61cd902](https://github.com/ngx-formly/ngx-formly/commit/61cd902)), closes [#1183](https://github.com/ngx-formly/ngx-formly/issues/1183)



<a name="5.0.0-beta.13"></a>
# [5.0.0-beta.13](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.12...v5.0.0-beta.13) (2018-10-25)


### Bug Fixes

* **core:** ignore cached expression value during buildForm ([#1252](https://github.com/ngx-formly/ngx-formly/issues/1252)) ([15995af](https://github.com/ngx-formly/ngx-formly/commit/15995af)), closes [#1250](https://github.com/ngx-formly/ngx-formly/issues/1250)
* **core:** take account of deprecated FormlyField inputs changes ([#1242](https://github.com/ngx-formly/ngx-formly/issues/1242)) ([3f22da8](https://github.com/ngx-formly/ngx-formly/commit/3f22da8)), closes [#1241](https://github.com/ngx-formly/ngx-formly/issues/1241)


### Features

* **core:** set peerDependency to angular >=7.0 ([#1247](https://github.com/ngx-formly/ngx-formly/issues/1247)) ([413be23](https://github.com/ngx-formly/ngx-formly/commit/413be23))



<a name="5.0.0-beta.12"></a>
# [5.0.0-beta.12](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.11...v5.0.0-beta.12) (2018-10-15)


### Features

* **core:** add form alias to the field object ([#1226](https://github.com/ngx-formly/ngx-formly/issues/1226)) ([053d72f](https://github.com/ngx-formly/ngx-formly/commit/053d72f))
* **core:** allow passing disabled prop for select options ([039a693](https://github.com/ngx-formly/ngx-formly/commit/039a693))



<a name="5.0.0-beta.11"></a>
# [5.0.0-beta.11](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.10...v5.0.0-beta.11) (2018-10-01)


### Bug Fixes

* **bootstrap:** take account of checked options for multicheckbox ([#1213](https://github.com/ngx-formly/ngx-formly/issues/1213)) ([7484599](https://github.com/ngx-formly/ngx-formly/commit/7484599)), closes [#1212](https://github.com/ngx-formly/ngx-formly/issues/1212)


### Features

* allow passing array value for multicheckbox ([#1214](https://github.com/ngx-formly/ngx-formly/issues/1214)) ([609eb39](https://github.com/ngx-formly/ngx-formly/commit/609eb39))



<a name="5.0.0-beta.10"></a>
# [5.0.0-beta.10](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.9...v5.0.0-beta.10) (2018-09-29)


### Features

* allow passing observable for multicheckbox ([#1209](https://github.com/ngx-formly/ngx-formly/issues/1209)) ([d370959](https://github.com/ngx-formly/ngx-formly/commit/d370959))
* **core:** deprecated `createControl` method in favor of `prePopulate` ([#1210](https://github.com/ngx-formly/ngx-formly/issues/1210)) ([86ee2b0](https://github.com/ngx-formly/ngx-formly/commit/86ee2b0))



<a name="5.0.0-beta.9"></a>
# [5.0.0-beta.9](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.8...v5.0.0-beta.9) (2018-09-23)


### Bug Fixes

* **bootstrap:** get correct radio value through queryselector ([#1190](https://github.com/ngx-formly/ngx-formly/issues/1190)) ([a673ba7](https://github.com/ngx-formly/ngx-formly/commit/a673ba7)), closes [#1187](https://github.com/ngx-formly/ngx-formly/issues/1187)


### Features

* **bootstrap:** use ngValue for option with 'null' for placeholder ([#1182](https://github.com/ngx-formly/ngx-formly/issues/1182)) ([d10a62b](https://github.com/ngx-formly/ngx-formly/commit/d10a62b)), closes [#1169](https://github.com/ngx-formly/ngx-formly/issues/1169)
* **core:** deprecated `lifecycle` option in favor of 'hooks' ([#1192](https://github.com/ngx-formly/ngx-formly/issues/1192)) ([891532b](https://github.com/ngx-formly/ngx-formly/commit/891532b))



<a name="5.0.0-beta.8"></a>
# [5.0.0-beta.8](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.7...v5.0.0-beta.8) (2018-09-12)


### Bug Fixes

* **core:** pass field props to lifeCycleHooks ([#1174](https://github.com/ngx-formly/ngx-formly/issues/1174)) ([f944bdb](https://github.com/ngx-formly/ngx-formly/commit/f944bdb))
* **material:** avoid define hidden prop in field templateOptions ([#1175](https://github.com/ngx-formly/ngx-formly/issues/1175)) ([c8a3e37](https://github.com/ngx-formly/ngx-formly/commit/c8a3e37))



<a name="5.0.0-beta.7"></a>
# [5.0.0-beta.7](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.6...v5.0.0-beta.7) (2018-09-12)


### Bug Fixes

* **material:** make sure input type number emits the correct value ([#1172](https://github.com/ngx-formly/ngx-formly/issues/1172)) ([e2fbee4](https://github.com/ngx-formly/ngx-formly/commit/e2fbee4))


### Features

* **core:** deprecate passing options and form input to FormlyField ([#1173](https://github.com/ngx-formly/ngx-formly/issues/1173)) ([724f594](https://github.com/ngx-formly/ngx-formly/commit/724f594))



<a name="5.0.0-beta.6"></a>
# [5.0.0-beta.6](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.5...v5.0.0-beta.6) (2018-09-06)


### Bug Fixes

* **core:** move init field validation to onPopulate hook ([#1164](https://github.com/ngx-formly/ngx-formly/issues/1164)) ([cc278b5](https://github.com/ngx-formly/ngx-formly/commit/cc278b5))


### Features

* **core:** set peerDependency to angular >=6.1 ([#1165](https://github.com/ngx-formly/ngx-formly/issues/1165)) ([67d4509](https://github.com/ngx-formly/ngx-formly/commit/67d4509))


### BREAKING CHANGES

* **core:** The library is now using Angular 6.1 and Typescript 2.9.2



<a name="5.0.0-beta.5"></a>
# [5.0.0-beta.5](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.4...v5.0.0-beta.5) (2018-08-31)


### Bug Fixes

* **core:** set enumerable to false for hidden props ([#1159](https://github.com/ngx-formly/ngx-formly/issues/1159)) ([5e9942f](https://github.com/ngx-formly/ngx-formly/commit/5e9942f)), closes [#1158](https://github.com/ngx-formly/ngx-formly/issues/1158)


### Features

* **core:** add core extension ([9ed88ae](https://github.com/ngx-formly/ngx-formly/commit/9ed88ae))
* **core:** add FieldForm extension ([b87f7fe](https://github.com/ngx-formly/ngx-formly/commit/b87f7fe))
* **core:** add FieldValidation extension ([21312bf](https://github.com/ngx-formly/ngx-formly/commit/21312bf))
* **core:** delegate field lifecycle to its component ([fcccc95](https://github.com/ngx-formly/ngx-formly/commit/fcccc95))
* **core:** deprecate fieldTransform in favor of custom extension ([3d50d96](https://github.com/ngx-formly/ngx-formly/commit/3d50d96))
* **core:** pass root field in extension hooks ([#1153](https://github.com/ngx-formly/ngx-formly/issues/1153)) ([c16c007](https://github.com/ngx-formly/ngx-formly/commit/c16c007))



<a name="5.0.0-beta.4"></a>
# [5.0.0-beta.4](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.3...v5.0.0-beta.4) (2018-08-27)


### Bug Fixes

* **bootstrap:** rely on control value for indeterminate checkbox state ([ad50e11](https://github.com/ngx-formly/ngx-formly/commit/ad50e11)), closes [#1143](https://github.com/ngx-formly/ngx-formly/issues/1143)


### Features

* **core:** move template render into separate field-type ([dccf8e2](https://github.com/ngx-formly/ngx-formly/commit/dccf8e2))



<a name="5.0.0-beta.3"></a>
# [5.0.0-beta.3](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.2...v5.0.0-beta.3) (2018-08-19)


### Bug Fixes

* **core:** hide internal component from public interface ([1f7404b](https://github.com/ngx-formly/ngx-formly/commit/1f7404b))
* **kendo:** use KENDO prefix in config name ([#1128](https://github.com/ngx-formly/ngx-formly/issues/1128)) ([7b6511a](https://github.com/ngx-formly/ngx-formly/commit/7b6511a))
* **material:** add missing id for toggle, slider and datepicker ([4569e86](https://github.com/ngx-formly/ngx-formly/commit/4569e86))


### Features

* **core:** take account of templateOptions attributes changes ([39bd41c](https://github.com/ngx-formly/ngx-formly/commit/39bd41c)), closes [#1132](https://github.com/ngx-formly/ngx-formly/issues/1132)
* **ionic:** extended v4 support ([952bca6](https://github.com/ngx-formly/ngx-formly/commit/952bca6))



<a name="5.0.0-beta.2"></a>
# [5.0.0-beta.2](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.1...v5.0.0-beta.2) (2018-08-11)


### Bug Fixes

* **core:** page flicker on fieldArray changes ([#1110](https://github.com/ngx-formly/ngx-formly/issues/1110)) ([544e25d](https://github.com/ngx-formly/ngx-formly/commit/544e25d))


### Features

* fieldArray make key optional + allow passing FormGroup ([#1114](https://github.com/ngx-formly/ngx-formly/issues/1114)) ([a6650bd](https://github.com/ngx-formly/ngx-formly/commit/a6650bd))
* take account of defaultValue for NestedForm ([#1115](https://github.com/ngx-formly/ngx-formly/issues/1115)) ([71ffe69](https://github.com/ngx-formly/ngx-formly/commit/71ffe69))
* **core:** allow modify field during build-form ([#1118](https://github.com/ngx-formly/ngx-formly/issues/1118)) ([ec9606f](https://github.com/ngx-formly/ngx-formly/commit/ec9606f))
* **core:** introduce field-expression extension ([#1119](https://github.com/ngx-formly/ngx-formly/issues/1119)) ([a18c7be](https://github.com/ngx-formly/ngx-formly/commit/a18c7be))
* **core:** rename Field to FieldType ([#1111](https://github.com/ngx-formly/ngx-formly/issues/1111)) ([0eebe96](https://github.com/ngx-formly/ngx-formly/commit/0eebe96))
* **core:** update extension config ([#1120](https://github.com/ngx-formly/ngx-formly/issues/1120)) ([5c93f5a](https://github.com/ngx-formly/ngx-formly/commit/5c93f5a))



<a name="5.0.0-beta.1"></a>
# [5.0.0-beta.1](https://github.com/ngx-formly/ngx-formly/compare/v5.0.0-beta.0...v5.0.0-beta.1) (2018-08-08)


### Bug Fixes

* **core:** init fieldArray during assignModelToFields ([#1105](https://github.com/ngx-formly/ngx-formly/issues/1105)) ([cd2e92b](https://github.com/ngx-formly/ngx-formly/commit/cd2e92b))


### Features

* **bootstrap:** add customSelect option to select type ([#1107](https://github.com/ngx-formly/ngx-formly/issues/1107)) ([83e186c](https://github.com/ngx-formly/ngx-formly/commit/83e186c)), closes [#1100](https://github.com/ngx-formly/ngx-formly/issues/1100)
* **core:** deprecate passing 'model' input to FormlyField ([#1093](https://github.com/ngx-formly/ngx-formly/issues/1093)) ([0007cf9](https://github.com/ngx-formly/ngx-formly/commit/0007cf9))
* **core:** rerender field type on change ([#1106](https://github.com/ngx-formly/ngx-formly/issues/1106)) ([2f362d1](https://github.com/ngx-formly/ngx-formly/commit/2f362d1)), closes [#1091](https://github.com/ngx-formly/ngx-formly/issues/1091)
* **ionic:** allow customize label position ([#1096](https://github.com/ngx-formly/ngx-formly/issues/1096)) ([6a0db60](https://github.com/ngx-formly/ngx-formly/commit/6a0db60)), closes [#1092](https://github.com/ngx-formly/ngx-formly/issues/1092)



<a name="5.0.0-beta.0"></a>
# [5.0.0-beta.0](https://github.com/ngx-formly/ngx-formly/compare/v4.7.2...v5.0.0-beta.0) (2018-08-05)

To upgrade from 4.0 to 5.0 see [UPGRADE-5.0](./UPGRADE-5.0.md)

### Bug Fixes

* **core:** allow false value for legacy select-option ([5e48376](https://github.com/ngx-formly/ngx-formly/commit/5e48376))
* **core:** apply init fields type for fieldArray ([1832532](https://github.com/ngx-formly/ngx-formly/commit/1832532))
* **core:** ensure init fieldArray even if fieldGroup is not set ([b815e91](https://github.com/ngx-formly/ngx-formly/commit/b815e91))
* **core:** restore FormlyFormBuilder & FormlyConfig to forRoot module ([a3b26ca](https://github.com/ngx-formly/ngx-formly/commit/a3b26ca))
* **core:** update formcontrol validators when fields change ([63d325b](https://github.com/ngx-formly/ngx-formly/commit/63d325b)), closes [#1059](https://github.com/ngx-formly/ngx-formly/issues/1059)
* **demo:** fixed material autocomplete stackblitz example ([33f6994](https://github.com/ngx-formly/ngx-formly/commit/33f6994)), closes [#1062](https://github.com/ngx-formly/ngx-formly/issues/1062)


### Features

* **material:** move multicheckbox into a separate module ([fa49c0a](https://github.com/ngx-formly/ngx-formly/commit/fa49c0a))
* add nativescript support ([5898186](https://github.com/ngx-formly/ngx-formly/commit/5898186))
* **bootstrap:** introduce form-field wrapper ([d73c382](https://github.com/ngx-formly/ngx-formly/commit/d73c382))
* **bootstrap:** remove bootstrap v3 support ([450882d](https://github.com/ngx-formly/ngx-formly/commit/450882d)), closes [#679](https://github.com/ngx-formly/ngx-formly/issues/679)
* **bootstrap:** remove deprecated wrappers ([fabb373](https://github.com/ngx-formly/ngx-formly/commit/fabb373))
* **core:** add access to the parent field from children ([48a70d7](https://github.com/ngx-formly/ngx-formly/commit/48a70d7)), closes [#764](https://github.com/ngx-formly/ngx-formly/issues/764)
* **core:** add reset action in FieldArrayType ([db30fc3](https://github.com/ngx-formly/ngx-formly/commit/db30fc3)), closes [#1076](https://github.com/ngx-formly/ngx-formly/issues/1076)
* **core:** allow passing nested key in fieldGroup ([d90ecb8](https://github.com/ngx-formly/ngx-formly/commit/d90ecb8))
* **core:** allow passing observable in expressionProperties ([258d103](https://github.com/ngx-formly/ngx-formly/commit/258d103)), closes [#1031](https://github.com/ngx-formly/ngx-formly/issues/1031)
* **core:** apply disabled status to fieldGroup items ([6f503b9](https://github.com/ngx-formly/ngx-formly/commit/6f503b9)), closes [#844](https://github.com/ngx-formly/ngx-formly/issues/844)
* **core:** initial work for JSON Schema implementation ([b2767f4](https://github.com/ngx-formly/ngx-formly/commit/b2767f4)), closes [#1056](https://github.com/ngx-formly/ngx-formly/issues/1056)
* **core:** move formlySelectOptions pipe to core ([512caf7](https://github.com/ngx-formly/ngx-formly/commit/512caf7))
* **core:** remove deprecated fieldForm input in FormlyValidationMessage ([fe7bda3](https://github.com/ngx-formly/ngx-formly/commit/fe7bda3))
* **core:** remove lifecycle hooks in FieldType ([c431a14](https://github.com/ngx-formly/ngx-formly/commit/c431a14))
* **core:** support attr binding in formlyAttributes ([4fa306f](https://github.com/ngx-formly/ngx-formly/commit/4fa306f)), closes [#1066](https://github.com/ngx-formly/ngx-formly/issues/1066)
* **core:** use the new providedIn with better lazyload support ([4325e40](https://github.com/ngx-formly/ngx-formly/commit/4325e40))
* **material:** move textarea into a separate module ([6bb9e09](https://github.com/ngx-formly/ngx-formly/commit/6bb9e09))
* **schematics:** add nativescript ([91d42df](https://github.com/ngx-formly/ngx-formly/commit/91d42df))
* allow passing observable for radio options ([10ae8af](https://github.com/ngx-formly/ngx-formly/commit/10ae8af))
* migrate from ionic-angular to [@ionic](https://github.com/ionic)/angular ([0b48dca](https://github.com/ngx-formly/ngx-formly/commit/0b48dca))


### BREAKING CHANGES

* see [UPGRADE-5.0](./UPGRADE-5.0.md)



<a name="4.7.2"></a>
## [4.7.2](https://github.com/ngx-formly/ngx-formly/compare/v4.7.1...v4.7.2) (2018-08-07)


### Bug Fixes

* **bootstrap:** ensure using angular multi-select selector ([5bc50c8](https://github.com/ngx-formly/ngx-formly/commit/5bc50c8)), closes [#1094](https://github.com/ngx-formly/ngx-formly/issues/1094)



<a name="4.7.1"></a>
## [4.7.1](https://github.com/ngx-formly/ngx-formly/compare/v4.7.0...v4.7.1) (2018-08-01)


### Bug Fixes

* **core:** avoid setting wrapper while init type-config ([0371180](https://github.com/ngx-formly/ngx-formly/commit/0371180))



<a name="4.7.0"></a>
# [4.7.0](https://github.com/ngx-formly/ngx-formly/compare/v4.6.6...v4.7.0) (2018-08-01)


### Features

* **bootstrap:** deprecate all wrappers in favor of `form-field` ([03c7e4b](https://github.com/ngx-formly/ngx-formly/commit/03c7e4b))
* **bootstrap:** introduce form-field wrapper ([8a276fb](https://github.com/ngx-formly/ngx-formly/commit/8a276fb))



<a name="4.6.6"></a>
## [4.6.6](https://github.com/ngx-formly/ngx-formly/compare/v4.6.5...v4.6.6) (2018-07-20)

* **core:** Revert "perf(core): check expression change only when expression is set"

<a name="4.6.5"></a>
## [4.6.5](https://github.com/ngx-formly/ngx-formly/compare/v4.6.4...v4.6.5) (2018-07-18)


### Bug Fixes

* **core:** avoid merging array in reverseDeepMerge ([1ab4e11](https://github.com/ngx-formly/ngx-formly/commit/1ab4e11))
* **core:** init fields options before assignModelToFields ([9a322e6](https://github.com/ngx-formly/ngx-formly/commit/9a322e6))



<a name="4.6.4"></a>
## [4.6.4](https://github.com/ngx-formly/ngx-formly/compare/v4.6.3...v4.6.4) (2018-07-12)


### Performance Improvements

* **core:** check expression change only when expression is set ([f30ac9a](https://github.com/ngx-formly/ngx-formly/commit/f30ac9a))



<a name="4.6.3"></a>
## [4.6.3](https://github.com/ngx-formly/ngx-formly/compare/v4.6.2...v4.6.3) (2018-06-28)


### Bug Fixes

* **material:** ensure focus field elm on container click ([b5f195b](https://github.com/ngx-formly/ngx-formly/commit/b5f195b))



<a name="4.6.2"></a>
## [4.6.2](https://github.com/ngx-formly/ngx-formly/compare/v4.6.1...v4.6.2) (2018-06-27)


### Bug Fixes

* **core:** remove passing model value to FormGroup ([#1021](https://github.com/ngx-formly/ngx-formly/issues/1021)) ([f0f7e2c](https://github.com/ngx-formly/ngx-formly/commit/f0f7e2c))



<a name="4.6.1"></a>
## [4.6.1](https://github.com/ngx-formly/ngx-formly/compare/v4.6.0...v4.6.1) (2018-06-27)


### Bug Fixes

* **core:** ensure passing a valid model for FormGroup instance ([f512ebb](https://github.com/ngx-formly/ngx-formly/commit/f512ebb)), closes [#1019](https://github.com/ngx-formly/ngx-formly/issues/1019)



<a name="4.6.0"></a>
# [4.6.0](https://github.com/ngx-formly/ngx-formly/compare/v4.5.0...v4.6.0) (2018-06-27)


### Features

* **bootstrap:** allow passing function for labelProp and valueProp ([9a658a4](https://github.com/ngx-formly/ngx-formly/commit/9a658a4))
* **material:** allow passing function for labelProp and valueProp ([667ac50](https://github.com/ngx-formly/ngx-formly/commit/667ac50)), closes [#982](https://github.com/ngx-formly/ngx-formly/issues/982)
* **material:** support compareWith input for select type ([2f17694](https://github.com/ngx-formly/ngx-formly/commit/2f17694)), closes [#982](https://github.com/ngx-formly/ngx-formly/issues/982)



<a name="4.5.0"></a>
# [4.5.0](https://github.com/ngx-formly/ngx-formly/compare/v4.4.6...v4.5.0) (2018-06-21)


### Features

* **core:** allow specify the target of a validation error ([d2105f7](https://github.com/ngx-formly/ngx-formly/commit/d2105f7)), closes [#1007](https://github.com/ngx-formly/ngx-formly/issues/1007)



<a name="4.4.6"></a>
## [4.4.6](https://github.com/ngx-formly/ngx-formly/compare/v4.4.5...v4.4.6) (2018-06-18)


### Bug Fixes

* **bootstrap:** allow disabling the default templateManipulator wrappers ([6a82e8b](https://github.com/ngx-formly/ngx-formly/commit/6a82e8b)), closes [#1003](https://github.com/ngx-formly/ngx-formly/issues/1003)



<a name="4.4.5"></a>
## [4.4.5](https://github.com/ngx-formly/ngx-formly/compare/v4.4.4...v4.4.5) (2018-06-18)


### Bug Fixes

* **core:** avoid duplicate templateManipulator wrapper during rebuild ([291d214](https://github.com/ngx-formly/ngx-formly/commit/291d214)), closes [#997](https://github.com/ngx-formly/ngx-formly/issues/997)



<a name="4.4.4"></a>
## [4.4.4](https://github.com/ngx-formly/ngx-formly/compare/v4.4.3...v4.4.4) (2018-06-07)


### Bug Fixes

* **core:** avoid passing a number path when handling hideExpression ([edabd82](https://github.com/ngx-formly/ngx-formly/commit/edabd82)), closes [#981](https://github.com/ngx-formly/ngx-formly/issues/981)


### Features

* **core:** add schematics ([9855ecb](https://github.com/ngx-formly/ngx-formly/commit/9855ecb))



<a name="4.4.3"></a>
## [4.4.3](https://github.com/ngx-formly/ngx-formly/compare/v4.4.2...v4.4.3) (2018-06-06)


### Bug Fixes

* **core:** update field model when assigning a new model ([727e7d5](https://github.com/ngx-formly/ngx-formly/commit/727e7d5)), closes [#975](https://github.com/ngx-formly/ngx-formly/issues/975)



<a name="4.4.2"></a>
## [4.4.2](https://github.com/ngx-formly/ngx-formly/compare/v4.4.1...v4.4.2) (2018-06-02)


### Bug Fixes

* **material:** recalculate the gap size after displaying field ([58c3fe8](https://github.com/ngx-formly/ngx-formly/commit/58c3fe8))



<a name="4.4.1"></a>
## [4.4.1](https://github.com/ngx-formly/ngx-formly/compare/v4.4.0...v4.4.1) (2018-06-01)


### Bug Fixes

* **core:** ensure tracking model change after reseting model ([840661d](https://github.com/ngx-formly/ngx-formly/commit/840661d)), closes [#969](https://github.com/ngx-formly/ngx-formly/issues/969)



<a name="4.4.0"></a>
# [4.4.0](https://github.com/ngx-formly/ngx-formly/compare/v4.3.0...v4.4.0) (2018-05-30)


### Features

* **material:** update datepicker to support min max ([1e7d92c](https://github.com/ngx-formly/ngx-formly/commit/1e7d92c))



<a name="4.3.0"></a>
# [4.3.0](https://github.com/ngx-formly/ngx-formly/compare/v4.2.0...v4.3.0) (2018-05-25)


### Features

* **material:** move types into separate entry points ([32671b7](https://github.com/ngx-formly/ngx-formly/commit/32671b7))



<a name="4.2.0"></a>
# [4.2.0](https://github.com/ngx-formly/ngx-formly/compare/v4.1.0...v4.2.0) (2018-05-21)


### Features

* **core:** add `updateOn` to `modelOptions` ([2f9f3a3](https://github.com/ngx-formly/ngx-formly/commit/2f9f3a3))
* **material:** allow setting custom appearance and color ([69b3ae7](https://github.com/ngx-formly/ngx-formly/commit/69b3ae7))



<a name="4.1.0"></a>
# [4.1.0](https://github.com/ngx-formly/ngx-formly/compare/v4.0.3...v4.1.0) (2018-05-18)


### Features

* add grouped select support when binding observables ([0f903c7](https://github.com/ngx-formly/ngx-formly/commit/0f903c7))



<a name="4.0.3"></a>
## [4.0.3](https://github.com/ngx-formly/ngx-formly/compare/v4.0.2...v4.0.3) (2018-05-15)


### Bug Fixes

* **core:** export FormlyTemplateOptions ([7953c1d](https://github.com/ngx-formly/ngx-formly/commit/7953c1d)), closes [#950](https://github.com/ngx-formly/ngx-formly/issues/950)



<a name="4.0.2"></a>
## [4.0.2](https://github.com/ngx-formly/ngx-formly/compare/v4.0.1...v4.0.2) (2018-05-13)


### Bug Fixes

* **core:** create field component before calling onInit lifecycle ([b3923f2](https://github.com/ngx-formly/ngx-formly/commit/b3923f2))



<a name="4.0.1"></a>
## [4.0.1](https://github.com/ngx-formly/ngx-formly/compare/v4.0.0...v4.0.1) (2018-05-09)


### Bug Fixes

* **core:** keep Observable value in clone ([bcb4bb4](https://github.com/ngx-formly/ngx-formly/commit/bcb4bb4))



<a name="4.0.0"></a>
# [4.0.0](https://github.com/ngx-formly/ngx-formly/compare/v3.1.0...v4.0.0) (2018-05-06)


### Features

* add angular & rxjs 6.0 support ([00587d0](https://github.com/ngx-formly/ngx-formly/commit/00587d0))



<a name="3.1.0"></a>
# [3.1.0](https://github.com/ngx-formly/ngx-formly/compare/v3.0.3...v3.1.0) (2018-05-06)


### Bug Fixes

* **core:** ensure using a valid formcontrol in FieldArrayType:add ([90d7cf7](https://github.com/ngx-formly/ngx-formly/commit/90d7cf7))



<a name="3.0.3"></a>
## [3.0.3](https://github.com/ngx-formly/ngx-formly/compare/v3.0.2...v3.0.3) (2018-05-04)


### Bug Fixes

* **core:** move building pre/post wrapper into FormBuilder ([#938](https://github.com/ngx-formly/ngx-formly/issues/938)) ([711e418](https://github.com/ngx-formly/ngx-formly/commit/711e418)), closes [#925](https://github.com/ngx-formly/ngx-formly/issues/925)
* **material:** avoid using deprecated align input for checkbox ([#937](https://github.com/ngx-formly/ngx-formly/issues/937)) ([6ab6109](https://github.com/ngx-formly/ngx-formly/commit/6ab6109))



<a name="3.0.2"></a>
## [3.0.2](https://github.com/ngx-formly/ngx-formly/compare/v3.0.1...v3.0.2) (2018-05-03)


### Bug Fixes

* **core:** ensure parsers is working again ([#933](https://github.com/ngx-formly/ngx-formly/issues/933)) ([3a3e478](https://github.com/ngx-formly/ngx-formly/commit/3a3e478))



<a name="3.0.1"></a>
## [3.0.1](https://github.com/ngx-formly/ngx-formly/compare/v3.0.0...v3.0.1) (2018-05-02)


### Bug Fixes

* **core:** allow using validation with custom validator ([#928](https://github.com/ngx-formly/ngx-formly/issues/928)) ([116c6ec](https://github.com/ngx-formly/ngx-formly/commit/116c6ec)), closes [#926](https://github.com/ngx-formly/ngx-formly/issues/926)



<a name="3.0.0"></a>
# [3.0.0](https://github.com/ngx-formly/ngx-formly/compare/v3.0.0-alpha.2...v3.0.0) (2018-04-28)


### Features

* **core:** deprecate passing 'fieldForm' in formly-validation-message ([bfd014e](https://github.com/ngx-formly/ngx-formly/commit/bfd014e))



<a name="3.0.0-alpha.2"></a>
# [3.0.0-alpha.2](https://github.com/ngx-formly/ngx-formly/compare/v2.1.1...v3.0.0-alpha.2) (2018-04-26)

### Features

* **core:** allow access to the model from the field ([b5034f2](https://github.com/ngx-formly/ngx-formly/commit/b5034f2))
* **core:** move createControl FieldArrayType to core ([883a63c](https://github.com/ngx-formly/ngx-formly/commit/883a63c)), closes [#909](https://github.com/ngx-formly/ngx-formly/issues/909)


### BREAKING CHANGES

* **core:** createControl in FieldArrayType has been removed

<a name="3.0.0-alpha.1"></a>
# [3.0.0-alpha.1](https://github.com/ngx-formly/ngx-formly/compare/v3.0.0-alpha.0...v3.0.0-alpha.1) (2018-04-23)


### Bug Fixes

* **material:** use default entryFile ([9032911](https://github.com/ngx-formly/ngx-formly/commit/9032911))


### Features

* **core:** remove deprecated 'field.' path in `expressionProperties` ([b23e546](https://github.com/ngx-formly/ngx-formly/commit/b23e546))
* **core:** remove passing formControl for formlyAttributes events ([4d4f894](https://github.com/ngx-formly/ngx-formly/commit/4d4f894))
* **material:** remove deprecated floatPlaceholder ([3a57aca](https://github.com/ngx-formly/ngx-formly/commit/3a57aca))
* **material:** remove deprecated focusMonitor method ([8c09639](https://github.com/ngx-formly/ngx-formly/commit/8c09639))


### BREAKING CHANGES

* **core:** Passing `formControl` as a second argument for (focus, blur, keyup, keydown, click, change, keypress) events is removed rely on `field.formControl` instead.

  Before:
    ```ts
    keypress: (field, formControl) => { console.log(formControl.value); },
    ```

  After:
    ```ts
    keypress: (field, event) => { console.log(field.formControl.value); },
    ```

* **core:** Using `field.prop` path in `expressionProperties` is removed, use `prop` instead.

  Before:
    ```ts
    expressionProperties = {
      'field.className': ...
    }
    ```

  After:
    ```ts
    expressionProperties = {
      'className': ...
    }
    ```

* **material:** FormlyWrapperFormField::focusMonitor is removed
* **material:** the deprecated `floatPlaceholder` option is replaced by `floatLabel`

  Before:
    ```ts
    templateOptions: {
      floatPlaceholder: ...
    }
    ```

  After:
    ```ts
    templateOptions: {
      floatLabel: ...
    }
    ```

<a name="3.0.0-alpha.0"></a>
# [3.0.0-alpha.0](https://github.com/ngx-formly/ngx-formly/compare/v2.1.1...v3.0.0-alpha.0) (2018-04-21)


### Features

* **core:** move managing lifeCycle hooks to `formly-field` component ([#872](https://github.com/ngx-formly/ngx-formly/issues/872)) ([40a6e6c](https://github.com/ngx-formly/ngx-formly/commit/40a6e6c)), closes [#643](https://github.com/ngx-formly/ngx-formly/issues/643)
* **core:** remove `formControl` input in FormlyAttributes ([#862](https://github.com/ngx-formly/ngx-formly/issues/862)) ([5c41bdc](https://github.com/ngx-formly/ngx-formly/commit/5c41bdc)), closes [#642](https://github.com/ngx-formly/ngx-formly/issues/642)
* **core:** use rxjs lettable operators. ([#857](https://github.com/ngx-formly/ngx-formly/issues/857)) ([a2e79bd](https://github.com/ngx-formly/ngx-formly/commit/a2e79bd))
* **ionic:** initial work for ui-ionic support ([#659](https://github.com/ngx-formly/ngx-formly/issues/659)) ([31d732b](https://github.com/ngx-formly/ngx-formly/commit/31d732b))
* initial work for kendo support ([#897](https://github.com/ngx-formly/ngx-formly/issues/897)) ([df6551d](https://github.com/ngx-formly/ngx-formly/commit/df6551d)), closes [#599](https://github.com/ngx-formly/ngx-formly/issues/599)
* initial work for primeng support ([#887](https://github.com/ngx-formly/ngx-formly/issues/887)) ([40ca63f](https://github.com/ngx-formly/ngx-formly/commit/40ca63f))
* **material:** add auto-Complete type example ([273447b](https://github.com/ngx-formly/ngx-formly/commit/273447b)), closes [#615](https://github.com/ngx-formly/ngx-formly/issues/615)
* **material:** add slider type ([70019ca](https://github.com/ngx-formly/ngx-formly/commit/70019ca))
* **material:** add toggle type ([7a39efc](https://github.com/ngx-formly/ngx-formly/commit/7a39efc))
* **material:** implement DatePicker type ([#873](https://github.com/ngx-formly/ngx-formly/issues/873)) ([b5b5c18](https://github.com/ngx-formly/ngx-formly/commit/b5b5c18)), closes [#614](https://github.com/ngx-formly/ngx-formly/issues/614)


### BREAKING CHANGES

* **core:** `formControl` has been removed in `[formlyAttributes]` directive.
* **core:** droped Angular 4 support + rxjs version should >= 5.5.8



<a name="2.1.1"></a>
## [2.1.1](https://github.com/ngx-formly/ngx-formly/compare/v2.1.0...v2.1.1) (2018-04-21)



<a name="2.1.0"></a>
# [2.1.0](https://github.com/ngx-formly/ngx-formly/compare/v2.0.1...v2.1.0) (2018-04-21)


### Features

* **core:** pass field instance into ValidatorOption callback ([#898](https://github.com/ngx-formly/ngx-formly/issues/898)) ([0233d41](https://github.com/ngx-formly/ngx-formly/commit/0233d41))



<a name="2.0.1"></a>
## [2.0.1](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0...v2.0.1) (2018-04-18)


### Bug Fixes

* **core:** do not force using FormGroup when FieldArray is set. ([#894](https://github.com/ngx-formly/ngx-formly/issues/894)) ([cb16156](https://github.com/ngx-formly/ngx-formly/commit/cb16156)), closes [#890](https://github.com/ngx-formly/ngx-formly/issues/890)



<a name="2.0.0"></a>
# [2.0.0](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.55...v2.0.0) (2018-04-15)

To upgrade from ng-formly to @ngx-formly/core see [UPGRADE-2.0](./UPGRADE-2.0.md)

<a name="2.0.0-rc.55"></a>
# [2.0.0-rc.55](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.54...v2.0.0-rc.55) (2018-04-11)


### Bug Fixes

* **bootstrap:** apply border radius for input when using addons ([#882](https://github.com/ngx-formly/ngx-formly/issues/882)) ([cc3b168](https://github.com/ngx-formly/ngx-formly/commit/cc3b168)), closes [#656](https://github.com/ngx-formly/ngx-formly/issues/656)
* **core:** take account of hidden fields when reseting model. ([#883](https://github.com/ngx-formly/ngx-formly/issues/883)) ([2eeae7a](https://github.com/ngx-formly/ngx-formly/commit/2eeae7a)), closes [#881](https://github.com/ngx-formly/ngx-formly/issues/881)
* **core:** use `Field` instead `FormlyFieldConfig` in showError ([#878](https://github.com/ngx-formly/ngx-formly/issues/878)) ([f84252e](https://github.com/ngx-formly/ngx-formly/commit/f84252e)), closes [#877](https://github.com/ngx-formly/ngx-formly/issues/877)



<a name="2.0.0-rc.54"></a>
# [2.0.0-rc.54](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.53...v2.0.0-rc.54) (2018-04-07)


### Features

* **core:** pass event instead of formControl to FormlyAttributes events. ([#870](https://github.com/ngx-formly/ngx-formly/issues/870)) ([2bcc875](https://github.com/ngx-formly/ngx-formly/commit/2bcc875)), closes [#867](https://github.com/ngx-formly/ngx-formly/issues/867)

### Deprecations

* Passing `formControl` as a second argument for (focus, blur, keyup, keydown, click, change, keypress) events is deprecated and it will be removed in the 3.0 version, use `field.formControl` instead.

  Before:
    ```ts
    keypress: (field, formControl) => { console.log(formControl.value); },
    ```

  After:
    ```ts
    keypress: (field) => { console.log(field.formControl.value); },
    ```

* Using `field.prop` path in `expressionProperties` is deprecated, use `prop` instead.

  Before:
    ```ts
    expressionProperties = {
      'field.className': ...
    }
    ```

  After:
    ```ts
    expressionProperties = {
      'className': ...
    }
    ```

<a name="2.0.0-rc.53"></a>
# [2.0.0-rc.53](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.52...v2.0.0-rc.53) (2018-04-06)



<a name="2.0.0-rc.52"></a>
# [2.0.0-rc.52](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.51...v2.0.0-rc.52) (2018-04-06)


### Features

* **core:** allow passing the index and the initial model for FieldArrayType::add method. ([#869](https://github.com/ngx-formly/ngx-formly/issues/869)) ([93f5eab](https://github.com/ngx-formly/ngx-formly/commit/93f5eab)), closes [#866](https://github.com/ngx-formly/ngx-formly/issues/866)



<a name="2.0.0-rc.51"></a>
# [2.0.0-rc.51](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.50...v2.0.0-rc.51) (2018-04-04)


### Features

* **code:** allow using key expression property without passing `field` path. ([#863](https://github.com/ngx-formly/ngx-formly/issues/863)) ([809fced](https://github.com/ngx-formly/ngx-formly/commit/809fced))



<a name="2.0.0-rc.50"></a>
# [2.0.0-rc.50](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.49...v2.0.0-rc.50) (2018-03-30)


### Bug Fixes

* **core:** remove hide field to force re-evalute it in FormlyFormExpression. ([#852](https://github.com/ngx-formly/ngx-formly/issues/852)) ([333af5f](https://github.com/ngx-formly/ngx-formly/commit/333af5f))
* **core:** toggle disabled state when disabled property is changed. ([442701d](https://github.com/ngx-formly/ngx-formly/commit/442701d)), closes [#851](https://github.com/ngx-formly/ngx-formly/issues/851)



<a name="2.0.0-rc.49"></a>
# [2.0.0-rc.49](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.48...v2.0.0-rc.49) (2018-03-27)


### Bug Fixes

* **core:** apply disabled status to child field when fieldGroup is set. ([#847](https://github.com/ngx-formly/ngx-formly/issues/847)) ([5ddd53a](https://github.com/ngx-formly/ngx-formly/commit/5ddd53a)), closes [#844](https://github.com/ngx-formly/ngx-formly/issues/844)



<a name="2.0.0-rc.48"></a>
# [2.0.0-rc.48](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.47...v2.0.0-rc.48) (2018-03-27)


### Bug Fixes

* **core:** remove aria-describedby ([#835](https://github.com/ngx-formly/ngx-formly/issues/835)) ([02e9d2e](https://github.com/ngx-formly/ngx-formly/commit/02e9d2e)), closes [#760](https://github.com/ngx-formly/ngx-formly/issues/760)


### Features

* **core:** Added ng-content to formly-group. Updated Examples to inline remove button of repeating section  ([#840](https://github.com/ngx-formly/ngx-formly/issues/840)) ([2a19867](https://github.com/ngx-formly/ngx-formly/commit/2a19867))
* **docs:** add validation + expression-properties section. ([#836](https://github.com/ngx-formly/ngx-formly/issues/836)) ([3f5fff0](https://github.com/ngx-formly/ngx-formly/commit/3f5fff0))



<a name="2.0.0-rc.47"></a>
# [2.0.0-rc.47](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.46...v2.0.0-rc.47) (2018-03-25)


### Bug Fixes

* **core:** allow passing falsy value for hideExpression. ([#833](https://github.com/ngx-formly/ngx-formly/issues/833)) ([7469a2a](https://github.com/ngx-formly/ngx-formly/commit/7469a2a)), closes [#832](https://github.com/ngx-formly/ngx-formly/issues/832)



<a name="2.0.0-rc.46"></a>
# [2.0.0-rc.46](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.45...v2.0.0-rc.46) (2018-03-23)


### Bug Fixes

* **core:** subscribe to formcontrol when key and type are set. ([#829](https://github.com/ngx-formly/ngx-formly/issues/829)) ([eb2db0f](https://github.com/ngx-formly/ngx-formly/commit/eb2db0f)), closes [#827](https://github.com/ngx-formly/ngx-formly/issues/827)



<a name="2.0.0-rc.45"></a>
# [2.0.0-rc.45](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.44...v2.0.0-rc.45) (2018-03-22)


### Bug Fixes

* **bootstrap:** always enable description + validation for templateManipulators. ([#826](https://github.com/ngx-formly/ngx-formly/issues/826)) ([edecf76](https://github.com/ngx-formly/ngx-formly/commit/edecf76))



<a name="2.0.0-rc.44"></a>
# [2.0.0-rc.44](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.43...v2.0.0-rc.44) (2018-03-21)


### Bug Fixes

* **core:** ensure tracking model changes when using Repeating section. ([33ab0a9](https://github.com/ngx-formly/ngx-formly/commit/33ab0a9)), closes [#821](https://github.com/ngx-formly/ngx-formly/issues/821) [#822](https://github.com/ngx-formly/ngx-formly/issues/822)



<a name="2.0.0-rc.43"></a>
# [2.0.0-rc.43](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.42...v2.0.0-rc.43) (2018-03-17)


### Bug Fixes

* **core:** fallback to null for an non-existing member on model change. ([e332485](https://github.com/ngx-formly/ngx-formly/commit/e332485)), closes [#805](https://github.com/ngx-formly/ngx-formly/issues/805)


### Performance Improvements

* **core:** check field expression only in root component. ([#811](https://github.com/ngx-formly/ngx-formly/issues/811)) ([495eb9b](https://github.com/ngx-formly/ngx-formly/commit/495eb9b))
* **core:** do not emit `modelChange` on model-input change. ([20cc4b9](https://github.com/ngx-formly/ngx-formly/commit/20cc4b9))



<a name="2.0.0-rc.42"></a>
# [2.0.0-rc.42](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.41...v2.0.0-rc.42) (2018-03-16)


### Bug Fixes

* **core:** move tracking model change to root component. ([#809](https://github.com/ngx-formly/ngx-formly/issues/809)) ([0410653](https://github.com/ngx-formly/ngx-formly/commit/0410653)), closes [#805](https://github.com/ngx-formly/ngx-formly/issues/805)


### Performance Improvements

* **core:** avoid calling setControl if control already exist in form. ([#810](https://github.com/ngx-formly/ngx-formly/issues/810)) ([8898389](https://github.com/ngx-formly/ngx-formly/commit/8898389))



<a name="2.0.0-rc.41"></a>
# [2.0.0-rc.41](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.40...v2.0.0-rc.41) (2018-03-14)


### Bug Fixes

* **core:** avoid initializing FormlyGroup twice. ([#803](https://github.com/ngx-formly/ngx-formly/issues/803)) ([28cfbd9](https://github.com/ngx-formly/ngx-formly/commit/28cfbd9))



<a name="2.0.0-rc.40"></a>
# [2.0.0-rc.40](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.39...v2.0.0-rc.40) (2018-03-13)


### Bug Fixes

* **core:** `addFormControl` apply patchValue only for FormControl instance. ([#799](https://github.com/ngx-formly/ngx-formly/issues/799)) ([dde0c14](https://github.com/ngx-formly/ngx-formly/commit/dde0c14))
* **core:** call the `parentForm.reset` only if it match the current form. ([#798](https://github.com/ngx-formly/ngx-formly/issues/798)) ([222c3a0](https://github.com/ngx-formly/ngx-formly/commit/222c3a0)), closes [#796](https://github.com/ngx-formly/ngx-formly/issues/796)
* **core:** use patch method instead of reset when model change. ([#797](https://github.com/ngx-formly/ngx-formly/issues/797)) ([ed6e7ba](https://github.com/ngx-formly/ngx-formly/commit/ed6e7ba)), closes [#794](https://github.com/ngx-formly/ngx-formly/issues/794)



<a name="2.0.0-rc.39"></a>
# [2.0.0-rc.39](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.38...v2.0.0-rc.39) (2018-03-12)


### Bug Fixes

* **core:** rebuild fields when `form` change. ([#789](https://github.com/ngx-formly/ngx-formly/issues/789)) ([1ff5d00](https://github.com/ngx-formly/ngx-formly/commit/1ff5d00)), closes [#788](https://github.com/ngx-formly/ngx-formly/issues/788)



<a name="2.0.0-rc.38"></a>
# [2.0.0-rc.38](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.37...v2.0.0-rc.38) (2018-03-11)


### Bug Fixes

* **core:** change `submitted` state on resetForm. ([#786](https://github.com/ngx-formly/ngx-formly/issues/786)) ([426ce5b](https://github.com/ngx-formly/ngx-formly/commit/426ce5b)), closes [#785](https://github.com/ngx-formly/ngx-formly/issues/785)
* **core:** take account of model changes for an existent field form. ([#784](https://github.com/ngx-formly/ngx-formly/issues/784)) ([35fe7c5](https://github.com/ngx-formly/ngx-formly/commit/35fe7c5)), closes [#782](https://github.com/ngx-formly/ngx-formly/issues/782)
* **core:** take account of model changes when fields is already builded. ([#787](https://github.com/ngx-formly/ngx-formly/issues/787)) ([73b85b4](https://github.com/ngx-formly/ngx-formly/commit/73b85b4))



<a name="2.0.0-rc.37"></a>
# [2.0.0-rc.37](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.36...v2.0.0-rc.37) (2018-03-09)


### Bug Fixes

* **core:** avoid reset parent form when resetting model. ([#783](https://github.com/ngx-formly/ngx-formly/issues/783)) ([1757193](https://github.com/ngx-formly/ngx-formly/commit/1757193))



<a name="2.0.0-rc.36"></a>
# [2.0.0-rc.36](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.35...v2.0.0-rc.36) (2018-03-08)


### Bug Fixes

* **core:** ensure options is initialized during build. ([#779](https://github.com/ngx-formly/ngx-formly/issues/779)) ([f7147e0](https://github.com/ngx-formly/ngx-formly/commit/f7147e0)), closes [#774](https://github.com/ngx-formly/ngx-formly/issues/774)
* **core:** reset model on each change ([#770](https://github.com/ngx-formly/ngx-formly/issues/770)) ([cd78b60](https://github.com/ngx-formly/ngx-formly/commit/cd78b60))


### Features

* **core:** allow binding Observables to select options ([#772](https://github.com/ngx-formly/ngx-formly/issues/772)) ([7307e02](https://github.com/ngx-formly/ngx-formly/commit/7307e02))



<a name="2.0.0-rc.35"></a>
# [2.0.0-rc.35](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.34...v2.0.0-rc.35) (2018-03-02)


### Bug Fixes

* **core:** take account of RegExp in clone. ([#766](https://github.com/ngx-formly/ngx-formly/issues/766)) ([6489561](https://github.com/ngx-formly/ngx-formly/commit/6489561)), closes [#763](https://github.com/ngx-formly/ngx-formly/issues/763)



<a name="2.0.0-rc.34"></a>
# [2.0.0-rc.34](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.33...v2.0.0-rc.34) (2018-02-28)


### Bug Fixes

* **core:** set empty array as defaultValue when fieldArray is set. ([#762](https://github.com/ngx-formly/ngx-formly/issues/762)) ([2567886](https://github.com/ngx-formly/ngx-formly/commit/2567886)), closes [#761](https://github.com/ngx-formly/ngx-formly/issues/761)



<a name="2.0.0-rc.33"></a>
# [2.0.0-rc.33](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.32...v2.0.0-rc.33) (2018-02-28)


### Bug Fixes

* **bootstrap:** show error message when asyncValidators is set. ([#759](https://github.com/ngx-formly/ngx-formly/issues/759)) ([cb5e980](https://github.com/ngx-formly/ngx-formly/commit/cb5e980)), closes [#757](https://github.com/ngx-formly/ngx-formly/issues/757)
* **demo:** take account of model changes in example-viewer. ([#755](https://github.com/ngx-formly/ngx-formly/issues/755)) ([15b4c48](https://github.com/ngx-formly/ngx-formly/commit/15b4c48)), closes [#754](https://github.com/ngx-formly/ngx-formly/issues/754)



<a name="2.0.0-rc.32"></a>
# [2.0.0-rc.32](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.31...v2.0.0-rc.32) (2018-02-24)


### Bug Fixes

* **core:** rely on `__build__` to check expression instead of parentFormlyForm. ([#751](https://github.com/ngx-formly/ngx-formly/issues/751)) ([886dad9](https://github.com/ngx-formly/ngx-formly/commit/886dad9)), closes [#745](https://github.com/ngx-formly/ngx-formly/issues/745)
* **core:** reset FormArray when resetting model. ([#750](https://github.com/ngx-formly/ngx-formly/issues/750)) ([e37ae81](https://github.com/ngx-formly/ngx-formly/commit/e37ae81)), closes [#648](https://github.com/ngx-formly/ngx-formly/issues/648)


### Features

* **core:** introduce FieldArrayType to simplify managing repeating fields. ([#749](https://github.com/ngx-formly/ngx-formly/issues/749)) ([90dd1da](https://github.com/ngx-formly/ngx-formly/commit/90dd1da))
* **formly-form:** allow passing FormArray in form input. ([#748](https://github.com/ngx-formly/ngx-formly/issues/748)) ([76938a8](https://github.com/ngx-formly/ngx-formly/commit/76938a8))



<a name="2.0.0-rc.31"></a>
# [2.0.0-rc.31](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.30...v2.0.0-rc.31) (2018-02-22)


### Bug Fixes

* **core:** only read attributes property if templateOptions are set ([#744](https://github.com/ngx-formly/ngx-formly/issues/744)) ([0843b11](https://github.com/ngx-formly/ngx-formly/commit/0843b11))
* **FormlyFormExpression:** ensure ParentFormControl is set when for check field visibility. ([#743](https://github.com/ngx-formly/ngx-formly/issues/743)) ([d8d7b27](https://github.com/ngx-formly/ngx-formly/commit/d8d7b27))



<a name="2.0.0-rc.30"></a>
# [2.0.0-rc.30](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.29...v2.0.0-rc.30) (2018-02-21)


### Bug Fixes

* **bootstrap:** avoid displaying blank field in select. ([#742](https://github.com/ngx-formly/ngx-formly/issues/742)) ([c2c23ef](https://github.com/ngx-formly/ngx-formly/commit/c2c23ef)), closes [#739](https://github.com/ngx-formly/ngx-formly/issues/739)
* **core:** ignore built-in validations only when passing false value. ([#740](https://github.com/ngx-formly/ngx-formly/issues/740)) ([f29538a](https://github.com/ngx-formly/ngx-formly/commit/f29538a)), closes [#729](https://github.com/ngx-formly/ngx-formly/issues/729)


### Features

* **bootstrap, material:** allow removing the required asterisk symbol. ([#741](https://github.com/ngx-formly/ngx-formly/issues/741)) ([0060633](https://github.com/ngx-formly/ngx-formly/commit/0060633)), closes [#738](https://github.com/ngx-formly/ngx-formly/issues/738)
* **core:** allow rendering extra attributes ([#736](https://github.com/ngx-formly/ngx-formly/issues/736)) ([59b0034](https://github.com/ngx-formly/ngx-formly/commit/59b0034))



<a name="2.0.0-rc.29"></a>
# [2.0.0-rc.29](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.28...v2.0.0-rc.29) (2018-02-20)


### Bug Fixes

* **bootstrap:** don't render label when the templateOption is not set ([#734](https://github.com/ngx-formly/ngx-formly/issues/734)) ([8f30bb2](https://github.com/ngx-formly/ngx-formly/commit/8f30bb2))
* **FormlyFormExpression:** ensure toggling formControl when key contains array syntax ([#735](https://github.com/ngx-formly/ngx-formly/issues/735)) ([58f25b7](https://github.com/ngx-formly/ngx-formly/commit/58f25b7))



<a name="2.0.0-rc.28"></a>
# [2.0.0-rc.28](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.27...v2.0.0-rc.28) (2018-02-19)


### Bug Fixes

* **bootstrap:** ensure emitting an int value for number input type. ([#730](https://github.com/ngx-formly/ngx-formly/issues/730)) ([8a30092](https://github.com/ngx-formly/ngx-formly/commit/8a30092)), closes [#729](https://github.com/ngx-formly/ngx-formly/issues/729)
* **core:** ensure emitting modelChange for nested field groups. ([#728](https://github.com/ngx-formly/ngx-formly/issues/728)) ([21c3e2a](https://github.com/ngx-formly/ngx-formly/commit/21c3e2a))


### Features

* **core:** add support for readonly property. ([#733](https://github.com/ngx-formly/ngx-formly/issues/733)) ([1db51bb](https://github.com/ngx-formly/ngx-formly/commit/1db51bb)), closes [#732](https://github.com/ngx-formly/ngx-formly/issues/732)



<a name="2.0.0-rc.27"></a>
# [2.0.0-rc.27](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.26...v2.0.0-rc.27) (2018-02-18)


### Features

* **core:** add `modelChange` output to emit the formly model changes. ([#726](https://github.com/ngx-formly/ngx-formly/issues/726)) ([9bf5102](https://github.com/ngx-formly/ngx-formly/commit/9bf5102)), closes [#720](https://github.com/ngx-formly/ngx-formly/issues/720)



<a name="2.0.0-rc.26"></a>
# [2.0.0-rc.26](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.25...v2.0.0-rc.26) (2018-02-17)


### Bug Fixes

* **core:** assign changed model in expressionProperties into formControl. ([#724](https://github.com/ngx-formly/ngx-formly/issues/724)) ([fc3f935](https://github.com/ngx-formly/ngx-formly/commit/fc3f935)), closes [#723](https://github.com/ngx-formly/ngx-formly/issues/723)


### Performance Improvements

* **core:** use JSON.stringify for comparing object in expressionProperties. ([#725](https://github.com/ngx-formly/ngx-formly/issues/725)) ([122a685](https://github.com/ngx-formly/ngx-formly/commit/122a685))



<a name="2.0.0-rc.25"></a>
# [2.0.0-rc.25](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.24...v2.0.0-rc.25) (2018-02-15)


### Features

* **core:** support using `className` in expressionProperties. ([#721](https://github.com/ngx-formly/ngx-formly/issues/721)) ([b96329e](https://github.com/ngx-formly/ngx-formly/commit/b96329e))



<a name="2.0.0-rc.24"></a>
# [2.0.0-rc.24](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.23...v2.0.0-rc.24) (2018-02-15)


### Bug Fixes

* **demo:** add Material+Icons stylesheet ([#717](https://github.com/ngx-formly/ngx-formly/issues/717)) ([06fde99](https://github.com/ngx-formly/ngx-formly/commit/06fde99)), closes [#716](https://github.com/ngx-formly/ngx-formly/issues/716)


### Features

* **material:** allow using matPrefix/matSuffix within form-field wrapper. ([#719](https://github.com/ngx-formly/ngx-formly/issues/719)) ([97f4557](https://github.com/ngx-formly/ngx-formly/commit/97f4557)), closes [#715](https://github.com/ngx-formly/ngx-formly/issues/715)
* **material:** simplify creation custom field type. ([#718](https://github.com/ngx-formly/ngx-formly/issues/718)) ([1f25587](https://github.com/ngx-formly/ngx-formly/commit/1f25587))



<a name="2.0.0-rc.23"></a>
# [2.0.0-rc.23](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.22...v2.0.0-rc.23) (2018-02-12)


### Bug Fixes

* **core:** ensure passing a valid model in checkField expression. ([#713](https://github.com/ngx-formly/ngx-formly/issues/713)) ([688b902](https://github.com/ngx-formly/ngx-formly/commit/688b902))


### Performance Improvements

* **core:** avoid check fields expression in child component. ([#712](https://github.com/ngx-formly/ngx-formly/issues/712)) ([75fd149](https://github.com/ngx-formly/ngx-formly/commit/75fd149))



<a name="2.0.0-rc.22"></a>
# [2.0.0-rc.22](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.21...v2.0.0-rc.22) (2018-02-12)


### Bug Fixes

* **core:** ensure passing a valid form for checkField when fieldGroup is set. ([#709](https://github.com/ngx-formly/ngx-formly/issues/709)) ([dc6cf0e](https://github.com/ngx-formly/ngx-formly/commit/dc6cf0e))



<a name="2.0.0-rc.21"></a>
# [2.0.0-rc.21](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.20...v2.0.0-rc.21) (2018-02-10)


### Bug Fixes

* **bootstrap:** fixed input width when using add-ons ([#706](https://github.com/ngx-formly/ngx-formly/issues/706)) ([0fc4390](https://github.com/ngx-formly/ngx-formly/commit/0fc4390)), closes [#699](https://github.com/ngx-formly/ngx-formly/issues/699)


### Performance Improvements

* avoid using expressionProperties for Cascaded Select example. ([#705](https://github.com/ngx-formly/ngx-formly/issues/705)) ([96ad6cd](https://github.com/ngx-formly/ngx-formly/commit/96ad6cd))



<a name="2.0.0-rc.20"></a>
# [2.0.0-rc.20](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.19...v2.0.0-rc.20) (2018-02-09)


### Bug Fixes

* **core:** check fields expression after build to avoid creation dup formcontrol. ([#700](https://github.com/ngx-formly/ngx-formly/issues/700)) ([ae925fd](https://github.com/ngx-formly/ngx-formly/commit/ae925fd))


### Performance Improvements

* **core:** avoid build field twice. ([#697](https://github.com/ngx-formly/ngx-formly/issues/697)) ([dacbe3e](https://github.com/ngx-formly/ngx-formly/commit/dacbe3e))



<a name="2.0.0-rc.19"></a>
# [2.0.0-rc.19](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.18...v2.0.0-rc.19) (2018-02-08)


### Features

* **core:** add FormlyFormExpression for eval field expressions. ([#696](https://github.com/ngx-formly/ngx-formly/issues/696)) ([c8591ab](https://github.com/ngx-formly/ngx-formly/commit/c8591ab))



<a name="2.0.0-rc.18"></a>
# [2.0.0-rc.18](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.17...v2.0.0-rc.18) (2018-02-07)



<a name="2.0.0-rc.17"></a>
# [2.0.0-rc.17](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.16...v2.0.0-rc.17) (2018-01-26)


### Bug Fixes

* **bootstrap:** add missing bs4 label class for radio and multicheckbox. ([#682](https://github.com/ngx-formly/ngx-formly/issues/682)) ([cc0b607](https://github.com/ngx-formly/ngx-formly/commit/cc0b607)), closes [#679](https://github.com/ngx-formly/ngx-formly/issues/679)


### Features

* **bootstrap:** support bootstrap 4.0.0 ([#680](https://github.com/ngx-formly/ngx-formly/issues/680)) ([064e030](https://github.com/ngx-formly/ngx-formly/commit/064e030)), closes [#679](https://github.com/ngx-formly/ngx-formly/issues/679)


<a name="2.0.0-rc.16"></a>
# [2.0.0-rc.16](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.15...v2.0.0-rc.16) (2018-01-25)


### Features

* **bootstrap, material:** allow disable indeterminate state for checkbox. ([#678](https://github.com/ngx-formly/ngx-formly/issues/678)) ([78b0775](https://github.com/ngx-formly/ngx-formly/commit/78b0775)), closes [#674](https://github.com/ngx-formly/ngx-formly/issues/674)



<a name="2.0.0-rc.15"></a>
# [2.0.0-rc.15](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.14...v2.0.0-rc.15) (2018-01-24)


### Bug Fixes

* **bootstrap,material:** ensure using the model value for indeterminate state check. ([#675](https://github.com/ngx-formly/ngx-formly/issues/675)) ([2b82345](https://github.com/ngx-formly/ngx-formly/commit/2b82345)), closes [#674](https://github.com/ngx-formly/ngx-formly/issues/674)



<a name="2.0.0-rc.14"></a>
# [2.0.0-rc.14](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.13...v2.0.0-rc.14) (2018-01-22)


### Bug Fixes

* **core:** ensure passing a string path for FormGroup. ([#666](https://github.com/ngx-formly/ngx-formly/issues/666)) ([f5f2378](https://github.com/ngx-formly/ngx-formly/commit/f5f2378)), closes [#665](https://github.com/ngx-formly/ngx-formly/issues/665)



<a name="2.0.0-rc.13"></a>
# [2.0.0-rc.13](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.12...v2.0.0-rc.13) (2018-01-16)


### Bug Fixes

* **bootstrap, material:** add default value for select options. ([#655](https://github.com/ngx-formly/ngx-formly/issues/655)) ([e9819ec](https://github.com/ngx-formly/ngx-formly/commit/e9819ec))
* **core:** take account of model changes in wrappers and types. ([#664](https://github.com/ngx-formly/ngx-formly/issues/664)) ([e17cead](https://github.com/ngx-formly/ngx-formly/commit/e17cead)), closes [#658](https://github.com/ngx-formly/ngx-formly/issues/658)
* **bootstrap:** add missing addons style. ([#657](https://github.com/ngx-formly/ngx-formly/issues/657)) ([25fdbf7](https://github.com/ngx-formly/ngx-formly/commit/25fdbf7)), closes [#656](https://github.com/ngx-formly/ngx-formly/issues/656)



<a name="2.0.0-rc.12"></a>
# [2.0.0-rc.12](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.11...v2.0.0-rc.12) (2018-01-14)


### Bug Fixes

* **material:** remove underline for radio and checkbox field. ([#652](https://github.com/ngx-formly/ngx-formly/issues/652)) ([a66d8b1](https://github.com/ngx-formly/ngx-formly/commit/a66d8b1)), closes [#616](https://github.com/ngx-formly/ngx-formly/issues/616)



<a name="2.0.0-rc.11"></a>
# [2.0.0-rc.11](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.10...v2.0.0-rc.11) (2018-01-13)


### Bug Fixes

* **core:** ensure key is set when toggle `hide`. ([#650](https://github.com/ngx-formly/ngx-formly/issues/650)) ([e69ea08](https://github.com/ngx-formly/ngx-formly/commit/e69ea08))
* **core:** wrap hideExpression for field in fieldGroup. ([#647](https://github.com/ngx-formly/ngx-formly/issues/647)) ([b949ced](https://github.com/ngx-formly/ngx-formly/commit/b949ced))
* **material:** ensure calls to change event. ([#651](https://github.com/ngx-formly/ngx-formly/issues/651)) ([a2d52a8](https://github.com/ngx-formly/ngx-formly/commit/a2d52a8)), closes [#390](https://github.com/ngx-formly/ngx-formly/issues/390)



<a name="2.0.0-rc.10"></a>
# [2.0.0-rc.10](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.9...v2.0.0-rc.10) (2018-01-11)


### Bug Fixes

* **core:** take account of hideExpression for fieldGroup with empty key ([#639](https://github.com/ngx-formly/ngx-formly/issues/639)) ([3261878](https://github.com/ngx-formly/ngx-formly/commit/3261878))



<a name="2.0.0-rc.9"></a>
# [2.0.0-rc.9](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.8...v2.0.0-rc.9) (2018-01-09)


### Bug Fixes

* **bootstrap:** add missing `control-label` class for label ([#637](https://github.com/ngx-formly/ngx-formly/issues/637)) ([c9c6c61](https://github.com/ngx-formly/ngx-formly/commit/c9c6c61)), closes [#633](https://github.com/ngx-formly/ngx-formly/issues/633)



<a name="2.0.0-rc.8"></a>
# [2.0.0-rc.8](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.7...v2.0.0-rc.8) (2018-01-05)


### Bug Fixes

* **core:** add default wrappers when type is set ([#630](https://github.com/ngx-formly/ngx-formly/issues/630)) ([2dd41ab](https://github.com/ngx-formly/ngx-formly/commit/2dd41ab))



<a name="2.0.0-rc.7"></a>
# [2.0.0-rc.7](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.6...v2.0.0-rc.7) (2018-01-05)


### Bug Fixes

* **core:** avoid calling deepMerge for readonly property. ([#626](https://github.com/ngx-formly/ngx-formly/issues/626)) ([6b7987f](https://github.com/ngx-formly/ngx-formly/commit/6b7987f))
* **material:** ensure calls to lifecycle hooks ([#628](https://github.com/ngx-formly/ngx-formly/issues/628)) ([09a7149](https://github.com/ngx-formly/ngx-formly/commit/09a7149))
* **material,bootstrap:** Add asterisk for checkbox. ([#624](https://github.com/ngx-formly/ngx-formly/issues/624)) ([f8ed354](https://github.com/ngx-formly/ngx-formly/commit/f8ed354)), closes [#623](https://github.com/ngx-formly/ngx-formly/issues/623)



<a name="2.0.0-rc.6"></a>
# [2.0.0-rc.6](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.5...v2.0.0-rc.6) (2017-12-31)


### Bug Fixes

* **material:** force setting formly id ([#622](https://github.com/ngx-formly/ngx-formly/issues/622)) ([a4fa0bf](https://github.com/ngx-formly/ngx-formly/commit/a4fa0bf))



<a name="2.0.0-rc.5"></a>
# [2.0.0-rc.5](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.4...v2.0.0-rc.5) (2017-12-28)


### Bug Fixes

* **validation:** assign defaultOptions before validation init. ([#618](https://github.com/ngx-formly/ngx-formly/issues/618)) ([843bff4](https://github.com/ngx-formly/ngx-formly/commit/843bff4))



<a name="2.0.0-rc.4"></a>
# [2.0.0-rc.4](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.3...v2.0.0-rc.4) (2017-12-26)


### Bug Fixes

* **bootstrap,material:** ensure ids is unique for radio and checkbox types. ([#608](https://github.com/ngx-formly/ngx-formly/issues/608)) ([d47d7d1](https://github.com/ngx-formly/ngx-formly/commit/d47d7d1)), closes [#607](https://github.com/ngx-formly/ngx-formly/issues/607)
* **select:** ensure selectOption is updated when using expression. ([#612](https://github.com/ngx-formly/ngx-formly/issues/612)) ([bb84077](https://github.com/ngx-formly/ngx-formly/commit/bb84077))


### Features

* **material:** Add an asterisk to field when required. ([#609](https://github.com/ngx-formly/ngx-formly/issues/609)) ([71202af](https://github.com/ngx-formly/ngx-formly/commit/71202af)), closes [#604](https://github.com/ngx-formly/ngx-formly/issues/604)



<a name="2.0.0-rc.3"></a>
# [2.0.0-rc.3](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.2...v2.0.0-rc.3) (2017-12-19)


### Bug Fixes

* **bootstrap:** ensure to set a string value when select is not multiple. ([#602](https://github.com/ngx-formly/ngx-formly/issues/602)) ([6c591f8](https://github.com/ngx-formly/ngx-formly/commit/6c591f8)), closes [#601](https://github.com/ngx-formly/ngx-formly/issues/601)



<a name="2.0.0-rc.2"></a>
# [2.0.0-rc.2](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.1...v2.0.0-rc.2) (2017-12-14)


### Bug Fixes

* **core:** assign correctly model value in field expression during build. ([#596](https://github.com/ngx-formly/ngx-formly/issues/596)) ([77d62ae](https://github.com/ngx-formly/ngx-formly/commit/77d62ae))
* **core:** ensure nested form group is created for nested key. ([#597](https://github.com/ngx-formly/ngx-formly/issues/597)) ([3213f98](https://github.com/ngx-formly/ngx-formly/commit/3213f98))
* **core:** mark form unsubmitted on reset form. ([#591](https://github.com/ngx-formly/ngx-formly/issues/591)) ([082de94](https://github.com/ngx-formly/ngx-formly/commit/082de94))


### Features

* **bootstrap,material:** add multi-select support ([#598](https://github.com/ngx-formly/ngx-formly/issues/598)) ([97d8956](https://github.com/ngx-formly/ngx-formly/commit/97d8956))



<a name="2.0.0-rc.1"></a>
# [2.0.0-rc.1](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-rc.0...v2.0.0-rc.1) (2017-12-08)


### Bug Fixes

* **core:** change form validity when expressionProperty change. ([#590](https://github.com/ngx-formly/ngx-formly/issues/590)) ([290761c](https://github.com/ngx-formly/ngx-formly/commit/290761c)), closes [#582](https://github.com/ngx-formly/ngx-formly/issues/582)



<a name="2.0.0-rc.0"></a>
# [2.0.0-rc.0](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-beta.8...v2.0.0-rc.0) (2017-12-07)


### Bug Fixes

* **core:** remove usage of setTimeout. ([#586](https://github.com/ngx-formly/ngx-formly/issues/586)) ([c3de20c](https://github.com/ngx-formly/ngx-formly/commit/c3de20c))
* **core:** take account of model changes when using hideExpression. ([#581](https://github.com/ngx-formly/ngx-formly/issues/581)) ([672679e](https://github.com/ngx-formly/ngx-formly/commit/672679e)), closes [#580](https://github.com/ngx-formly/ngx-formly/issues/580)
* **hideExpression:** use getFieldModel only for simple field ([#588](https://github.com/ngx-formly/ngx-formly/issues/588)) ([9a5eeac](https://github.com/ngx-formly/ngx-formly/commit/9a5eeac))


### Features

* **demo:** add copy to clipboard to example-viewer. ([#585](https://github.com/ngx-formly/ngx-formly/issues/585)) ([a307a7c](https://github.com/ngx-formly/ngx-formly/commit/a307a7c))
* **demo:** add preview code + more examples. ([#583](https://github.com/ngx-formly/ngx-formly/issues/583)) ([6a86dd4](https://github.com/ngx-formly/ngx-formly/commit/6a86dd4))
* **material:** use stable version `5.0.0` ([#587](https://github.com/ngx-formly/ngx-formly/issues/587)) ([023386d](https://github.com/ngx-formly/ngx-formly/commit/023386d))



<a name="2.0.0-beta.8"></a>
# [2.0.0-beta.8](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-beta.7...v2.0.0-beta.8) (2017-11-28)


### Bug Fixes

* **validation:** display errors on blur. ([#576](https://github.com/ngx-formly/ngx-formly/issues/576)) ([680f6a3](https://github.com/ngx-formly/ngx-formly/commit/680f6a3))



<a name="2.0.0-beta.7"></a>
# [2.0.0-beta.7](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-beta.6...v2.0.0-beta.7) (2017-11-27)


### Bug Fixes

* **FormlyConfig:** allow using function in validation messages. ([#573](https://github.com/ngx-formly/ngx-formly/issues/573)) ([745478d](https://github.com/ngx-formly/ngx-formly/commit/745478d))


### Features

* **bootstrap:** support version 3 ([#574](https://github.com/ngx-formly/ngx-formly/issues/574)) ([a447bf8](https://github.com/ngx-formly/ngx-formly/commit/a447bf8))



<a name="2.0.0-beta.6"></a>
# [2.0.0-beta.6](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-beta.5...v2.0.0-beta.6) (2017-11-21)


### Features

* **material:** allow rc versions ([#570](https://github.com/ngx-formly/ngx-formly/issues/570)) ([f532054](https://github.com/ngx-formly/ngx-formly/commit/f532054))



<a name="2.0.0-beta.5"></a>
# [2.0.0-beta.5](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-beta.4...v2.0.0-beta.5) (2017-11-19)


### Features

* **#566:** Show errors on submit ([#567](https://github.com/ngx-formly/ngx-formly/issues/567)) ([75c8b0b](https://github.com/ngx-formly/ngx-formly/commit/75c8b0b))
* **demo:** simplify `repeat` field type. ([#568](https://github.com/ngx-formly/ngx-formly/issues/568)) ([b96215d](https://github.com/ngx-formly/ngx-formly/commit/b96215d))



<a name="2.0.0-beta.4"></a>
# [2.0.0-beta.4](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-beta.3...v2.0.0-beta.4) (2017-11-13)


### Bug Fixes

* **#420:** allow reset wrappers ([#557](https://github.com/ngx-formly/ngx-formly/issues/557)) ([c870baa](https://github.com/ngx-formly/ngx-formly/commit/c870baa))
* **demo:** ensure demo is build without error. ([#564](https://github.com/ngx-formly/ngx-formly/issues/564)) ([b21c0e2](https://github.com/ngx-formly/ngx-formly/commit/b21c0e2))


### Features

* **travis:** deploy to gh-pages ([#559](https://github.com/ngx-formly/ngx-formly/issues/559)) ([fcbfd2f](https://github.com/ngx-formly/ngx-formly/commit/fcbfd2f))



<a name="2.0.0-beta.3"></a>
# [2.0.0-beta.3](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-beta.2...v2.0.0-beta.3) (2017-11-07)


### Bug Fixes

* **#551:** ensure templateOptions is defined ([#553](https://github.com/ngx-formly/ngx-formly/issues/553)) ([48f4a36](https://github.com/ngx-formly/ngx-formly/commit/48f4a36))
* **#551:** fixed assign object to string for `assignModelValue` ([#552](https://github.com/ngx-formly/ngx-formly/issues/552)) ([7b37c56](https://github.com/ngx-formly/ngx-formly/commit/7b37c56))



<a name="2.0.0-beta.2"></a>
# [2.0.0-beta.2](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-beta.1...v2.0.0-beta.2) (2017-11-07)


### Bug Fixes

* **clone:** create clone of date instead of empty object. ([#549](https://github.com/ngx-formly/ngx-formly/issues/549)) ([0dea289](https://github.com/ngx-formly/ngx-formly/commit/0dea289))


### Features

* **field:** allow passing function for field expression. ([#548](https://github.com/ngx-formly/ngx-formly/issues/548)) ([5e630fe](https://github.com/ngx-formly/ngx-formly/commit/5e630fe))
* **material2:** update to 5.0.0-rc0 ([#550](https://github.com/ngx-formly/ngx-formly/issues/550)) ([10baf1e](https://github.com/ngx-formly/ngx-formly/commit/10baf1e))



<a name="2.0.0-beta.1"></a>
# [2.0.0-beta.1](https://github.com/ngx-formly/ngx-formly/compare/v2.0.0-beta.0...v2.0.0-beta.1) (2017-11-03)


### Bug Fixes

* **textarea:**  set default value for rows and cols ([#546](https://github.com/ngx-formly/ngx-formly/issues/546)) ([2a0f783](https://github.com/ngx-formly/ngx-formly/commit/2a0f783))


### Features

* **validation:** move FormlyValidationMessage into core module ([#547](https://github.com/ngx-formly/ngx-formly/issues/547)) ([da502f2](https://github.com/ngx-formly/ngx-formly/commit/da502f2))



<a name="2.0.0-beta.0"></a>
# [2.0.0-beta.0](https://github.com/ngx-formly/ngx-formly/compare/1.0.0-rc.14...2.0.0-beta.0) (2017-11-01)


### Bug Fixes

* replace deprecated OpaqueToken with InjectionToken ([#508](https://github.com/ngx-formly/ngx-formly/issues/508)) ([fbf1dc3](https://github.com/ngx-formly/ngx-formly/commit/fbf1dc3))
* **#514:** avoid suppress and/or force validation messages. ([#524](https://github.com/ngx-formly/ngx-formly/issues/524)) ([1ffe899](https://github.com/ngx-formly/ngx-formly/commit/1ffe899))
* **field:** use showError instead of valid. ([2ba78a3](https://github.com/ngx-formly/ngx-formly/commit/2ba78a3))


### Features

* **#536:** use standard-version for CHANGELOG generation ([#538](https://github.com/ngx-formly/ngx-formly/issues/538)) ([9061311](https://github.com/ngx-formly/ngx-formly/commit/9061311))
* **bootstrap:** support Bootstrap 4 Beta ([#529](https://github.com/ngx-formly/ngx-formly/issues/529)) ([2b70567](https://github.com/ngx-formly/ngx-formly/commit/2b70567))
* **core:** rename package to `@ngx-formly` + follow Angular Package Format. ([#497](https://github.com/ngx-formly/ngx-formly/issues/497)) ([2197a51](https://github.com/ngx-formly/ngx-formly/commit/2197a51))
* **demo:** use angular-cli for demo-example ([#542](https://github.com/ngx-formly/ngx-formly/issues/542)) ([b8d6483](https://github.com/ngx-formly/ngx-formly/commit/b8d6483))
* **field:** remove deprecated `valid` prop. ([#537](https://github.com/ngx-formly/ngx-formly/issues/537)) ([88a9652](https://github.com/ngx-formly/ngx-formly/commit/88a9652))
* **fieldChanges:** remove FormlyPubSub in favor of fieldChanges option. ([#525](https://github.com/ngx-formly/ngx-formly/issues/525)) ([e78916f](https://github.com/ngx-formly/ngx-formly/commit/e78916f))
* **label:** append with an asterisk when required ([#523](https://github.com/ngx-formly/ngx-formly/issues/523)) ([bad3ecb](https://github.com/ngx-formly/ngx-formly/commit/bad3ecb))
* **material:** initial work for ui-material ([#534](https://github.com/ngx-formly/ngx-formly/issues/534)) ([11b8f9b](https://github.com/ngx-formly/ngx-formly/commit/11b8f9b))
* remove deprecated options. ([#507](https://github.com/ngx-formly/ngx-formly/issues/507)) ([6c46667](https://github.com/ngx-formly/ngx-formly/commit/6c46667))
* replace deprecated `Renderer` by `Renderer2` ([#498](https://github.com/ngx-formly/ngx-formly/issues/498)) ([0754b26](https://github.com/ngx-formly/ngx-formly/commit/0754b26))
* use `ng-template` for dynamic components ([#499](https://github.com/ngx-formly/ngx-formly/issues/499)) ([9203f1e](https://github.com/ngx-formly/ngx-formly/commit/9203f1e))
* **npm:** add publish script ([#510](https://github.com/ngx-formly/ngx-formly/issues/510)) ([0788a51](https://github.com/ngx-formly/ngx-formly/commit/0788a51))
* **npm:** allow angular v5. ([#520](https://github.com/ngx-formly/ngx-formly/issues/520)) ([1c6fb06](https://github.com/ngx-formly/ngx-formly/commit/1c6fb06))
* **npm:** update packages. ([#522](https://github.com/ngx-formly/ngx-formly/issues/522)) ([ecf5e0f](https://github.com/ngx-formly/ngx-formly/commit/ecf5e0f))
* **validation-message:** move FormlyValidationMessages into FormlyConfig ([#526](https://github.com/ngx-formly/ngx-formly/issues/526)) ([9b2e39f](https://github.com/ngx-formly/ngx-formly/commit/9b2e39f))


### BREAKING CHANGES

* **field:** `Field::valid` is no longer available, use `showError` instead.
* **validation-message:** removed FormlyValidationMessages
* **fieldChanges:** removed FormlyPubSub.
