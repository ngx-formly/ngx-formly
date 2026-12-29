---
name: ngx-formly-spartan
description: Set up ngx-formly field types, a form-field wrapper and layout (cards, tabs, accordions) built on the project's own spartan/ui (helm) components. Use when a spartan/ui Angular project wants Formly forms, asks for a Formly spartan theme, or needs its generated Formly spartan types regenerated, extended or fixed.
license: MIT
---

# ngx-formly × spartan/ui

Create Formly field types and a form-field wrapper in the consuming project, for the spartan form controls and layout components the user picks. You write them around the project's own helm components, so Formly forms match the rest of its spartan UI and pick up the project's customisations. The project owns the code.

This skill covers form controls (components that hold a value), and the layout and add-on components listed in [layout.md](references/layout.md#what-the-user-can-pick). It has no rules or checks for others, such as tables or dialogs. If the user asks for one, say so, and don't present it as covered by this skill.

Read these before writing any code:

- [components.md](references/components.md): which components to create, and what each must do.
- [integration.md](references/integration.md): the rules that keep Formly and spartan in agreement.
- [layout.md](references/layout.md): the rules for layout, buttons and input add-ons. Read it when the user picks one of those.
- [config.md](references/config.md): the project config file.

## 1. Load the project config

Look for `formly-spartan.json` at the workspace root. If it exists, its values override the defaults in [config.md](references/config.md) and its `rules` apply to everything you generate. If it doesn't exist, this is a first run: use the defaults, and write the file in step 6.

## 2. Establish the setup

Inspect `package.json`, the lockfile and the app's existing Formly registration. Identify:

- the installed `@ngx-formly/core` version. If its `package.json` `exports` map has `./signals`, the project can use Signal Forms mode, and the behaviour spec covers both modes.
- whether the workspace uses Angular CLI (`angular.json`, no `nx.json`) or Nx (`nx.json`), and which application the forms belong to;
- the app's component selector prefix. If a lint rule (`@angular-eslint/component-selector`) enforces one, the default `selectorPrefix` becomes `<prefix>-formly-spartan`. `prefix` in `angular.json` or `project.json` alone doesn't count, because every CLI app has it;
- how Formly is registered (`provideFormlyCore` / `provideFormlyConfig`, or `FormlyModule.forRoot`). Also check whether another UI adapter, such as `withFormlyBootstrap()`, already registers the same type names.

If Formly isn't installed, install `@ngx-formly/core` with the project's package manager, at the major that matches the project's Angular version. Do this only once the user has picked their types in step 4, so that nothing changes if you have to stop before that.

## 3. Find spartan

Run spartan's read-only project summary with the workspace's runner:

- Angular CLI: `npx ng g @spartan-ng/cli:info --json`
- Nx: `npx nx g @spartan-ng/cli:info --json`

If the command fails because `@spartan-ng/cli` isn't installed, don't install it just for this. Without a `helmImportAlias` in the config file, treat spartan as not set up. With one, read the alias from the tsconfig and the brain version from the project's `package.json` and lockfile instead.

Use `config.importAlias`, `config.componentsPath` and `installedComponents` from the output. If the config file sets `helmImportAlias`, that value takes precedence. `installedComponents` isn't exact: it can list components that have no folder (for example `popover`) and miss ones that do (for example `native-select`). The folders under `componentsPath` decide.

spartan is set up when `versions.spartanBrain` isn't null and either `config.found` is true or the config file sets `helmImportAlias`. With only the alias, find the helm source through the `paths` in the project's tsconfig. Otherwise, **stop**. When `config.found` is false, the reported `componentsPath` and `importAlias` are only defaults, so don't use them. Say what you found, that nothing changed, and ask the user either to set up spartan (with spartan's own agent skill, or by installing `@spartan-ng/cli` and running its `init`, then `ui` for the components in step 4), or to point you at an existing helm library through `helmImportAlias`, which also needs `@spartan-ng/brain` installed. Do not guess an alias or create helm components yourself.

## 4. Let the user pick the types

No type is created by default. If the user already named the types they want, or the config lists them in `types`, use those. Otherwise:

1. Find the form controls in the project's helm, as [components.md](references/components.md#find-the-form-controls) describes, and the layout components it has from [layout.md](references/layout.md#what-the-user-can-pick).
2. Show the user the Formly types and wrappers they can have from those, with the layout ones listed separately, and ask which ones to create. You can suggest a starting set. Mention that spartan may have more components, which its CLI can add first.
3. If you can't ask, stop here with that list. Don't pick for them.

The wrapper and the group are always created, because every type needs them. These are the helm components behind the most common types. For any other type, it's the control itself and what its source imports.

| Formly type | helm components |
| --- | --- |
| wrapper and group (always) | `field`, `label` |
| `input` | `input` |
| `textarea` | `textarea` |
| `checkbox`, `multicheckbox` | `checkbox`, `label` |
| `radio` | `radio-group`, `label` |
| `select` | `select` |

The helm components behind each layout pick are in [layout.md](references/layout.md#what-the-user-can-pick).

If a component that a picked type needs is missing, list the `ui` commands (`npx ng g @spartan-ng/cli:ui <name>` or `npx nx g @spartan-ng/cli:ui <name>`). Run them only if the user agrees, because they write files and may install packages. If you can't ask, create the other picked types and report this one with its command. helm components always come from spartan's CLI: never write or copy one yourself. What you write is only the Formly layer that imports them.

Then read each installed helm component's source under `componentsPath`. Note its selectors, inputs and outputs, and compare them with the helm contract in [integration.md](references/integration.md), or in [layout.md](references/layout.md#helm-contract) for layout. Users may have edited their helm, so build on what is there, not on the stock names. Check selectors, not just class names: a wrong selector still compiles but renders an unstyled element. If something the rules need is missing, find another way to keep the rule. If there isn't one, tell the user which behaviour is affected; don't drop it silently.

## 5. Create the components

Write the wrapper, the field types and `withFormlySpartan()` into the output folder (`outputPath`, by default the app's source root plus `/app/formly`). There are no templates to copy: build each component from the helm source you just read.

1. Read [components.md](references/components.md) for what each component must do, and which files to create.
2. Start with the shared error state, the group and the wrapper, then the simplest type the user picked. Get its checks passing before you go on (step 7 explains how to set the specs up).
3. Add the other picked types one at a time, running their checks after each. Write each type's entry in the controls spec first.
4. Then add the layout types and wrappers, one at a time, as [layout.md](references/layout.md) describes.
5. Some types have their own section in components.md. For any other, follow [Any other form control](references/components.md#any-other-form-control).
6. Follow the project's own style: its helm alias, `selectorPrefix`, `classPrefix`, the config's `rules`, and the conventions of nearby components. Directives take the camelCase form of `selectorPrefix`, for example `[formlySpartanFocus]`.
7. Run the project's formatter on the new files.

Keep the files self-contained. They import only Angular, `@ngx-formly/core`, `@ngx-formly/core/select`, `@spartan-ng/brain`, the helm alias, the icon package helm uses and each other.

Don't add a demo form or route unless the user asks for one. Offer one in your report.

## 6. Register and record

- Add `...withFormlySpartan()` to the app's `provideFormlyCore([...])`. If Formly isn't registered yet, add `provideFormlyCore([...withFormlySpartan()])`. If another adapter already registers the same type names, ask which one should win; don't register both.
- Write or update `formly-spartan.json` at the workspace root. It records `generatedWith` and only the values that differ from the defaults (see [config.md](references/config.md)).

## 7. Verify

1. Copy the specs next to the created components and run the project's formatter on them:
   - [assets/formly-spartan.controls.spec.ts](assets/formly-spartan.controls.spec.ts) has the checks that are the same for every type that holds a value. Copy it only if the user picked one: with only layout, its `cases` would be empty, and Vitest fails on that. Give each of those types an entry in its `cases`, and remove the example entries you don't need. A type with a second mode, such as `number` for the input or `multiple` for the select, gets an entry for each mode. Other aliases don't need one.
   - [assets/formly-spartan.behaviour.spec.ts](assets/formly-spartan.behaviour.spec.ts) checks the group, and has more checks for the types with their own section in components.md.
   - [assets/formly-spartan.layout.spec.ts](assets/formly-spartan.layout.spec.ts) checks the layout types and wrappers. Copy it only if the user picked one. It brings its own plain control, so it doesn't depend on the other types, except that `input-group` needs `input`.
2. Adapt only what the project requires:
   - Remove the `Signal Forms` mode if `@ngx-formly/core/signals` doesn't exist.
   - In the behaviour and layout specs, remove the `describe` blocks for what the user didn't pick, and the helpers only they use. Keep `group`.
   - Adjust imports and the test runner's globals (for example `vi.fn` vs `jasmine.createSpy`).
   - If the project enforces a component selector prefix, rename the test hosts' selectors (`formly-spartan-behaviour-host`, `formly-spartan-controls-host`, and the three in the layout spec) to match.

   Never weaken or delete an assertion to make it pass. A failure means the component is wrong. In the controls spec you write the entries, so check them too: `shows` must read what the user sees, and `pick` must do what a user does. If helm itself makes a check impossible, leave it failing and report it.

   To run one `describe` block, filter by test name and check that tests really ran: a filter that matches nothing skips them all without failing. With `ng test` and Vitest, `--watch=false --filter='Forms.{1,5}input.{1,3}'` runs the behaviour spec's `input` block.
3. Run the spec with the workspace's test command, then build the app, and lint it if it has a lint target, the way its CI does. Fix lint errors in the files you created. On Nx, add `--output-style=static` to see test counts and warnings. Using helm from the app there can break `@nx/enforce-module-boundaries` if the helm libraries have no tags. Tagging them is the workspace's policy, so report it and propose tags for all the helm libraries, because they import each other. Don't change them yourself.
   Then check that Tailwind reads the new files: add a class to one of them that nothing else in the project uses, such as `pt-[13.7px]`, build, look for it in the built CSS, and remove it again. helm's own classes prove nothing about the new files. If it isn't, the forms are unstyled, and closed sections may stay visible. The specs can't see that, so report it.
4. If you can open a browser, check the look: put a temporary form that uses every type next to the same form written by hand with helm, compare them empty and with errors, then delete it. For layout, also check a failed submit with the error in a closed tab or section, and the keyboard inside an accordion. If you can't, say that the look is unchecked.
5. Report the files you created or changed, the form controls and layout components in helm that don't have a type yet, how Formly is registered, which checks ran, and any failures or rules you couldn't keep. App-level registration puts Formly and the field types in the initial bundle. If the build reports a budget warning, say so, and mention lazy registration with `provideFormlyConfig` in a feature route as an option.

## Adding a type later

Run the same steps for the new type only. Reuse the wrapper, the shared files and the registration that are already there, and add the type to `types` in the config.

## Updating the components

The project owns the files, and there are no migrations. To pick up a new version of this skill or of spartan, copy the new specs in first, keeping the project's own `cases`, and run them, then check the existing components against the rules. Change only what fails or breaks a rule, keep the project's own edits, and show the user the diff.
