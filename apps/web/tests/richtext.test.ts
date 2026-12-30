import type { FigureBlock } from '@portfolio/cms/types';
import { expect, test } from 'vitest';
import { chapters, hasText, listItems, opensInViewer, type RtNode } from '../src/cms/richtext';

const text = (value: string): RtNode => ({ type: 'text', text: value });
const heading = (value: string): RtNode => ({ type: 'heading', tag: 'h2', children: [text(value)] });
const paragraph = (value: string): RtNode => ({ type: 'paragraph', children: [text(value)] });
const list = (...items: RtNode[][]): RtNode => ({
  type: 'list',
  children: items.map((children) => ({ type: 'listitem', children })),
});
const doc = (...children: RtNode[]) => ({ root: { children } });

test('splits a text at its headings', () => {
  const [intro, why, how] = chapters(doc(paragraph('Hello'), heading('Why'), paragraph('Because'), heading('How')));
  expect(intro).toEqual({ id: 'intro', title: '', nodes: [paragraph('Hello')] });
  expect(why).toEqual({ id: 'why', title: 'Why', nodes: [paragraph('Because')] });
  expect(how).toEqual({ id: 'how', title: 'How', nodes: [] });
});

test('gives every chapter an address of its own, away from the ids of the page', () => {
  const titles = ['Why', 'Why', 'Why 2', 'Main', 'Project', 'Project title', '日本語'];
  const ids = chapters(doc(...titles.map(heading))).map((c) => c.id);
  expect(ids).toEqual(['why', 'why-2', 'why-2-2', 'main-2', 'project-2', 'project-title-2', 'chapter']);
  const all = ids.flatMap((id) => [id, `${id}-title`]);
  expect(new Set(all).size).toBe(all.length);
});

test.each([null, undefined, {}, { root: null }])('a text that is %j has no chapters', (empty) => {
  expect(chapters(empty)).toEqual([]);
});

test('puts a nested list inside the item it follows', () => {
  const nested = list([text('inside')]);
  expect(listItems(list([text('first')], [nested], [text('second')]))).toEqual([
    [text('first'), nested],
    [text('second')],
  ]);
});

test('a text emptied in the CMS counts as none', () => {
  const emptied: RtNode = { type: 'paragraph', children: [] };
  expect(hasText([])).toBe(false);
  expect(hasText([emptied])).toBe(false);
  expect(hasText([emptied, paragraph(' ')])).toBe(false);
  expect(hasText([emptied, paragraph('Hello')])).toBe(true);
});

test('a picture opens in the viewer unless its box is unticked', () => {
  const figure = (inViewer?: boolean | null) => ({ blockType: 'figure', inViewer }) as FigureBlock;
  expect([true, false, null, undefined].map((box) => opensInViewer(figure(box)))).toEqual([true, false, true, true]);
});
