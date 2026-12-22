import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { problems } from '../check-commit-message.mjs';

test.each([
  'feat(web): show the reading time on every post',
  'fix: keep the menu closed',
  'docs(readme): say which Node to install',
  'build(deps): bump astro from 7.5.1 to 7.5.2 (#12)',
  'Revert "feat(web): show the reading time on every post"',
  'feat(cms): add topics\n\nPosts can now be filtered by topic.',
  'feat(cms)!: rename topics\n\nBREAKING CHANGE: posts need their topics picked again',
])('takes %j', (message) => {
  expect(problems(message)).toEqual([]);
});

test.each([
  ['', 'the message is empty'],
  ['# only a comment', 'the message is empty'],
  ['Fix the menu', 'the first line is not written as "type(scope): summary"'],
  ['feature(web): add topics', '"feature" is not a type'],
  ['feat(site): add topics', '"site" is not a scope'],
  ['feat(web): Add topics', 'the summary starts with a capital letter'],
  ['feat(web): add topics.', 'the summary ends with a full stop'],
  ['feat(web): added topics', 'the summary says what was done ("added")'],
  [`feat(web): ${'a'.repeat(62)}`, 'the first line is 73 characters long; 72 at most'],
  ['feat(web): add topics\nand more', 'a blank line comes between the first line and the rest'],
  ['feat(cms)!: rename topics', 'a "!" needs a "BREAKING CHANGE:" footer'],
  ['feat(cms): rename topics\n\nBREAKING CHANGE: pick them again', 'a "BREAKING CHANGE:" footer needs a "!"'],
  ['fixup! feat(web): add topics', 'a "fixup!" commit is folded into the one it names'],
  ["Merge branch 'main' into feature/topics", 'the first line is not written as'],
])('refuses %j', (message, problem) => {
  expect(problems(message).join('\n')).toContain(problem);
});

test('the hook lets through what Git writes on the way', () => {
  for (const message of ["Merge branch 'main' into feature/topics", 'fixup! feat(web): add topics']) {
    expect(problems(message, { local: true })).toEqual([]);
  }
});

test('reads the message a squashed pull request would leave', () => {
  const run = (input) => {
    const script = fileURLToPath(new URL('../check-commit-message.mjs', import.meta.url));
    return spawnSync(process.execPath, [script, '-'], { input, encoding: 'utf8' });
  };
  const description = '<!-- What to write here -->\r\n## What changes\r\n- Topics, on every post.\r\n';
  expect(run(`feat(web): add topics (#12)\n\n${description}`).status).toBe(0);
  const long = run(`feat(web): ${'a'.repeat(58)} (#12)\n\n${description}`);
  expect(long.status).toBe(1);
  expect(long.stderr).toContain('75 characters long');
});
