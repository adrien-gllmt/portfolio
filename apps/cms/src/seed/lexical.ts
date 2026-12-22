import { randomBytes } from 'node:crypto'

const base = { format: '' as const, indent: 0, version: 1, direction: 'ltr' as const }
const text = (t: string) => ({ type: 'text', text: t, format: 0, style: '', mode: 'normal', detail: 0, version: 1 })

export const p = (t: string) => ({ ...base, type: 'paragraph', textFormat: 0, textStyle: '', children: [text(t)] })
export const h2 = (t: string) => ({ ...base, type: 'heading', tag: 'h2', children: [text(t)] })
export const ul = (items: string[]) => ({
  ...base,
  type: 'list',
  listType: 'bullet',
  tag: 'ul',
  start: 1,
  children: items.map((t, i) => ({ ...base, type: 'listitem', value: i + 1, children: [text(t)] })),
})
export const block = (blockType: string, fields: Record<string, unknown>) => ({
  type: 'block',
  format: '',
  version: 2,
  fields: { id: randomBytes(12).toString('hex'), blockName: '', blockType, ...fields },
})

type Node = { type: string; version: number; [k: string]: unknown }
export const doc = (...children: Node[]) => ({ root: { ...base, type: 'root', children } })
