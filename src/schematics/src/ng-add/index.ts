import { Rule, SchematicsException, Tree } from '@angular-devkit/schematics';
import { NodePackageInstallTask } from '@angular-devkit/schematics/tasks';
import { addRootProvider, readWorkspace } from '@schematics/angular/utility';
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
    const { projects } = await readWorkspace(host);
    const projectName = options.project ?? projects.keys().next().value;
    const project = projects.get(projectName);
    if (!project) {
      throw new SchematicsException(`Could not find project "${projectName}" in the workspace.`);
    }
    if (project.extensions.projectType === 'library') {
      throw new SchematicsException(`Project "${projectName}" is a library. Select an application with --project.`);
    }

    const mainPath =
      !options.module && project.targets.get('build')?.options && (await getMainFilePath(host, projectName));
    const standalone = mainPath && host.exists(mainPath) && isStandaloneApp(host, mainPath);
    const configured = standalone && hasFormlyProvider(host, mainPath, options.uiTheme);

    const { uiTheme } = options;
    if (!options.skipPackageJson) {
      addPackageToPackageJson(host, 'dependencies', '@angular/forms', angularVersion);
      addPackageToPackageJson(host, 'dependencies', '@ngx-formly/core', ngxFormlyVersion);
      if (uiTheme) {
        addPackageToPackageJson(host, 'dependencies', `@ngx-formly/${uiTheme}`, ngxFormlyVersion);
      }
      context.addTask(new NodePackageInstallTask());
    }

    if (standalone) {
      if (configured) {
        context.logger.info('Leaving the existing Formly configuration unchanged.');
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
  const imports = new Map<string, string>();
  let unsupportedImport = false;
  for (const node of source.statements.filter(ts.isImportDeclaration)) {
    if (!ts.isStringLiteral(node.moduleSpecifier)) {
      continue;
    }
    const moduleName = node.moduleSpecifier.text;
    const bindings = node.importClause?.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) {
      imports.set(bindings.name.text, moduleName);
    } else if (bindings) {
      for (const { name, propertyName } of bindings.elements) {
        imports.set(name.text, `${moduleName}.${(propertyName ?? name).text}`);
      }
    }
    if (moduleName !== '@ngx-formly/core' && (!uiTheme || moduleName !== `@ngx-formly/${uiTheme}`)) {
      continue;
    }

    // Angular's import helper cannot add runtime symbols to type-only or namespace imports, or reuse aliases.
    unsupportedImport ||=
      !bindings ||
      ts.isNamespaceImport(bindings) ||
      node.importClause.isTypeOnly ||
      !bindings.elements.length ||
      bindings.elements.some((specifier) => specifier.isTypeOnly || specifier.propertyName);
  }

  if (providers && containsRegistration(providers, imports)) {
    return true;
  }
  if (unsupportedImport) {
    throw new SchematicsException(
      `Cannot update the Formly imports in ${source.fileName}. Register provideFormlyCore manually.`,
    );
  }
  return false;
}

function containsRegistration(providers: ts.ArrayLiteralExpression, imports: Map<string, string>): boolean {
  const constants = new Map<string, ts.Expression>();
  for (const statement of providers.getSourceFile().statements) {
    if (!ts.isVariableStatement(statement) || !(statement.declarationList.flags & ts.NodeFlags.Const)) {
      continue;
    }
    for (const { name, initializer } of statement.declarationList.declarations) {
      if (ts.isIdentifier(name) && initializer) {
        constants.set(name.text, initializer);
      }
    }
  }

  function resolve(expression: ts.Expression): ts.Expression {
    const seen = new Set<ts.Expression>();
    while (!seen.has(expression)) {
      seen.add(expression);
      if (
        ts.isParenthesizedExpression(expression) ||
        ts.isAsExpression(expression) ||
        ts.isSatisfiesExpression(expression)
      ) {
        expression = expression.expression;
        continue;
      }
      const initializer = ts.isIdentifier(expression) && constants.get(expression.text);
      if (!initializer) {
        break;
      }
      expression = initializer;
    }
    return expression;
  }

  function importedName(callee: ts.Expression): string {
    const expression = resolve(callee);
    if (ts.isPropertyAccessExpression(expression)) {
      return `${importedName(expression.expression)}.${expression.name.text}`;
    }
    return ts.isIdentifier(expression) ? imports.get(expression.text) ?? expression.text : '';
  }

  let unresolved = false;
  const visited = new Set<ts.Expression>();
  function visit(value: ts.Expression): boolean {
    const expression = resolve(value);
    if (visited.has(expression)) {
      return false;
    }
    visited.add(expression);
    if (ts.isArrayLiteralExpression(expression)) {
      return expression.elements.some(visit);
    }
    if (ts.isSpreadElement(expression)) {
      return visit(expression.expression);
    }
    if (ts.isCallExpression(expression)) {
      const name = importedName(expression.expression);
      if (name === '@ngx-formly/core.provideFormlyCore' || name === '@ngx-formly/core.FormlyModule.forRoot') {
        return true;
      }
      if (name === '@angular/core.makeEnvironmentProviders' || name === '@angular/core.importProvidersFrom') {
        return expression.arguments.some(visit);
      }
      // A barrel can re-export Formly without exposing its original module here.
      unresolved ||= name.endsWith('.provideFormlyCore') || name.endsWith('.FormlyModule.forRoot');
    } else if (!ts.isObjectLiteralExpression(expression)) {
      // Imported arrays can hide Formly registrations. Angular's own modules cannot contain Formly.
      unresolved ||= !importedName(expression).startsWith('@angular/');
    }
    return false;
  }

  if (visit(providers)) {
    return true;
  }
  if (unresolved) {
    throw new SchematicsException('Cannot resolve the application providers. Register provideFormlyCore manually.');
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
