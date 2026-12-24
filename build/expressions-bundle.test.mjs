import { execFileSync } from 'node:child_process';
import { test } from 'node:test';

test('the expressions entry point evaluates rules in Node without Angular or dynamic code generation', () => {
  execFileSync(process.execPath, ['--disallow-code-generation-from-strings', '--input-type=module'], {
    // Resolve the public entry point through the built package's own exports.
    cwd: new URL('../dist/@ngx-formly/core/', import.meta.url),
    stdio: 'pipe',
    input: `
      import assert from 'node:assert/strict';
      import { registerHooks } from 'node:module';

      registerHooks({
        resolve(specifier, context, nextResolve) {
          assert.ok(!specifier.startsWith('@angular/'), 'Unexpected Angular import: ' + specifier);
          return nextResolve(specifier, context);
        },
      });

      const { compileExpression } = await import('@ngx-formly/core/expressions');
      const skipAddress = compileExpression('isPickup(model.delivery) || !formState.requiresShipping', {
        functions: { isPickup: delivery => delivery === 'pickup' },
      });
      const formState = { requiresShipping: true };
      assert.equal(skipAddress({ model: { delivery: 'pickup' }, formState }), true);
      assert.equal(skipAddress({ model: { delivery: 'shipping' }, formState }), false);
    `,
  });
});
