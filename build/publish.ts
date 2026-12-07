import { execFileSync } from 'child_process';
import { join } from 'path';
import { PACKAGES } from './util';
import { version } from '../package.json';

for (const name of PACKAGES) {
  const target = join(__dirname, '../dist/@ngx-formly', name);
  execFileSync(
    process.execPath,
    [join(__dirname, 'publish-package.mjs'), target, `@ngx-formly/${name}`, `v${version}`],
    {
      stdio: 'inherit',
    },
  );
}
