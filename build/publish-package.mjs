import { execFileSync } from 'node:child_process';

export async function publishPackage(target, { name, releaseTag, run = execFileSync, fetch = globalThis.fetch }) {
  const [pkg] = JSON.parse(
    run('npm', ['pack', '--dry-run', '--ignore-scripts', '--json', target], { encoding: 'utf8' }),
  );
  if (pkg.name !== name || releaseTag !== `v${pkg.version}`) {
    throw new Error(`Unexpected release package ${pkg.id}, expected ${name} at ${releaseTag}`);
  }

  const response = await fetch(`https://registry.npmjs.org/${encodeURIComponent(pkg.name)}/${pkg.version}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
  });
  if (response.ok) {
    const { dist } = await response.json();
    if (!pkg.integrity || dist?.integrity !== pkg.integrity) {
      throw new Error(`Published contents differ for ${pkg.id}`);
    }
    console.log(`${pkg.id} already published with matching integrity`);
    return;
  }
  if (response.status !== 404) {
    throw new Error(`npm registry lookup for ${pkg.id} failed with HTTP ${response.status}`);
  }

  const tag = pkg.version.split('+')[0].includes('-') ? 'next' : 'latest';
  run(
    'npm',
    [
      'publish',
      target,
      '--ignore-scripts',
      '--registry=https://registry.npmjs.org/',
      '--access',
      'public',
      '--tag',
      tag,
    ],
    {
      stdio: 'inherit',
    },
  );
}

if (import.meta.main) {
  const [target, name, releaseTag] = process.argv.slice(2);
  if (!target || !name || !releaseTag) throw new Error('Expected a package path, npm package name, and release tag');
  await publishPackage(target, { name, releaseTag });
}
