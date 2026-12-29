import { Rule, SchematicsException, Tree } from '@angular-devkit/schematics';
import { NodePackageInstallTask } from '@angular-devkit/schematics/tasks';
import { addRootProvider, readWorkspace } from '@schematics/angular/utility';
import { isStandaloneApp } from '@schematics/angular/utility/ng-ast-utils';
import { findAppConfig } from '@schematics/angular/utility/standalone/app_config';
import {
  findBootstrapApplicationCall,
  findProvidersLiteral,
  getMainFilePath,
  getSourceFile,
} from '@schematics/angular/utility/standalone/util';
import { dirname, join } from 'node:path/posix';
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

interface ImportBinding {
  moduleName: string;
  symbol?: string;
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
  const imports = new Map<string, ImportBinding>();
  let unsupportedImport = false;
  for (const node of source.statements.filter(ts.isImportDeclaration)) {
    if (!ts.isStringLiteral(node.moduleSpecifier)) {
      continue;
    }
    const moduleName = node.moduleSpecifier.text;
    const bindings = node.importClause?.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) {
      imports.set(bindings.name.text, { moduleName });
    } else if (bindings) {
      for (const { name, propertyName } of bindings.elements) {
        imports.set(name.text, { moduleName, symbol: (propertyName ?? name).text });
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

  if (providers && containsRegistration(host, providers, imports)) {
    return true;
  }
  if (unsupportedImport) {
    throw new SchematicsException(
      `Cannot update the Formly imports in ${source.fileName}. Register provideFormlyCore manually.`,
    );
  }
  return false;
}

function containsRegistration(
  host: Tree,
  providers: ts.ArrayLiteralExpression,
  imports: Map<string, ImportBinding>,
): boolean {
  const classes = new Set<string>();
  const functions = new Map<string, ts.FunctionDeclaration>();
  const constants = new Map<string, ts.Expression>();
  for (const statement of providers.getSourceFile().statements) {
    if (ts.isClassDeclaration(statement) && statement.name) {
      classes.add(statement.name.text);
    }
    if (ts.isFunctionDeclaration(statement) && statement.name) {
      functions.set(statement.name.text, statement);
    }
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

  function importedSymbol(value: ts.Expression, seen = new Set<ts.Expression>()): ImportBinding | undefined {
    const expression = resolve(value);
    if (ts.isIdentifier(expression)) {
      return imports.get(expression.text);
    }
    if (ts.isPropertyAccessExpression(expression) && !seen.has(expression)) {
      seen.add(expression);
      const owner = importedSymbol(expression.expression, seen);
      if (owner) {
        const symbol = owner.symbol ? `${owner.symbol}.${expression.name.text}` : expression.name.text;
        return { moduleName: owner.moduleName, symbol };
      }
    }
  }

  // A bare import can also be a workspace path alias. Only trust calls from declared packages.
  const manifest = host.exists('/package.json') ? JSON.parse(host.readText('/package.json')) : {};
  const packages = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies });
  function isPackage(binding?: ImportBinding): boolean {
    const name = binding?.moduleName;
    return (
      !!name && (name.startsWith('@angular/') || packages.some((pkg) => name === pkg || name.startsWith(pkg + '/')))
    );
  }

  function isClassProvider(expression: ts.Expression): boolean {
    if (!ts.isIdentifier(expression)) {
      return ts.isClassExpression(expression);
    }
    if (classes.has(expression.text)) {
      return true;
    }
    const binding = imports.get(expression.text);
    if (!binding?.symbol || !binding.moduleName.startsWith('.')) {
      return false;
    }
    const path = join(dirname(providers.getSourceFile().fileName), binding.moduleName + '.ts');
    return (
      host.exists(path) &&
      getSourceFile(host, path).statements.some(
        (node) =>
          ts.isClassDeclaration(node) &&
          node.name?.text === binding.symbol &&
          node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword),
      )
    );
  }

  let unresolved: ts.Expression | undefined;
  const visiting = new Set<ts.Expression>();
  const visited = new Set<ts.Expression>();
  function visit(value: ts.Expression): boolean {
    const expression = resolve(value);
    if (visiting.has(expression)) {
      unresolved ??= ts.isCallExpression(value) ? value.expression : value;
      return false;
    }
    if (visited.has(expression)) {
      return false;
    }
    visiting.add(expression);
    const found = inspect(expression);
    visiting.delete(expression);
    visited.add(expression);
    return found;
  }

  function inspect(expression: ts.Expression): boolean {
    if (ts.isArrayLiteralExpression(expression)) {
      return expression.elements.some(visit);
    }
    if (ts.isSpreadElement(expression)) {
      return visit(expression.expression);
    }
    if (ts.isConditionalExpression(expression)) {
      return visit(expression.whenTrue) || visit(expression.whenFalse);
    }
    if (ts.isCallExpression(expression)) {
      const binding = importedSymbol(expression.expression);
      const { moduleName, symbol } = binding ?? {};
      if (symbol === 'provideFormlyCore' || symbol === 'FormlyModule.forRoot') {
        if (moduleName === '@ngx-formly/core') {
          return true;
        }
        // A barrel can re-export Formly without exposing its original module here.
        unresolved ??= expression.expression;
        return false;
      }
      if (moduleName === '@angular/core') {
        if (symbol === 'makeEnvironmentProviders') {
          return expression.arguments.some(visit);
        }
        if (symbol === 'importProvidersFrom') {
          return expression.arguments.some((arg) => !isPackage(importedSymbol(arg)) && visit(arg));
        }
      }
      if (isPackage(binding)) {
        return false;
      }

      // Only follow simple returns in this file. Never execute application code.
      const callee = resolve(expression.expression);
      const helper = ts.isIdentifier(callee) ? functions.get(callee.text) : callee;
      if (
        helper &&
        (ts.isFunctionDeclaration(helper) || ts.isArrowFunction(helper) || ts.isFunctionExpression(helper)) &&
        !helper.parameters.length &&
        helper.body
      ) {
        const body = helper.body;
        if (!ts.isBlock(body)) {
          return visit(body);
        }
        const [statement] = body.statements;
        if (body.statements.length === 1 && ts.isReturnStatement(statement) && statement.expression) {
          return visit(statement.expression);
        }
      }
      unresolved ??= expression.expression;
    } else if (!ts.isObjectLiteralExpression(expression) && !isClassProvider(expression)) {
      // Imported arrays can hide Formly registrations. Angular's own modules cannot contain Formly.
      if (!importedSymbol(expression)?.moduleName.startsWith('@angular/')) {
        unresolved ??= expression;
      }
    }
    return false;
  }

  if (visit(providers)) {
    return true;
  }
  if (unresolved) {
    throw new SchematicsException(
      `Cannot resolve the application providers at "${unresolved.getText()}". Register provideFormlyCore manually.`,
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
