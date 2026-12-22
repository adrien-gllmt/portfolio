import { expect, test } from 'vitest';
import { documentPath, localePath } from '../src/paths';

test('the default language has no prefix, the others do', () => {
  expect(localePath('fr')).toBe('/');
  expect(localePath('en')).toBe('/en/');
  expect(documentPath('projects', 'tower', 'fr')).toBe('/projects/tower/');
  expect(documentPath('posts', 'hello', 'en')).toBe('/en/blog/hello/');
});
