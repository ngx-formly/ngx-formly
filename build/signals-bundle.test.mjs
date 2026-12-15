import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

async function signalImports(withSignals) {
  const entry = ["export { FormlyForm, FormlyField, provideFormlyCore } from '@ngx-formly/core';"];
  if (withSignals) entry.push("export { provideFormlySignals } from '@ngx-formly/core/signals';");
  const { metafile } = await build({
    stdin: { contents: entry.join('\n'), resolveDir: process.cwd() },
    alias: { '@ngx-formly/core': './dist/@ngx-formly/core' },
    external: ['@angular/*', 'rxjs', 'rxjs/*'],
    bundle: true,
    format: 'esm',
    outdir: 'out',
    write: false,
    metafile: true,
  });
  return Object.values(metafile.outputs)
    .flatMap(({ imports }) => imports.map(({ path }) => path))
    .filter((path) => path.startsWith('@angular/forms/signals'));
}

test('a Formly consumer without Signal Forms does not import @angular/forms/signals', async () => {
  assert.deepEqual(await signalImports(false), []);
});

test('opting into Signal Forms imports @angular/forms/signals', async () => {
  assert.notDeepEqual(await signalImports(true), []);
});
