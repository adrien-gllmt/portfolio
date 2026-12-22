import type { Block } from 'payload'

export const Figure: Block = {
  slug: 'figure',
  labels: { singular: 'Figure', plural: 'Figures' },
  interfaceName: 'FigureBlock',
  fields: [
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    { name: 'caption', type: 'text', admin: { description: 'Shown under the picture.' } },
  ],
}
