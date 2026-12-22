import { expect, test } from 'vitest';
import { highlight } from '../src/lib/highlight';

const code = 'const answer = 42; // <b>\n\n\tif (answer) return "yes";';
const textOf = (lines: { text: string }[][]) => lines.map((line) => line.map((t) => t.text).join('')).join('\n');

test.each(['typescript', 'ts', 'brainfuck', undefined])('shows the code as written, in %s', async (language) => {
  expect(textOf(await highlight(code, language))).toBe(code);
});

test('names the kinds of the languages it knows, and leaves the others plain', async () => {
  const kinds = (lines: { kind?: string }[][]) => new Set(lines.flat().map((t) => t.kind));
  expect(kinds(await highlight(code, 'ts'))).toContain('keyword');
  expect(kinds(await highlight(code, 'brainfuck'))).toEqual(new Set([undefined]));
});
