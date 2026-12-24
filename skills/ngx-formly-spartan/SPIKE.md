# Spike results: ngx-formly × spartan/ui agent skill

> Spike notes for ngx-formly/ngx-formly#4284. Remove this file, or move it into the docs, before the skill ships.

**Question:** can an agent produce a correct and repeatable Formly↔spartan integration from a skill alone?

**Setup:**
- Branch `spike/spartan-skill`, created from `release/v12`.
- `@ngx-formly/core` built locally from that branch.
- spartan 1.11.3 (`@spartan-ng/brain`, CLI and helm), Angular 22, Tailwind 4.
- Each matrix run used a fresh `general-purpose` agent, given only the workspace, the skill path and the request "Set up ngx-formly in this app using our spartan/ui components". It couldn't ask questions.

## Result

Yes, in these runs. Given only the skill, agents wrote working wrappers and field types for stock helm, customised helm and Nx, and the resulting form looks like one written by hand with spartan. Their code is in [spike/generated](spike/generated).

### The six standard types

| Workspace | Behaviour spec | Build | Lint |
| --- | --- | --- | --- |
| Angular CLI, stock helm, twice | 122/122 both times | Passed | No lint target |
| Angular CLI, customised helm | 122/122 | Passed | No lint target |
| Nx | 122/122, plus the app's own 6 | Passed | 11 `@nx/enforce-module-boundaries` errors |

- These numbers come from rerunning the skill's spec, the build and lint after each agent finished, not from the agents' reports. The spec has 61 tests and runs in Reactive Forms and Signal Forms mode.
- No agent reported a failing test or a compile error on the way. One discarded the output of its first run, so that result is unknown.
- Every build also warned that the initial bundle is over 500 kB. See the open questions.
- The Nx lint errors come from spartan's untagged helm libraries. The skill has the agent report them, not fix them.
- In the customised workspace, the agent found the renamed `uiInput` selector by reading the helm source.
- The only edits to the spec were formatting and, on Nx, the test host's selector for its lint rule.
- All four runs came before the general rules for [other form controls](#other-form-controls), and **the six standard types haven't been created again since**. The second stock run had every rule for the standard types. The other three came just before the last additions to `components.md`: the rule for group titles (see below), the spacing of multicheckbox options, and `hideLabel: false` on a checkbox. So the customised and Nx components still have red group titles on error.
- **Repeatability:** the two stock runs passed the same spec, and apart from the group titles their forms look the same. Their code differs in every file, mostly in names and structure, and again most in the select (about 190 changed lines). `spike/generated` has the second run.

### Look and feel

[spike/comparison](spike/comparison) puts a form written by hand, following spartan's own form examples, next to the same form from the agent's components in the stock workspace.

Comparing them showed a gap that no test had caught. The controls matched, but the fields touched each other, option labels were bold, and group descriptions were below the options. The skill now has rules for all three, and the spec checks the first and the last.

With the rules in place, the two forms match in position (within 1.5 px with errors showing), size, font weight and colour. In the first stock run, the title of an invalid radio or checkbox group still turned red, which it doesn't in spartan's examples. The skill now has a rule for that, and a new agent followed it. The screenshots show that agent's unedited components. The spec doesn't check the title colour.

One difference remains: without errors, a description under a control sits 4 px lower, and so does what follows it. helm tightens a description only when an error element follows it, and Formly adds that element only when there is an error.

Only the stock workspace was compared in a browser, and only by looking and measuring. Keyboard, focus and the open select list were checked in jsdom.

### Other form controls

spartan has more form controls than the six standard types, and it keeps adding them. Describing each one in the skill would never end, so the skill now has general rules instead: how to find a form control, what to look for in its source, and which rule each behaviour needs. A shared spec (`assets/formly-spartan.controls.spec.ts`) runs the same checks on every control.

To test this, two fresh agents got the same request for nine controls: switch, slider, native select, toggle group, OTP input, combobox, autocomplete, date picker and date range picker. The skill names none of them.

| Skill | Independent checks |
| --- | --- |
| Before the general rules | 252/268 |
| With the general rules | 268/268 |

- The independent checks are the shared spec with entries written by us, not by the agent. The second agent's own suite, including its own entries, also passed (534/534), and the build passed.
- The first agent's autocomplete stored an option's label instead of its value, and its toggle group never showed an option with the value `null` as selected. Both now have a rule or a check, and the second agent got both right.
- In a browser, the controls match raw spartan in size, colour and position within each field (errors showing). The exception is an invalid toggle group: its options turn red, because helm has a style for that which raw spartan never triggers.
- Dragging the slider, picking in the combobox and autocomplete by keyboard, and picking a date also worked in a browser.
- Known limits: date pickers need `Date` values, an empty slider looks like one at its minimum, and all nine together add about 255 kB to the initial bundle.
- This was one run per version, on stock helm only. Afterwards the second agent's remarks led to small additions about popups, touched state, limits and naming spec entries. **No agent has run those yet.**
- For a new control, the agent writes both the component and its entry in the shared spec, so it can get both wrong in the same way.

### Changes after the maintainer's feedback

- **No standard set.** Every run above created six types by default. The skill now creates only the types the user picks, and the config lists them in `types`. **No agent has run this version yet.**
- **The specs work for any selection.** The shared checks now cover every type, and the group checks no longer need an `input`. We ran them on components from earlier runs: all six types (332 passed, 2 skipped because `updateOn` doesn't apply to a multicheckbox), only `select` (78 passed), and the nine other controls (856 passed, including the behaviour spec and both sets of entries).
- **helm still comes from spartan's CLI.** The skill never writes or copies helm or brain code. It writes only the Formly components that import it.

### Can Formly's own schematic do this?

Not today. We ran `ng add @ngx-formly/schematics@next` (12.0.0-next.0) on new Angular 22 apps, and the schematic from this branch on the standalone one:

| App | Result |
| --- | --- |
| Standalone, the default for new apps | Fails with "Could not find an NgModule". It adds only the schematics package and registers nothing. Same with this branch. |
| NgModule, `--ui-theme=bootstrap` | Works. Formly is installed and registered, and the app builds. |
| `--ui-theme=spartan` | Rejected, because spartan isn't in the list of themes. |

A theme in that list is an npm package to install, which doesn't exist for spartan. The schematic could still install and register Formly for standalone apps, and leave the field types to the skill.

### Earlier run of this approach

The skill's wording before the look rules was run on more workspaces, with a spec of 106 tests:

| Workspace | Behaviour spec | Build |
| --- | --- | --- |
| Angular CLI, stock helm, twice | 106/106 both times | Passed |
| Angular CLI, customised helm | 106/106 | Passed |
| Angular CLI, config overrides (`outputPath`, `multicheckbox: false`) | 98/98, without the multicheckbox block | Passed |
| Nx | 106/106, plus the app's own 6 | Passed |
| spartan not installed | Stopped at step 3, changed nothing and asked how to continue | |

- The config override and "not installed" cases haven't been rerun with the final skill.
- **Repeatability:** the two stock runs behaved the same in the spec, but their code differed in every file. The select differed most, by about 200 lines. Reviewing one run therefore doesn't review the next; the behaviour spec is what keeps them equivalent.
- Four of the five agents hit a compile error on the select item's protected `select()`, two hit one on the checkbox, and one had a failing test because spartan passes the whole list to `itemToString`. They fixed these themselves, and the skill now covers the select ones.
- A usage limit interrupted the first four runs. The agents continued with their context and files intact.

## Earlier version of the skill

The first version shipped finished components in `assets/templates`, which agents copied and adapted. That isn't what was agreed on the issue, so the templates are gone. The skill now says what each component must do (`references/components.md`) and which rules it must keep (`references/integration.md`), and the agent writes the components.

The rest of this file is about that first version. Its findings are where most of the rules come from.

## Reference implementation

The templates in `assets/templates` were written by hand first and checked against the behaviour spec (`assets/formly-spartan.behaviour.spec.ts`). The spec has 22 tests and runs in both Reactive Forms and `provideFormlySignals()` mode, so 44 in total. It has grown since; see [Review after the spike](#review-after-the-spike).

Integration findings from building the reference implementation:

1. **Who decides errors.** spartan's `ErrorStateMatcher` caches its result. It recomputes only on control events, on form submit or reset, or when a signal it reads changes. A matcher that reads Formly's `showError` directly went stale for `validation.show` and custom `showValidation`. The fix is a base class that mirrors `showError` into a signal in `ngDoCheck`, plus a matcher that reads the signal. With that in place, no `forceInvalid` bindings are needed on controls that have a `formControl`.
2. **`hlmInput` overrides Formly's id.** `BrnInput` assigns `brn-input-N`, which replaces the id `formlyAttributes` sets, so the label's `for` points at nothing. The templates bind `[id]="id"`.
3. **Focus on composite controls.** `formlyAttributes` listens for non-bubbling `focus`/`blur` on its host. Checkbox, radio, select and multicheckbox focus an inner element, so `props.focus` and `field.focus` never fired. The templates forward `focusin`/`focusout` through a small helper.
4. **Linking errors for screen readers.** `hlm-select-trigger` has no `aria-describedby` input, and multicheckbox options have no form control for spartan to track. The wrapper registers Formly's error id with `BrnFieldA11yService`, and spartan adds it to every control's `aria-describedby`.
5. Formly's v12 Signal Forms mode needed no changes to the field types. `[formControl]` bound to `FormlySignalFormControl` works with every helm control.

## Round 1 matrix

| Workspace | Result |
| --- | --- |
| Angular CLI, default spartan, run 1 | 44/44, build passed |
| Angular CLI, default spartan, run 2 | 44/44, build passed |
| Angular CLI, default spartan, run 3 | 44/44, build passed |
| Customised helm (`@acme/ui` in `libs/acme-ui`, `hlmInput` renamed to `uiInput`, classes edited) | 44/44, build passed. The agent adapted `input.type.ts` to `uiInput`. |
| Config overrides (`outputPath: src/app/shared/forms`, `multicheckbox: false`) | 42/42, build passed. Both overrides were honoured, and the multicheckbox describe block was removed. |
| spartan missing | Stopped at step 3 with no files changed, and asked the right question. |

**Repeatability (runs 1–3):** 10 of the 11 generated files, `app.config.ts` and `formly-spartan.json` were byte-identical. The only difference was `select.type.ts`, and that came from a mistake in the skill: its helm contract listed an `aria-describedby` input on `hlm-select-trigger`, which stock spartan 1.11.3 doesn't have. Each run handled it differently:
- run 1 kept the stray binding;
- run 2 removed it and added a comment;
- run 3 registered the id with `BrnFieldA11yService` itself, which is the fix later adopted.

The behaviour spec didn't check that, so it passed every time.

**Skill fixes from round 1:**
- The wrapper registers the error id with spartan's a11y service, and the per-control `aria-describedby` bindings are gone.
- The spec now asserts `aria-describedby` on the select, checkbox and radio.
- The contract is corrected, and the skill says what to do when stock helm differs from the contract.
- Clearer wording on what counts as "spartan installed", the import allow-list, running the project's formatter, placeholder Formly versions in `generatedWith`, the bundle budget, and not adding a demo form.

## Round 2 (after the fixes)

| Workspace | Result |
| --- | --- |
| Angular CLI, default spartan (rerun) | 44/44, build passed. The helm matched the corrected contract, so no adaptations were needed. |
| Customised helm (rerun) | 44/44, build passed. `uiInput` was adapted again; nothing else changed. |
| Nx 24 (`angular-monorepo`, app `shop`, helm in `packages/ui`) | 44/44 behaviour tests plus the app's 6, build passed. The agent derived `selectorPrefix: app-formly-spartan` from the app's lint rule. |

Round 2 also turned up these issues, now fixed in the skill:
- **Lint.** `nx lint shop` failed. Fixed: the spec is now lint-clean, step 7 runs lint, and the selector prefix comes from the project.
- **NG8107.** The wrapper template triggered this warning on `formControl?.disabled`. Fixed.

One lint failure remains, and it's intended: 10 `@nx/enforce-module-boundaries` errors, because spartan generates helm libraries without Nx tags. Tagging is workspace policy, so the skill reports it and proposes tags rather than changing them.

## Review after the spike

A code review of the templates found gaps that the 44-test spec didn't cover, so the runs above passed despite them. Each one was reproduced in the reference project, then fixed and covered by a new test:

- `number` and `integer` fields wrote strings to the model.
- The select ignored grouped options, `multiple` and `compareWith`, couldn't show or fully select options with an empty value, and wasn't marked touched on blur.
- `props.change` never fired, and `field.focus = true` did nothing, on the checkbox, multicheckbox, radio and select.
- `aria-label` and `tabindex` didn't reach the checkbox and select buttons.
- `props.allowHtml` was ignored.
- An `input` test depended on the `checkbox` type, so it failed when that type was turned off.

A second review found seven more, also reproduced and now covered by a rule and a test:

- Clicking a radio field's label selected its first option.
- Opening an empty select crashed a `compareWith` that reads a property of both values.
- Typing a space in an option name could pick an empty option.
- `tabindex` landed on the radio and multicheckbox group instead of the options.
- The select showed raw values while its options were loading.
- `field.focus = true` was lost when options loaded later.
- `props.change` missed a change back to the committed value with `updateOn: 'submit'`.

The first set of fixes was checked in the reference project (Angular CLI, default spartan) and in the Nx app. The second was checked in the reference project, with components written to the current rules.

## Open questions for the maintainers

- spartan supports the two latest Angular majors (22 until May 2027). The skill defers to spartan's own tooling for setup (`init` and `ui`) and doesn't repeat it.
- Nx: spartan generates helm libraries without tags, so module-boundary rules fail as soon as an app uses helm. Should the skill propose specific tags (`scope:shared`, `type:ui`)?
- App-level registration pushed a fresh Angular CLI app over its 500 kB initial bundle warning (≈ 580 kB). The skill mentions lazy registration.
- Should agents show required state on the radio group and select with `aria-required`? spartan doesn't, and the agents each handled it differently.
- Should `formlyAttributes` support composite controls in core, for example by listening for `focusin`/`focusout`, or by targeting an inner element? That would make the focus and attribute rules unnecessary.
- A shared registry with ng-forge: the generation steps (detect, check the contract, create, verify) contain nothing specific to Formly and could move to a shared registry later.
