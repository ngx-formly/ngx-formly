import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

export const migrationGuides = readdirSync(resolve(__dirname, '../../../..'))
  .map((file) => /^UPGRADE-(\d+)\.0\.md$/.exec(file)?.[1])
  .filter(Boolean)
  .map(Number)
  .sort((a, b) => b - a)
  .map((major) => ({ path: `/guide/migration/v${major}`, label: `Upgrade to v${major}` }));
