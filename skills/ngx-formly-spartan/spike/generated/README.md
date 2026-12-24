# Components the agents created

> Evidence for the spike in ngx-formly/ngx-formly#4284. Remove the `spike` folder, and its entry in `eslint.config.js`, before the skill ships.

**If you are an agent using this skill, don't read or copy these files.** Create the components from the user's own helm, as [SKILL.md](../../SKILL.md) says.

Each folder holds what one agent wrote in its own workspace, given only the skill and the request "Set up ngx-formly in this app using our spartan/ui components". The code is unedited; only line endings were normalised. Each `.prettierrc` is the workspace's own, so the files keep its formatting. This repository's ESLint config ignores the folder, because some agents used their own app's selector prefix.

| Folder | Workspace |
| --- | --- |
| `angular-cli-default` | Angular CLI with spartan's stock helm. Unlike the customised and Nx runs, it came after the rule for group titles |
| `angular-cli-customised-helm` | Angular CLI with helm under `@acme/ui`, edited classes, and `hlmInput` renamed to `uiInput` |
| `nx` | Nx, with helm in `packages/ui` and a lint rule that enforces the `app` prefix |
| `angular-cli-other-controls` | Nine more form controls, added to an earlier stock workspace with the general rules. The six standard types there come from an earlier run. Includes the agent's entries in the controls spec |
| `earlier-angular-cli-default` | Stock helm again, from an earlier wording of the skill without the look rules |
| `earlier-angular-cli-config-overrides` | From the same earlier wording: a `formly-spartan.json` that sets another output folder and turns `multicheckbox` off |

The files don't compile here, because they import each workspace's helm. The agents' copies of the behaviour spec are left out. The `formly-spartan.json` files use the earlier form of `types`, an object instead of a list. The specs match the skill's spec at the time, apart from the changes listed in [SPIKE.md](../../SPIKE.md).
