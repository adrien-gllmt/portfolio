import type { Block } from 'payload'

export const Figure: Block = {
  slug: 'figure',
  labels: { singular: 'Figure', plural: 'Figures' },
  interfaceName: 'FigureBlock',
  fields: [
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    { name: 'caption', type: 'text', admin: { description: 'Shown under the picture.' } },
    {
      name: 'inViewer',
      label: 'Opens in the viewer',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description:
          'A click on the picture shows it above the page, where it can be zoomed, downloaded and shared. Unticked, it stays in the text and the viewer skips it.',
      },
    },
  ],
}
