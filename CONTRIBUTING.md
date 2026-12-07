# Contributing

We would love for you to contribute to `ngx-formly` and help make it even better than it is
today! As a contributor, here are the guidelines we would like you to follow:

 - [Code of Conduct](#coc)
 - [Question or Problem?](#question)
 - [Issues and Bugs](#issue)
 - [Feature Requests](#feature)
 - [Submission Guidelines](#submit)
 - [Coding Rules](#rules)
 - [Commit Message Guidelines](#commit)
 - [Contributing to Community](#community)

## <a name="coc"></a> Code of Conduct
Help us keep Formly open and inclusive. Please read and follow our [Code of Conduct][coc].

## <a name="question"></a> Got a Question or Problem?

Feel free to chat on [gitter](https://gitter.im/formly-js/ng2-formly) and raise questions on Stack overflow using `angular 2 formly` tag. We also support questions or problems from the [issues](https://github.com/ngx-formly/ngx-formly/issues)

## <a name="issue"></a> Found a Bug?
If you find a bug in the source code, you can help us by
[submitting an issue](#submit-issue) to our [GitHub Repository][github]. Even better, you can
[submit a Pull Request](#submit-pr) with a fix.


## <a name="feature"></a> Missing a Feature?
You can *request* a new feature by [submitting an issue](#submit-issue) to our GitHub
Repository. If you would like to *implement* a new feature, please submit an issue with
a proposal for your work first, to be sure that we can use it.
Please consider what kind of change it is:

* For a **Major Feature**, first open an issue and outline your proposal so that it can be
discussed. This will also allow us to better coordinate our efforts, prevent duplication of work,
and help you to craft the change so that it is successfully accepted into the project.
* **Small Features** can be crafted and directly [submitted as a Pull Request](#submit-pr).

## <a name="submit"></a> Submission Guidelines

### <a name="submit-issue"></a> Submitting an Issue

Before you submit an issue, please search the issue tracker, maybe an issue for your problem already exists and the discussion might inform you of workarounds readily available.

We want to fix all the issues as soon as possible, but before fixing a bug we need to reproduce and confirm it. In order to reproduce bugs we will systematically ask you to provide a minimal reproduction scenario using https://stackblitz.com. Having a live, reproducible scenario gives us wealth of important information without going back & forth to you with additional questions like:

- version of Angular used
- 3rd-party libraries and their versions
- and most importantly - a use-case that fails

A minimal reproduce scenario using https://stackblitz.com/ allows us to quickly confirm a bug (or point out coding problem) as well as confirm that we are fixing the right problem. If stackblitz is not a suitable way to demonstrate the problem (for example for issues related to our npm packaging), please create a standalone git repository demonstrating the problem.

We will be insisting on a minimal reproduce scenario in order to save maintainers time and ultimately be able to fix more bugs. Interestingly, from our experience users often find coding problems themselves while preparing a minimal example. We understand that sometimes it might be hard to extract essentials bits of code from a larger code-base but we really need to isolate the problem before we can fix it.

Unfortunately we are not able to investigate / fix bugs without a minimal reproduction, so if we don't hear back from you we are going to close an issue that don't have enough info to be reproduced.

You can file new issues by filling out our [new issue form](https://github.com/ngx-formly/ngx-formly/issues/new).


### <a name="submit-pr"></a> Submitting a Pull Request (PR)
Before you submit your Pull Request (PR) consider the following guidelines:

‼️‼️‼️  👉**Please follow [commit message conventions](#commit)**


### Development

1. run `npm install`
2. run `npm run demo`
3. write tests & code in TS goodness :-)
4. run `git add .`
5. run `npm run commit` and follow the prompt (this ensures that your commit message follows [our conventions](#commit)).
6. push your changes
7. create a PR with a link to the original issue
8. wait patiently :-)

The demo uses Angular's `application` builder. Run `npx ng build app --configuration production`
to build it into `demo/dist`. `npm run demo` serves it on port 4100.

To run the demo through [Portless](https://github.com/vercel-labs/portless), install dependencies
with `npm ci`, then run `pnpm dev` using pnpm 11 or newer. This regenerates the API
reference and serves the demo at `https://ngx-formly.localhost`. Git worktrees get their own
subdomain. Portless prints the URL when it starts; its first run may prompt for permission to
trust its local certificate and bind the HTTPS proxy port. The repository still uses npm and
`package-lock.json` for installs.

The API reference is generated from package entry points and their TypeScript declarations.
Run `npm run docs:api` after changing exported APIs or their comments. This refreshes
`demo/src/app/api/api.generated.json` and its navigation index; edit the source declarations,
not these generated files. `npm run demo` regenerates them before starting the server.
`npm run docs:check` checks freshness and the generator's coverage. `npm run docs:build`
regenerates the API reference and builds the documentation website. CI runs both checks.

Netlify uses the root `netlify.toml` to run `npm run build:mcp && npm run docs:build` and publish `demo/dist`.
It reads Node.js from `.node-version`; keep `NPM_VERSION` in `netlify.toml` aligned with
`packageManager` in `package.json`. The fallback to `index.html` lets Angular handle direct
links and page refreshes, including the published `/docs/...` URLs.

The public MCP service is built as `@ngx-formly/mcp`, with its Netlify adapter in
`demo/functions/mcp.ts`. The build writes the deployable function to `dist/functions`
and embeds Netlify's build-time preview URLs in its allowlist. Run `npm run mcp:serve`
for local review on port 4101 and `npm test -- --project mcp` for the Node tests.
The website and MCP package share the
Angular-independent rules in `src/validation/`. See [the MCP README](src/mcp/README.md)
for request limits, the tool contract, and packaging. Nothing is deployed by these commands.

The MCP documentation tools bundle the existing guides, generated API reference, and demo
exports. Edit those sources, then run `npm run build:mcp` to refresh the package snapshot.
Run `node --test build/mcp.test.mjs` after building to check content coverage and all four
tools from an installed tarball without Angular. No separate MCP content registry is maintained.

Pushing a `v*` tag builds and tests the tagged source once. Each npm package then has its
own publish job in `release.yml`. If one upload fails, the other jobs continue. Stable
versions use the `latest` npm dist-tag and prereleases use `next`.

After fixing a failed upload, select **Re-run failed jobs** in GitHub Actions. To resume a
partial release from an older workflow, run `gh workflow run release.yml --ref main`.
This builds the existing tag matching the version on `main`. Each job checks the npm
tarball's integrity before skipping an already published version. A mismatch fails that
job. Run `node --test build/publish.test.mjs` to test this behavior locally.

After every npm package succeeds, the separate `github-release` job publishes the matching version's
`CHANGELOG.md` entry as the GitHub release notes, including breaking changes and migration
links. The tag must already exist and match `package.json`; missing or empty entries fail
the job. Retries update the existing release, including a draft, and preserve its title
and assets. Prerelease versions are marked as prereleases.

If release notes fail, rerun only the failed `github-release` job. To repair notes locally
from the matching release checkout, set `GITHUB_REF_NAME` (for example, `v11.0.0`),
`GITHUB_REPOSITORY=ngx-formly/ngx-formly`, and `GITHUB_TOKEN` with Contents write access,
then run `npm run github-release`. This command only updates GitHub release metadata;
it does not publish npm packages. Run `node --test build/github-release.test.mjs` to check
the changelog extraction and mocked GitHub API requests.

After publishing a stable major release such as `v12.0.0`, the release workflow archives
the latest stable `v11.*` tag reachable from that release. It creates the `v11` branch
with Netlify build settings and an updated version menu, enables that branch in Netlify,
and waits for its deployment at `https://v11.formly.dev/`. Patch, minor, and prerelease
tags do not create archives. Existing archive branches are preserved when retrying.

Set the repository's GitHub Actions secret `NETLIFY_AUTH_TOKEN` to a Netlify token with
access to the `formly-dev` project. Its project ID is set in `.github/workflows/release.yml`.
The project must retain its existing automatic branch deploy subdomain setting,
`branch-name.formly.dev`, and Netlify DNS/TLS configuration. The workflow adds each new
archive to the allowed branches while preserving the production branch and other settings.
See the [Netlify API reference](https://open-api.netlify.com/#tag/Site/operation/updateSite).

If archiving fails after publication, rerun only the failed `archive-docs` job in GitHub
Actions.
Run `node --test build/archive-docs.test.mjs` to check the archive automation locally;
the tests use temporary Git repositories and mocked Netlify responses.

Guides and API pages share the documentation reader, including heading links, code copying,
the table of contents, source links, and previous/next navigation. Published `/docs/...` URLs
redirect to the corresponding app routes while keeping query parameters and heading fragments.

Example source tabs and StackBlitz exports share text imports such as
`import source from './app.component.ts?raw' with { loader: 'text' };`.
The `?raw` suffix provides string typings, and Angular's loader attribute imports the file's
contents. Use the imported string as `filecontent`; the example viewer adds syntax highlighting.

### Unit tests

Run `npm test` for the full Vitest suite or `npm run test:watch` while developing.
Pass a file or directory to narrow the run, for example:

```sh
npm test -- src/core/src/lib/services/formly.builder.spec.ts
npm test -- src/core
```

Angular tests use Happy DOM and resolve Formly imports directly to source. Schematic tests run
in Node and use `ts-node` to load their TypeScript factories. Use `vi.fn()` and `vi.spyOn()` for
mocks, and Vitest fake timers for timer-dependent tests. The test setup restores real timers
after each Angular test. Run `npm test -- --coverage` to generate an HTML report in `coverage/`.
SSR end-to-end tests remain available through `npm run e2e:ssr`.

### Package READMEs

Each published package has its own `README.md` in `src/core`, `src/mcp`, `src/schematics`, or
`src/ui/<theme>`. Keep installation, configuration, and supported fields specific to
that package. Use absolute URLs so links also work on npm.

`npm run build` copies these READMEs into the packages and checks that each built
package contains its source README. The root README is the repository overview.

## <a name="rules"></a> Coding Rules
To ensure consistency throughout the source code, keep these rules in mind as you are working:

* All features or bug fixes **must be tested** by one or more specs (unit-tests).
* All public API methods **must be documented**. (Details TBA).
* Follow the existing styles (we have an `.editorconfig` file)
* Document your changes in the README (try to follow the convention you see in the rest of the file)
* Create an example for the website that demonstrates your changes so people can see how your changes work

## <a name="commit"></a> Commit Message Guidelines

We have very precise rules over how our git commit messages can be formatted.  This leads to **more
readable messages** that are easy to follow when looking through the **project history**. We follow [`Angular` project Commit Guidelines](https://github.com/angular/angular/blob/master/CONTRIBUTING.md#commit)

## <a name="community"></a> Contributing to community

- Create plugins!
- Write blog posts!
- Record screencasts
- Write examples. The website is driven by examples.

[coc]: https://github.com/ngx-formly/ngx-formly/blob/master/CODE_OF_CONDUCT.md
[github]: https://github.com/ngx-formly/ngx-formly
