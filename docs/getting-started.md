# Quick Start

Follow these steps to get started with Ngx Formly. Also check out our [demos](https://formly.dev/examples) for further examples.

<details>
  <summary>Watch the Formly introduction</summary>
  <iframe title="Introduction to Formly" width="560" height="315" src="https://www.youtube.com/embed/xNiCHsSAsXo" loading="lazy" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
</details>

### 1. Install Formly packages:

  - Installing with `ng add`:

    For standalone apps on Formly 11 or `12.0.0-next.0`, use the manual installation below. Those versions require an NgModule for `ng add`.

    ```bash
    ng add @ngx-formly/schematics --ui-theme=bootstrap
    ```

    With standalone support, `ng add` registers the providers shown below. In an NgModule app, it adds the corresponding module imports.

    - `ui-theme`: is an optional flag which allows choosing the UI theme to install along with the core package; choose one of the following themes:
      - `bootstrap`
      - `material`
      - `ng-zorro-antd`
      - `ionic`
      - `optimus-ui`
      - `primeng` (deprecated, [migrate to Optimus UI](https://github.com/ngx-formly/ngx-formly/blob/main/src/ui/optimus-ui/README.md#migrate-from-primeng))
      - `kendo`
      - `nativescript`

  - Installing with `npm`:
    ```bash
    npm install @angular/forms @ngx-formly/core @ngx-formly/bootstrap --save
    ```
    - To try Formly v12, follow the [prerelease instructions](https://github.com/ngx-formly/ngx-formly/blob/release/v12/UPGRADE-12.0.md#try-the-v12-prerelease) to pin core and the adapter to the same version.
    - Replace `bootstrap` with your UI theme from the list above. For Optimus UI, follow the [installation and provider setup](https://github.com/ngx-formly/ngx-formly/blob/main/src/ui/optimus-ui/README.md#installation).

  > **Using spartan/ui?** It has no theme package, because its components live in your own project. Add the [ngx-formly-spartan skill](https://formly.dev/guide/skills#ngx-formly-spartan) instead:
  >
  > ```bash
  > npx skills add ngx-formly/ngx-formly --skill ngx-formly-spartan
  > ```
  >
  > Then ask your coding agent for the field types you need. It installs Formly, creates the types around your components and registers them. See the [Spartan demo](https://formly.dev/ui/spartan).

  If you installed the packages with npm, add the following provider to the existing `providers` array in `app.config.ts`. Skip this step if `ng add` already registered Formly.

```ts
import { ApplicationConfig } from '@angular/core';
import { provideFormlyCore, withFormlyFieldExpression } from '@ngx-formly/core';
import { withFormlyBootstrap } from '@ngx-formly/bootstrap';

export const appConfig: ApplicationConfig = {
  providers: [
    provideFormlyCore([
      withFormlyFieldExpression(),
      ...withFormlyBootstrap(),
    ]),
  ],
};
```

### 2. add `<formly-form>` inside the `form` tag to your `AppComponent` template:

  ```html
  <form [formGroup]="form" (ngSubmit)="onSubmit(model)">
    <formly-form [form]="form" [fields]="fields" [model]="model"></formly-form>
    <button type="submit" class="btn btn-default">Submit</button>
  </form>
  ```

  The `<formly-form>` component is the main container of the form, which will build and render form fields, it accept the following inputs:

  - `fields`: The field configurations for building the form.
  - `form`: The form instance which allow to track model value and validation status.
  - `model`: The model to be represented by the form.

  For more details check [Properties and Options](./guide/properties-options).

### 3. Configure our defined form:

  ```ts
  import { Component } from '@angular/core';
  import { FormGroup, ReactiveFormsModule } from '@angular/forms';
  import { FormlyForm, FormlyFieldConfig } from '@ngx-formly/core';

  @Component({
    selector: 'app',
    template: `
      <form [formGroup]="form" (ngSubmit)="onSubmit(model)">
        <formly-form [form]="form" [fields]="fields" [model]="model"></formly-form>
        <button type="submit" class="btn btn-default">Submit</button>
      </form>
    `,
    imports: [ReactiveFormsModule, FormlyForm],
  })
  export class AppComponent {
    form = new FormGroup({});
    model = { email: 'email@gmail.com' };
    fields: FormlyFieldConfig[] = [
      {
        key: 'email',
        type: 'input',
        props: {
          label: 'Email address',
          placeholder: 'Enter email',
          required: true,
        }
      }
    ];

    onSubmit(model: { email: string }) {
      console.log(model);
    }
  }
  ```

  That's it, the above example will render an email input 
  that is marked required and filled with 'email@gmail.com' value.

  <div align="center">
    <iframe width="560" height="315" src="https://stackblitz.com/edit/formly-starter-example?ctl=1&embed=1&file=src/app/app.component.html&hideExplorer=1&hideNavigation=1&view=preview"></iframe>
  </div>

  From there, it's just JavaScript. Allowing for DRY, maintainable, reusable forms.

<hr />

To learn more, check out the [Formly @eggheadio course 🔥](https://egghead.io/playlists/configuration-based-reactive-angular-forms-with-ngx-formly-465f) by Juri Strumpflohner ([Twitter](https://twitter.com/juristr) - [Blog](https://juristr.com/blog)).
