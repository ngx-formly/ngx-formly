import { SchematicTestRunner, UnitTestTree } from '@angular-devkit/schematics/testing';
import { join } from 'path';
import { createWorkspace, getTestProjectPath } from '../../utils/testing';
import { Schema } from './schema';
import { findModuleFromOptions } from '../../utils/ast';

describe('ng-add-schematic', () => {
  const COLLECTION_PATH = join(__dirname, '../collection.json');
  const projectPath = getTestProjectPath();

  let runner: SchematicTestRunner;
  let appTree: UnitTestTree;

  beforeEach(async () => {
    runner = new SchematicTestRunner('schematics', COLLECTION_PATH);
    appTree = await createWorkspace(runner, appTree);
  });

  it('should update package.json', async () => {
    const tree = await runner.runSchematic('ng-add', {}, appTree);
    const packageJson = JSON.parse(tree.get('/package.json').content.toString());

    expect(packageJson.dependencies['@angular/forms']).toBeDefined();
    expect(packageJson.dependencies['@ngx-formly/core']).toBe('12.0.0-next.0');
  });

  it('should report when module discovery returns no module', async () => {
    await expect(findModuleFromOptions(appTree, { name: 'formly', project: 'formly', skipImport: true })).rejects.toThrow(
      'Could not find an NgModule to configure Formly.',
    );
  });

  it('should add Angular 22 forms when missing', async () => {
    const packageJson = JSON.parse(appTree.readContent('/package.json'));
    delete packageJson.dependencies['@angular/forms'];
    appTree.overwrite('/package.json', JSON.stringify(packageJson));

    const tree = await runner.runSchematic('ng-add', {}, appTree);
    const updatedPackageJson = JSON.parse(tree.readContent('/package.json'));

    expect(updatedPackageJson.dependencies['@angular/forms']).toBe('^22.0.0');
  });

  it('should not add a theme by default to package.json', async () => {
    const tree = await runner.runSchematic('ng-add', {}, appTree);
    const packageJson = JSON.parse(tree.get('/package.json').content.toString());

    // @TODO: list of themes should probably be retrieved from some config file
    ['material', 'bootstrap', 'ionic', 'optimus-ui', 'primeng', 'kendo', 'ng-zorro-antd'].forEach(theme => {
      expect(packageJson.dependencies[`@ngx-formly/${theme}`]).toBeUndefined();
    });
  });

  it('should skip package.json and installation even when adding a UI module', async () => {
    const options = { skipPackageJson: true, uiTheme: 'bootstrap' } as Schema;
    const original = appTree.readContent('/package.json');
    const tree = await runner.runSchematic('ng-add', options, appTree);

    expect(tree.readContent('/package.json')).toBe(original);
    expect(runner.tasks).toHaveLength(0);
    expect(tree.readContent(`${projectPath}/src/app/app-module.ts`)).toContain('FormlyBootstrapModule');
  });

  it('should add to root app module', async () => {
    const tree = await runner.runSchematic('ng-add', {}, appTree);

    const content = tree.readContent(`${projectPath}/src/app/app-module.ts`);
    expect(content).toMatch(
      // eslint-disable-next-line:trailing-comma
      /import { FormlyModule } from '@ngx-formly\/core';/
    );
    expect(content).toMatch(
      // eslint-disable-next-line:trailing-comma
      /FormlyModule.forRoot/
    );
    expect(content).toMatch(
      // eslint-disable-next-line:trailing-comma
      /import { ReactiveFormsModule } from '@angular\/forms';/
    );
    expect(content).toMatch(
      // eslint-disable-next-line:trailing-comma
      /ReactiveFormsModule/
    );
  });

  it.each(['bootstrap', 'material', 'ionic', 'optimus-ui', 'primeng', 'kendo', 'ng-zorro-antd', 'nativescript'])(
    'should install %s with the same version as core',
    async (uiTheme) => {
      const tree = await runner.runSchematic('ng-add', { uiTheme }, appTree);

      const packageJson = JSON.parse(tree.get('/package.json').content.toString());

      expect(packageJson.dependencies[`@ngx-formly/${uiTheme}`]).toBe(packageJson.dependencies['@ngx-formly/core']);
    },
  );

  it('should add UI theme to root app module', async () => {
    const tree = await runner.runSchematic('ng-add', { uiTheme: 'bootstrap' }, appTree);

    const content = tree.readContent(`${projectPath}/src/app/app-module.ts`);
    expect(content).toMatch(
      // eslint-disable-next-line:trailing-comma
      /import { FormlyBootstrapModule } from '@ngx-formly\/bootstrap';/
    );
    expect(content).toMatch(
      // eslint-disable-next-line:trailing-comma
      /FormlyBootstrapModule/
    );
  });

  it('imports the Optimus UI module when selected', async () => {
    const tree = await runner.runSchematic('ng-add', { uiTheme: 'optimus-ui' }, appTree);
    const content = tree.readContent(`${projectPath}/src/app/app-module.ts`);
    expect(content).toContain("import { FormlyOptimusUIModule } from '@ngx-formly/optimus-ui';");
    expect(content).toMatch(/imports:\s*\[[^\]]*FormlyOptimusUIModule/);
  });

  it('should add to any module', async () => {
    const fooModule = `${projectPath}/src/app/foo.module.ts`;

    appTree.create(fooModule, `
      import { NgModule } from '@angular/core';
      import { CommonModule } from '@angular/common';

      @NgModule({
        imports: [],
        declarations: []
      })
      export class FooModule { }
    `);

    const tree = await runner.runSchematic('ng-add', { module: 'foo.module.ts' }, appTree);

    const content = tree.readContent(fooModule);

    expect(content).toMatch(
      // eslint-disable-next-line:trailing-comma
      /import { FormlyModule } from '@ngx-formly\/core';/
    );
    expect(content).toMatch(
      // eslint-disable-next-line:trailing-comma
      /FormlyModule.forRoot/
    );
    expect(content).toMatch(
      // eslint-disable-next-line:trailing-comma
      /import { ReactiveFormsModule } from '@angular\/forms';/
    );
    expect(content).toMatch(
      // eslint-disable-next-line:trailing-comma
      /ReactiveFormsModule/
    );
  });

  it('directs library users to select an application', async () => {
    const project = 'my-lib';
    appTree = await runner.runExternalSchematic('@schematics/angular', 'library', { name: project }, appTree);
    await expect(runner.runSchematic('ng-add', { project }, appTree)).rejects.toThrow(/my-lib.*application/);
    expect(runner.tasks).toHaveLength(0);
  });

  describe('standalone applications', () => {
    const project = 'standalone';
    const mainPath = '/projects/standalone/src/main.ts';
    const configPath = '/projects/standalone/src/app/app.config.ts';

    beforeEach(async () => {
      appTree = await runner.runExternalSchematic('@schematics/angular', 'application', { name: project }, appTree);
    });

    it('registers core in the selected app and keeps its existing providers', async () => {
      const modulePath = `${projectPath}/src/app/app-module.ts`;
      const originalModule = appTree.readContent(modulePath);
      const main = appTree.readContent(mainPath);
      const tree = await runner.runSchematic('ng-add', { project }, appTree);
      const config = tree.readContent(configPath);

      expect(config).toContain("import { provideFormlyCore, withFormlyFieldExpression } from '@ngx-formly/core'");
      expect(config).toContain('provideRouter(routes)');
      expect(config).toContain('provideFormlyCore([withFormlyFieldExpression()])');
      expect(tree.readContent(mainPath)).toBe(main);
      expect(tree.readContent(modulePath)).toBe(originalModule);
      expect(JSON.parse(tree.readContent('/package.json')).dependencies['@ngx-formly/core']).toBe('12.0.0-next.0');
      expect(runner.tasks.map((task) => task.name)).toEqual(['node-package']);
    });

    it.each([
      ['bootstrap', 'withFormlyBootstrap'],
      ['material', 'withFormlyMaterial'],
      ['ionic', 'withFormlyIonic'],
      ['nativescript', 'withFormlyNativescript'],
      ['optimus-ui', 'withFormlyOptimusUI'],
      ['primeng', 'withFormlyPrimeNG'],
      ['kendo', 'withFormlyKendo'],
      ['ng-zorro-antd', 'withFormlyNgZorroAntd'],
    ])('registers %s once, even on a second run', async (uiTheme, provider) => {
      const options = { project, uiTheme };
      const tree = await runner.runSchematic('ng-add', options, appTree);
      const config = tree.readContent(configPath);
      const { dependencies } = JSON.parse(tree.readContent('/package.json'));

      expect(dependencies[`@ngx-formly/${uiTheme}`]).toBe(dependencies['@ngx-formly/core']);
      expect(config).toContain(`import { ${provider} } from '@ngx-formly/${uiTheme}'`);
      expect(config).toContain(`provideFormlyCore([withFormlyFieldExpression(), ...${provider}()])`);
      const rerun = await runner.runSchematic('ng-add', options, tree);
      expect(rerun.readContent(configPath)).toBe(config);
    });

    it('supports inline providers without changing dependencies when skipPackageJson is set', async () => {
      appTree.overwrite(mainPath, `
        import { bootstrapApplication } from '@angular/platform-browser';
        import { App } from './app/app';
        bootstrapApplication(App, { providers: [] });
      `);
      const original = appTree.readContent('/package.json');
      const tree = await runner.runSchematic('ng-add', { project, skipPackageJson: true, uiTheme: 'bootstrap' }, appTree);

      expect(tree.readContent(mainPath)).toContain(
        'provideFormlyCore([withFormlyFieldExpression(), ...withFormlyBootstrap()])',
      );
      expect(tree.readContent('/package.json')).toBe(original);
      expect(runner.tasks).toHaveLength(0);
    });

    it.each([
      ['importProvidersFrom', 'FormlyModule', 'importProvidersFrom(FormlyModule.forRoot())'],
      ['makeEnvironmentProviders', 'provideFormlyCore', 'makeEnvironmentProviders([provideFormlyCore()])'],
    ])('preserves Formly registered through %s', async (wrapper, symbol, registration) => {
      const config = `
        import { ${wrapper} } from '@angular/core';
        import { ${symbol} } from '@ngx-formly/core';
        export const appConfig = { providers: [${registration}] };
      `;
      appTree.overwrite(configPath, config);
      const tree = await runner.runSchematic('ng-add', { project }, appTree);
      expect(tree.readContent(configPath)).toBe(config);
    });

    it('follows a local provider list inside an aliased Angular wrapper', async () => {
      const config = `
        import { makeEnvironmentProviders as wrap } from '@angular/core';
        import { provideFormlyCore } from '@ngx-formly/core';
        const local = [provideFormlyCore()];
        export const appConfig = { providers: [wrap(local)] };
      `;
      appTree.overwrite(configPath, config);
      const tree = await runner.runSchematic('ng-add', { project }, appTree);
      expect(tree.readContent(configPath)).toBe(config);
    });

    it.each(['(provideFormlyCore)', 'register'])('preserves Formly called via %s', async (callee) => {
      const config = `
        import { provideFormlyCore } from '@ngx-formly/core';
        const register = provideFormlyCore;
        export const appConfig = { providers: [${callee}()] };
      `;
      appTree.overwrite(configPath, config);
      const tree = await runner.runSchematic('ng-add', { project }, appTree);
      expect(tree.readContent(configPath)).toBe(config);
    });

    it('requests manual setup when a barrel re-exports the provider', async () => {
      appTree.create('/projects/standalone/src/app/barrel.ts', "export { provideFormlyCore } from '@ngx-formly/core';");
      appTree.overwrite(configPath, `
        import { provideFormlyCore as setup } from './barrel';
        export const appConfig = { providers: [setup()] };
      `);
      await expect(runner.runSchematic('ng-add', { project }, appTree)).rejects.toThrow(/provideFormlyCore manually/);
    });

    it.each(['...modules', 'modules'])('requests manual setup for importProvidersFrom(%s)', async (argument) => {
      appTree.create('/projects/standalone/src/app/modules.ts', `
        import { FormlyModule } from '@ngx-formly/core';
        export const modules = [FormlyModule.forRoot()];
      `);
      appTree.overwrite(configPath, `
        import { importProvidersFrom } from '@angular/core';
        import { modules } from './modules';
        export const appConfig = { providers: [importProvidersFrom(${argument})] };
      `);
      await expect(runner.runSchematic('ng-add', { project }, appTree)).rejects.toThrow(/provideFormlyCore manually/);
    });

    it('adds Formly alongside unrelated NgModule imports', async () => {
      appTree.overwrite(configPath, `
        import { importProvidersFrom } from '@angular/core';
        import { ReactiveFormsModule } from '@angular/forms';
        export const appConfig = { providers: [importProvidersFrom(ReactiveFormsModule)] };
      `);
      const tree = await runner.runSchematic('ng-add', { project }, appTree);
      expect(tree.readContent(configPath)).toContain(
        'importProvidersFrom(ReactiveFormsModule), provideFormlyCore([withFormlyFieldExpression()])',
      );
    });

    it.each([
      ['{ shared }', 'shared'],
      ['* as config', 'config.shared'],
    ])('requests manual setup for an imported provider list via %s', async (bindings, reference) => {
      appTree.create('/projects/standalone/src/app/shared.ts', `
        import { provideFormlyCore } from '@ngx-formly/core';
        export const shared = [provideFormlyCore()];
      `);
      appTree.overwrite(configPath, `
        import ${bindings} from './shared';
        export const appConfig = { providers: [...${reference}] };
      `);
      await expect(runner.runSchematic('ng-add', { project }, appTree)).rejects.toThrow(/provideFormlyCore manually/);
    });

    const providerCall = "provideFormlyCore([withFormlyFieldExpression({ functions: { label: () => 'City' } })])";
    it.each([
      ['class AuthService {}', 'AuthService'],
      ["import { AuthService as Auth } from './auth';", 'Auth'],
      ["import { ToastrModule } from 'ngx-toastr';", 'importProvidersFrom(ToastrModule)'],
      ["import { provideStoreDevtools } from '@ngrx/store-devtools';", 'isDevMode() ? provideStoreDevtools() : []'],
      ['class AuthService {} function services() { return [AuthService]; }', '...services(), services()'],
    ])('adds Formly once alongside %s', async (declaration, provider) => {
      const manifest = JSON.parse(appTree.readContent('/package.json'));
      manifest.dependencies['ngx-toastr'] = '*';
      manifest.devDependencies['@ngrx/store-devtools'] = '*';
      appTree.overwrite('/package.json', JSON.stringify(manifest));
      appTree.create('/projects/standalone/src/app/auth.ts', 'export class AuthService {}');
      appTree.overwrite(
        configPath,
        `
        import { importProvidersFrom, isDevMode } from '@angular/core';
        ${declaration}
        export const appConfig = { providers: [${provider}] };
      `,
      );
      const tree = await runner.runSchematic('ng-add', { project }, appTree);
      const config = tree.readContent(configPath);
      expect(config).toContain(`${provider}, provideFormlyCore([withFormlyFieldExpression()])`);
      const rerun = await runner.runSchematic('ng-add', { project }, tree);
      expect(rerun.readContent(configPath)).toBe(config);
    });

    it.each([
      ['function forms() { return [register()]; }', 'forms()'],
      [`function getProviders() { return [${providerCall}]; }`, '...getProviders()'],
      ['const forms = () => [register()]; const alias = forms;', '...alias()'],
      ['const forms = function () { return [register()]; };', 'forms()'],
      ['const providers = [register()]; function forms() { return providers; }', 'forms()'],
      ['const forms = () => [register()];', 'isDevMode() ? [] : forms()'],
    ])('preserves Formly behind %s', async (helper, provider) => {
      const config = `
        import { isDevMode } from '@angular/core';
        import { provideFormlyCore, withFormlyFieldExpression } from '@ngx-formly/core';
        const register = provideFormlyCore;
        ${helper}
        export const appConfig = { providers: [${provider}] };
      `;
      appTree.overwrite(configPath, config);
      const tree = await runner.runSchematic('ng-add', { project }, appTree);
      expect(tree.readContent(configPath)).toBe(config);
    });

    it.each([
      ["import { provideShared } from './shared';", 'provideShared()', 'provideShared'],
      ["import { provideShared as load } from './shared';", '...load()', 'load'],
      ["import * as shared from './shared';", '...shared.provideShared()', 'shared.provideShared'],
      ["import { shared } from '@app/shared';", 'shared', 'shared'],
      ["import { shared } from '@app/shared'; const list = shared;", '...list', 'shared'],
      ["import { provideShared } from '@app/shared';", 'provideShared()', 'provideShared'],
      ["import { provideShared } from '@app/shared';", '...provideShared()', 'provideShared'],
      ['function load(value) { return value; }', 'load([])', 'load'],
      ['function first() { return second(); } function second() { return first(); }', 'first()', 'second'],
      ['function load() { return load(); }', '...load()', 'load'],
      ['const list = [list];', 'list', 'list'],
      ['const owner = owner.child;', 'owner.factory()', 'owner.factory'],
      ['function choose() { const list = []; return list; }', 'choose()', 'choose'],
      ['', '...unknownProviders()', 'unknownProviders'],
    ])('identifies unresolved providers in %s [%s] before any changes', async (declaration, provider, name) => {
      appTree.create(
        '/projects/standalone/src/app/shared.ts',
        `
        import { provideFormlyCore } from '@ngx-formly/core';
        export const shared = [provideFormlyCore()];
        export function provideShared() { return shared; }
      `,
      );
      appTree.overwrite(
        '/tsconfig.json',
        JSON.stringify({
          compilerOptions: { paths: { '@app/*': ['./projects/standalone/src/app/*'] } },
        }),
      );
      const config = `${declaration}\nexport const appConfig = { providers: [${provider}] };`;
      appTree.overwrite(configPath, config);
      const original = appTree.readContent('/package.json');
      await expect(runner.runSchematic('ng-add', { project }, appTree)).rejects.toThrow(
        `"${name}". Register provideFormlyCore manually.`,
      );
      expect(appTree.readContent(configPath)).toBe(config);
      expect(appTree.readContent('/package.json')).toBe(original);
      expect(runner.tasks).toHaveLength(0);
    });

    it.each([
      ['a local constant', providerCall, 'formly'],
      ['a spread array', `[${providerCall}]`, '...formly'],
      ['a nested array', `[${providerCall}]`, 'formly'],
      ['a satisfies expression', `${providerCall} satisfies Provider`, 'formly'],
    ])('preserves custom expression functions registered through %s', async (_, initializer, reference) => {
      const config = `
        import type { Provider } from '@angular/core';
        import { provideFormlyCore, withFormlyFieldExpression } from '@ngx-formly/core';
        const formly = ${initializer};
        export const appConfig = { providers: [${reference}] };
      `;
      appTree.overwrite(configPath, config);
      const tree = await runner.runSchematic('ng-add', { project }, appTree);
      expect(tree.readContent(configPath)).toBe(config);
    });

    it.each([
      ['{ provideFormlyCore as formly }', 'formly'],
      ['* as formly', 'formly.provideFormlyCore'],
    ])('preserves existing providers imported via %s', async (bindings, provider) => {
      const config = `
        import ${bindings} from '@ngx-formly/core';
        export const appConfig = { providers: [${provider}({ types: [] })] };
      `;
      appTree.overwrite(configPath, config);
      const tree = await runner.runSchematic('ng-add', { project }, appTree);
      expect(tree.readContent(configPath)).toBe(config);
    });

    it.each([
      "import type { FormlyFieldConfig } from '@ngx-formly/core';",
      "import { withFormlyBootstrap as withBootstrap } from '@ngx-formly/bootstrap';",
      "import * as formly from '@ngx-formly/core';",
    ])('avoids generating invalid imports alongside %s', async (statement) => {
      appTree.overwrite(configPath, `${statement}\nexport const appConfig = { providers: [] };`);
      await expect(runner.runSchematic('ng-add', { project, uiTheme: 'bootstrap' }, appTree)).rejects.toThrow(
        /provideFormlyCore manually/,
      );
    });

    it('does not overwrite a providers variable with a second providers property', async () => {
      appTree.overwrite(configPath, 'const providers = []; export const appConfig = { providers };');
      await expect(runner.runSchematic('ng-add', { project }, appTree)).rejects.toThrow(/providers/);
    });
  });
});
