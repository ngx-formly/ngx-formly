import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

async function bundle(withWebMcp) {
  const entry = ["export { FormlyForm } from '@ngx-formly/core';"];
  if (withWebMcp) entry.push("export { provideFormlyWebMcp } from '@ngx-formly/core/web-mcp';");
  const { metafile } = await build({
    stdin: { contents: entry.join('\n'), resolveDir: process.cwd() },
    alias: { '@ngx-formly/core': './dist/@ngx-formly/core' },
    external: ['@angular/*', 'rxjs', 'rxjs/*'],
    bundle: true,
    format: 'esm',
    splitting: true,
    outdir: 'out',
    write: false,
    metafile: true,
  });
  return Object.values(metafile.outputs);
}

test('a Formly consumer without WebMCP emits a single bundle', async () => {
  assert.equal((await bundle(false)).length, 1);
});

test('opting into WebMCP keeps its implementation in a lazy chunk', async () => {
  const outputs = await bundle(true);
  assert.ok(outputs.some(({ imports }) => imports.some(({ kind }) => kind === 'dynamic-import')));
});
