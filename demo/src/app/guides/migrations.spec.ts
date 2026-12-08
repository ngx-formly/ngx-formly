import menu from '../app.menu.json';
import { migrationGuides } from './migrations.testing';

describe('Migration navigation', () => {
  it('links to every available upgrade guide, newest first', () => {
    const migrations = menu
      .find((section) => section.path === '/guide')
      .items.find((item) => item.path === '/guide/migration');

    expect(migrations.items).toEqual(migrationGuides);
  });
});
