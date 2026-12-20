---
name: ngx-formly-spartan
description: Set up ngx-formly field types and a form-field wrapper built on the project's own spartan/ui (helm) components. Use when a spartan/ui Angular project wants Formly forms, asks for a Formly spartan theme, or needs its generated Formly spartan types regenerated, extended or fixed.
license: MIT
---

# ngx-formly × spartan/ui

Create Formly field types and a form-field wrapper in the consuming project: six standard types, and a type for any other spartan form control the user wants. You write them around the project's own helm components, so Formly forms match the rest of its spartan UI and pick up the project's customisations. The project owns the code.

Read these before writing any code:

- [components.md](references/components.md): which components to create, and what each must do.
- [integration.md](references/integration.md): the rules that keep Formly and spartan in agreement.
- [config.md](references/config.md): the project config file.

## 1. Load the project config

Look for `formly-spartan.json` at the workspace root. If it exists, its values override the defaults in [config.md](references/config.md) and its `rules` apply to everything you generate. If it doesn't exist, this is a first run: use the defaults, and write the file in step 6.

## 2. Establish the setup

Inspect `package.json`, the lockfile and the app's existing Formly registration. Identify:

- the installed `@ngx-formly/core` version. If its `package.json` `exports` map has `./signals`, the project can use Signal Forms mode, and the behaviour spec covers both modes.
- whether the workspace uses Angular CLI (`angular.json`, no `nx.json`) or Nx (`nx.json`), and which application the forms belong to;
- the app's component selector prefix. If a lint rule (`@angular-eslint/component-selector`) enforces one, the default `selectorPrefix` becomes `<prefix>-formly-spartan`. `prefix` in `angular.json` or `project.json` alone doesn't count, because every CLI app has it;
- how Formly is registered (`provideFormlyCore` / `provideFormlyConfig`, or `FormlyModule.forRoot`). Also check whether another UI adapter, such as `withFormlyBootstrap()`, already registers the same type names.

If Formly isn't installed, install `@ngx-formly/core` with the project's package manager, at the major that matches the project's Angular version. Do this after step 3, so that nothing changes if you have to stop there.

## 3. Find spartan

Run spartan's read-only project summary with the workspace's runner:

- Angular CLI: `ng g @spartan-ng/cli:info --json`
- Nx: `npx nx g @spartan-ng/cli:info --json`

Use `config.importAlias`, `config.componentsPath` and `installedComponents` from the output. If the config file sets `helmImportAlias`, that value takes precedence. `installedComponents` can list components that have no folder (for example `popover`), so confirm each one under `componentsPath`.

spartan is set up when `versions.spartanBrain` isn't null and either `config.found` is true or the config file sets `helmImportAlias`. With only the alias, find the helm source through the `paths` in the project's tsconfig. Otherwise, **stop**. When `config.found` is false, the reported `componentsPath` and `importAlias` are only defaults, so don't use them. Ask the user either to set up spartan (spartan's own agent skill, or `ng g @spartan-ng/cli:init`, then `ui` for the components in step 4), or to point you at an existing helm library through `helmImportAlias`. Do not guess an alias or create helm components yourself.

## 4. Check the helm components

The standard types need these helm components:

| Formly type | helm components |
| --- | --- |
| wrapper (always) | `field`, `label` |
| `input` | `input` |
| `textarea` | `textarea` |
| `checkbox`, `multicheckbox` | `checkbox`, `label` |
| `radio` | `radio-group`, `label` |
| `select` | `select` |

The project may have other helm form controls. Find them as [components.md](references/components.md#any-other-form-control) describes. Create types for the ones the user asks for, or that the config turns on. Otherwise only list them in your report and offer to add them.

If a component is missing, list the `ui` commands (`ng g @spartan-ng/cli:ui <name>` or `npx nx g @spartan-ng/cli:ui <name>`). Run them only if the user agrees, because they write files and may install packages.

Then read each installed helm component's source under `componentsPath`. Note its selectors, inputs and outputs, and compare them with the helm contract in [integration.md](references/integration.md). Users may have edited their helm, so build on what is there, not on the stock names. Check selectors, not just class names: a wrong selector still compiles but renders an unstyled element. If something the rules need is missing, find another way to keep the rule. If there isn't one, tell the user which behaviour is affected; don't drop it silently.

## 5. Create the components

Write the wrapper, the field types and `withFormlySpartan()` into the output folder (`outputPath`, by default the app's source root plus `/app/formly`). There are no templates to copy: build each component from the helm source you just read.

1. Read [components.md](references/components.md) for what each component must do, and which files to create.
2. Start with the shared error state, the group and the wrapper, then the input. Get the behaviour spec's `input` block passing before you go on (step 7 explains how to set the spec up).
3. Add the other enabled types one at a time, running their `describe` block after each. Leave out disabled types, both their files and their registrations.
4. Add types for other form controls the same way, following [Any other form control](references/components.md#any-other-form-control). Write each one's entry in the controls spec first (step 7).
5. Follow the project's own style: its helm alias, `selectorPrefix`, `classPrefix`, the config's `rules`, and the conventions of nearby components. Directives take the camelCase form of `selectorPrefix`, for example `[formlySpartanFocus]`.
6. Run the project's formatter on the new files.

Keep the files self-contained. They import only Angular, `@ngx-formly/core`, `@ngx-formly/core/select`, `@spartan-ng/brain`, the helm alias and each other.

Don't add a demo form or route unless the user asks for one. Offer one in your report.

## 6. Register and record

- Add `...withFormlySpartan()` to the app's `provideFormlyCore([...])`. If Formly isn't registered yet, add `provideFormlyCore([...withFormlySpartan()])`. If another adapter already registers the same type names, ask which one should win; don't register both.
- Write or update `formly-spartan.json` at the workspace root. It records `generatedWith` and only the values that differ from the defaults (see [config.md](references/config.md)).

## 7. Verify

1. Copy [assets/formly-spartan.behaviour.spec.ts](assets/formly-spartan.behaviour.spec.ts) next to the created components and run the project's formatter on it. If you create types for other form controls, also copy [assets/formly-spartan.controls.spec.ts](assets/formly-spartan.controls.spec.ts) and add an entry to its `cases` for each of them.
2. Adapt only what the project requires:
   - Remove the `Signal Forms` mode if `@ngx-formly/core/signals` doesn't exist.
   - Remove the `describe` blocks for disabled types.
   - Adjust imports and the test runner's globals (for example `vi.fn` vs `jasmine.createSpy`).
   - If the project enforces a component selector prefix, rename the test hosts' selectors (`formly-spartan-behaviour-host` and `formly-spartan-controls-host`) to match.

   Never weaken or delete an assertion to make it pass. A failure means the component is wrong. In the controls spec you write the entries, so check them too: `shows` must read what the user sees, and `pick` must do what a user does. If helm itself makes a check impossible, leave it failing and report it.

   To run one `describe` block, filter by test name and check that tests really ran: a filter that matches nothing skips them all without failing. With `ng test` and Vitest, `--watch=false --filter='Forms.{1,5}input.{1,3}'` runs the `input` block.
3. Run the spec with the workspace's test command, then build and lint the app the way its CI does. Fix lint errors in the files you created. On Nx, add `--output-style=static` to see test counts and warnings. Using helm from the app there can break `@nx/enforce-module-boundaries` if the helm libraries have no tags. Tagging them is the workspace's policy, so report it and propose tags rather than changing them yourself.
4. If you can open a browser, check the look: put a temporary form that uses every type next to the same form written by hand with helm, compare them empty and with errors, then delete it. If you can't, say that the look is unchecked.
5. Report the files you created or changed, how Formly is registered, which checks ran, and any failures or rules you couldn't keep. App-level registration puts Formly and the field types in the initial bundle. If the build reports a budget warning, say so, and mention lazy registration with `provideFormlyConfig` in a feature route as an option.

## Updating the components

The project owns the files, and there are no migrations. To pick up a new version of this skill or of spartan, copy the new specs in first, keeping the project's own `cases`, and run them, then check the existing components against the rules. Change only what fails or breaks a rule, keep the project's own edits, and show the user the diff.
