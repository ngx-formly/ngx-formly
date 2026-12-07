import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { publishPackage } from './publish-package.mjs';

const tarball = './release-tarballs/ngx-formly-mcp.tgz';

function registry(t, { status = 404, integrity, version = '11.4.0', name = '@ngx-formly/mcp' } = {}) {
  const pkg = { name, version, id: `${name}@${version}`, integrity: 'sha512-tested' };
  const fetch = t.mock.fn(async () => Response.json({ dist: { integrity } }, { status }));
  const run = t.mock.fn((_cmd, [action]) => {
    if (action === 'pack') return JSON.stringify([pkg]);
    assert.equal(action, 'publish');
  });
  return { fetch, run, name: '@ngx-formly/mcp', releaseTag: `v${version}` };
}

for (const [version, tag] of [
  ['11.1.0-rc.0', 'next'],
  ['11.1.0-rc.1+build.2', 'next'],
  ['11.1.0', 'latest'],
  ['11.1.0+build-2', 'latest'],
]) {
  test(`publishes only the selected tarball at ${version} with the ${tag} tag`, async (t) => {
    const options = registry(t, { version });
    await publishPackage(tarball, options);
    assert.equal(options.fetch.mock.calls[0].arguments[0], `https://registry.npmjs.org/%40ngx-formly%2Fmcp/${version}`);
    assert.deepEqual(
      options.run.mock.calls.map(({ arguments: [cmd, args] }) => [cmd, ...args]),
      [
        ['npm', 'pack', '--dry-run', '--ignore-scripts', '--json', tarball],
        [
          'npm',
          'publish',
          tarball,
          '--ignore-scripts',
          '--registry=https://registry.npmjs.org/',
          '--access',
          'public',
          '--tag',
          tag,
        ],
      ],
    );
  });
}

test('skips an already published tarball with matching integrity', async (t) => {
  const options = registry(t, { status: 200, integrity: 'sha512-tested' });
  await publishPackage(tarball, options);
  assert.equal(options.run.mock.callCount(), 1);
});

test('fails the package if the registry has different contents or the lookup fails', async (t) => {
  for (const [status, error] of [
    [200, /contents differ/],
    [503, /HTTP 503/],
  ]) {
    const options = registry(t, { status, integrity: 'sha512-other' });
    await assert.rejects(publishPackage(tarball, options), error);
    assert.equal(options.run.mock.callCount(), 1);
  }
});

test('rejects an unexpected package or version before contacting npm', async (t) => {
  for (const source of [{ name: '@ngx-formly/unknown' }, { version: '11.3.0' }]) {
    const options = registry(t, source);
    await assert.rejects(publishPackage(tarball, { ...options, releaseTag: 'v11.4.0' }), /Unexpected release package/);
    assert.equal(options.fetch.mock.callCount(), 0);
    assert.equal(options.run.mock.callCount(), 1);
  }
});
