import type { CodeBlock, FigureBlock, NoteBlock } from '@portfolio/cms/types';
import { slugify } from '@portfolio/shared/slug';

export interface RtNode {
  type: string;
  version?: number;
  children?: RtNode[];
  text?: string;
  format?: number | string;
  tag?: string;
  listType?: string;
  fields?: Record<string, unknown>;
  [k: string]: unknown;
}

export type BlockFields = FigureBlock | CodeBlock | NoteBlock;

export interface RtDoc {
  root: { children: RtNode[] };
}

export const nodesOf = (doc: unknown): RtNode[] => (doc as RtDoc | null | undefined)?.root?.children ?? [];

export const textOf = (node: RtNode): string => node.text ?? (node.children ?? []).map(textOf).join('');

// A text emptied in the CMS keeps an empty paragraph
export const hasText = (nodes: RtNode[]) => nodes.some((n) => textOf(n).trim() !== '');

// A figure from before the tick box existed has no answer, and is ticked
export const opensInViewer = (figure: FigureBlock) => figure.inViewer !== false;

const anchor = (text: string) => slugify(text) || 'chapter';

export interface Chapter {
  id: string;
  title: string;
  nodes: RtNode[];
}

// Ids the pages around a write-up already use (BaseLayout, SiteHeader, LangMenu, Toc, Viewer, project and post pages)
const TAKEN = [
  'top',
  'main',
  'site-menu',
  'langs-head',
  'langs-menu',
  'langs-foot',
  'toc-title',
  'project-cover',
  'project-title',
  'post-title',
  'more-title',
  'viewer-now',
];

export function chapters(doc: unknown): Chapter[] {
  const out: Chapter[] = [];
  const used = new Set<string>(TAKEN);
  const free = (id: string) => !used.has(id) && !used.has(`${id}-title`);
  for (const node of nodesOf(doc)) {
    if (node.type === 'heading' && node.tag === 'h2') {
      const title = textOf(node);
      let id = anchor(title);
      for (let n = 2; !free(id); n++) id = `${anchor(title)}-${n}`;
      used.add(id).add(`${id}-title`);
      out.push({ id, title, nodes: [] });
    } else {
      if (!out.length) {
        out.push({ id: 'intro', title: '', nodes: [] });
        used.add('intro');
      }
      out[out.length - 1].nodes.push(node);
    }
  }
  return out;
}

// Lexical keeps a nested list in an item of its own after its parent item; it moves into that item, as in HTML
export function listItems(list: RtNode): RtNode[][] {
  const items: RtNode[][] = [];
  for (const li of list.children ?? []) {
    const content = li.children ?? [];
    const nestedOnly = content.length > 0 && content.every((c) => c.type === 'list');
    if (nestedOnly && items.length) items[items.length - 1].push(...content);
    else items.push([...content]);
  }
  return items;
}
