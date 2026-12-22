import type { Block } from 'payload'

export const Note: Block = {
  slug: 'note',
  labels: { singular: 'Note', plural: 'Notes' },
  interfaceName: 'NoteBlock',
  fields: [
    { name: 'lead', type: 'text', defaultValue: 'Note.' },
    { name: 'text', type: 'textarea', required: true },
  ],
}
