# Skills

Formly has two [agent skills](https://agentskills.io/). A skill gives a coding agent, such as Claude Code, Cursor or Copilot, instructions for a kind of task, which it follows in your project.

| Skill | Use it to |
| --- | --- |
| [`ngx-formly`](#ngx-formly) | Set up Formly, and build or fix forms with any UI library |
| [`ngx-formly-spartan`](#ngx-formly-spartan) | Create Formly field types and layout from your own spartan/ui components |

Run the install commands below in your project. They use the [skills CLI](https://github.com/vercel-labs/skills), which asks which agent you use and copies the skill to that agent's folder. Add `-g` to install a skill for all your projects.

## ngx-formly

```bash
npx skills add ngx-formly/ngx-formly --skill ngx-formly
```

The agent checks your installed versions and UI library first. The skill covers setup, field configuration, validation, conditional fields, custom types and wrappers, repeated sections, JSON Schema and Formly upgrades.

Example request:

> Use the ngx-formly skill to add a contact form with repeatable addresses, using this project's existing UI library. Keep address values when their section is hidden.

The skill works without the [MCP tools](https://formly.dev/guide/mcp). If you connect them too, the agent can also search the documentation, look up examples and check field configurations.

## ngx-formly-spartan

```bash
npx skills add ngx-formly/ngx-formly --skill ngx-formly-spartan
```

[spartan/ui](https://www.spartan.ng/) components live in your own project, so there is no `@ngx-formly` package for them. With this skill, your agent creates the Formly field types and a form-field wrapper around the components you have, including your changes to them. You own the code.

- **You pick the types.** If you don't name any, the agent lists the ones your components allow and asks.
- **Your components stay as they are.** The agent only writes the Formly code around them. If a type needs a component you don't have, it gives you the spartan command to add it.
- **The types are tested.** The agent adds specs to your project and runs them.
- **Your choices are saved.** `formly-spartan.json` holds the types you picked and any overrides, such as another output folder. The agent reads it the next time.

It covers form controls, and these layout components:

| Name | In a field config |
| --- | --- |
| `fieldset`, `card`, `collapsible` | A wrapper around a `fieldGroup`, with the title in `props.label` |
| `tabs`, `accordion` | A type that shows each `fieldGroup` entry as a tab or section, and marks the ones with an error |
| `separator` | A type that shows a line |
| `button` | A type that runs `props.onClick`, with its text in `props.text` |
| `input-group` | `props.addonLeft` and `props.addonRight` on the `input` type |

Set up spartan in your project first. [spartan's own skill](https://spartan.ng/documentation/skills) can help with that. Example request:

> Use the ngx-formly-spartan skill to set up Formly with the input, select and date picker types, and the card and tabs layout.

See the [Spartan demo](https://formly.dev/ui/spartan) for types made this way.
