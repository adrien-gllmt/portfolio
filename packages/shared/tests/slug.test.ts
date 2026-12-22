import { expect, test } from 'vitest';
import { slugify } from '../src/slug';

test.each([
  ['Heliotropic Tower', 'heliotropic-tower'],
  ['  L’été à Paris !  ', 'l-ete-a-paris'],
  ['C# / .NET', 'c-net'],
  ['--Déjà--vu--', 'deja-vu'],
  ['日本語', ''],
])('%s becomes "%s"', (title, slug) => {
  expect(slugify(title)).toBe(slug);
});
