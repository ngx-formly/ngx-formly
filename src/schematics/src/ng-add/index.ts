import { Rule, SchematicsException, Tree } from '@angular-devkit/schematics';
import { NodePackageInstallTask } from '@angular-devkit/schematics/tasks';
import { addRootProvider, readWorkspace } from '@schematics/angular/utility';
import { findNodes } from '@schematics/angular/utility/ast-utils';
import { isStandaloneApp } from '@schematics/angular/utility/ng-ast-utils';
import { findAppConfig } from '@schematics/angular/utility/standalone/app_config';
import {
  findBootstrapApplicationCall,
  findProvidersLiteral,
  getMainFilePath,
} from '@schematics/angular/utility/standalone/util';
import * as ts from 'typescript';
import { addModuleImportToModule, findModuleFromOptions } from '../../utils/ast';
import { angularVersion, ngxFormlyVersion } from '../../utils/lib-versions';
import { addPackageToPackageJson } from '../../utils/package';
import { Schema } from './schema';

/** Install Formly and register it in the selected application's bootstrap configuration. */
export function ngAdd(options: Schema): Rule {
  return async (host, context) => {
    const { uiTheme } = options;
    if (!options.skipPackageJson) {
      addPackageToPackageJson(host, 'dependencies', '@angular/forms', angularVersion);
      addPackageToPackageJson(host, 'dependencies', '@ngx-formly/core', ngxFormlyVersion);
      if (uiTheme) {
        addPackageToPackageJson(host, 'dependencies', `@ngx-formly/${uiTheme}`, ngxFormlyVersion);
      }
      context.addTask(new NodePackageInstallTask());
    }

    const { projects } = await readWorkspace(host);
    const projectName = options.project ?? projects.keys().next().value;
    const project = projects.get(projectName);
    if (!project) {
      throw new SchematicsException(`Could not find project "${projectName}" in the workspace.`);
    }
    const mainPath = !options.module && project.targets.has('build') && (await getMainFilePath(host, projectName));
    if (mainPath && host.exists(mainPath) && isStandaloneApp(host, mainPath)) {
      if (hasFormlyProvider(host, mainPath, uiTheme)) {
        context.logger.info('Leaving the existing provideFormlyCore configuration unchanged.');
        return host;
      }

      return addRootProvider(projectName, ({ code, external }) => {
        const core = external('provideFormlyCore', '@ngx-formly/core');
        const expressions = external('withFormlyFieldExpression', '@ngx-formly/core');
        if (uiTheme) {
          const theme = external(`withFormly${mapUIName(uiTheme)}`, `@ngx-formly/${uiTheme}`);
          return code`${core}([${expressions}(), ...${theme}()])`;
        }
        return code`${core}([${expressions}()])`;
      });
    }

    const modulePath = await findModuleFromOptions(host, options);
    addModuleImportToModule(host, modulePath, 'FormlyModule.forRoot()', '@ngx-formly/core');
    addModuleImportToModule(host, modulePath, 'ReactiveFormsModule', '@angular/forms');
    if (uiTheme) {
      addModuleImportToModule(host, modulePath, `Formly${mapUIName(uiTheme)}Module`, `@ngx-formly/${uiTheme}`);
    }
    return host;
  };
}

// addRootProvider appends unconditionally, even when the application already configures Formly.
function hasFormlyProvider(host: Tree, mainPath: string, uiTheme?: string): boolean {
  const bootstrap = findBootstrapApplicationCall(host, mainPath);
  const config = findAppConfig(bootstrap, host, mainPath);
  const providers = config && findProvidersLiteral(config.node);
  if (bootstrap.arguments.length > 1 && !providers && config?.node.properties.length !== 0) {
    throw new SchematicsException(
      'Cannot update the application providers safely. Register provideFormlyCore manually.',
    );
  }

  const source = (config?.node ?? bootstrap).getSourceFile();
  const calls = providers ? findNodes(providers, ts.isCallExpression).map((call) => call.expression.getText()) : [];
  const references = new Set(providers?.elements.filter(ts.isIdentifier).map((element) => element.text));
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement) || !(statement.declarationList.flags & ts.NodeFlags.Const)) {
      continue;
    }
    for (const { name, initializer } of statement.declarationList.declarations) {
      if (ts.isIdentifier(name) && references.has(name.text) && initializer && ts.isCallExpression(initializer)) {
        calls.push(initializer.expression.getText());
      }
    }
  }

  let unsupportedImport = false;
  for (const node of source.statements.filter(ts.isImportDeclaration)) {
    if (!ts.isStringLiteral(node.moduleSpecifier)) {
      continue;
    }
    const fromCore = node.moduleSpecifier.text === '@ngx-formly/core';
    if (!fromCore && (!uiTheme || node.moduleSpecifier.text !== `@ngx-formly/${uiTheme}`)) {
      continue;
    }

    const bindings = node.importClause?.namedBindings;
    if (fromCore && bindings) {
      const provider = ts.isNamespaceImport(bindings)
        ? `${bindings.name.text}.provideFormlyCore`
        : bindings.elements.find((specifier) => (specifier.propertyName ?? specifier.name).text === 'provideFormlyCore')
            ?.name.text;
      if (provider && calls.includes(provider)) {
        return true;
      }
    }

    // Angular's import helper cannot add runtime symbols to type-only or namespace imports, or reuse aliases.
    unsupportedImport ||=
      !bindings ||
      ts.isNamespaceImport(bindings) ||
      node.importClause.isTypeOnly ||
      !bindings.elements.length ||
      bindings.elements.some((specifier) => specifier.isTypeOnly || specifier.propertyName);
  }

  if (unsupportedImport) {
    throw new SchematicsException(
      `Cannot update the Formly imports in ${source.fileName}. Register provideFormlyCore manually.`,
    );
  }
  return false;
}

interface UIModuleName {
  [uiName: string]: string;
}

// @TODO: available themes should probably be moved to some config file
function mapUIName(uiTheme: string): string {
  const uiMap: UIModuleName = {
    bootstrap: 'Bootstrap',
    material: 'Material',
    nativescript: 'Nativescript',
    ionic: 'Ionic',
    'optimus-ui': 'OptimusUI',
    primeng: 'PrimeNG',
    kendo: 'Kendo',
    'ng-zorro-antd': 'NgZorroAntd',
  };

  return uiMap[uiTheme];
}
