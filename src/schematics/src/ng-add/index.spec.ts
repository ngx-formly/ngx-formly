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

  it('should skip package.json update', async () => {
    const options = { skipPackageJson: true } as Schema;
    const tree = await runner.runSchematic('ng-add', options, appTree);

    const packageJson = JSON.parse(tree.get('/package.json').content.toString());

    expect(packageJson.dependencies['@ngx-formly/core']).toBeUndefined();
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
});
