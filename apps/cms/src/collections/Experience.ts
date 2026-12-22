import type { CollectionConfig } from 'payload'

import { anyone, signedIn } from '../access'

export const Experience: CollectionConfig = {
  slug: 'experience',
  labels: { singular: 'Experience', plural: 'Experience' },
  defaultSort: '-start',
  admin: {
    group: 'Content',
    useAsTitle: 'title',
    defaultColumns: ['title', 'place', 'start', 'end'],
  },
  access: { read: anyone, create: signedIn, update: signedIn, delete: signedIn },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'title',
          type: 'text',
          required: true,
          localized: true,
          admin: { description: 'The role or the degree.' },
        },
        { name: 'place', type: 'text', localized: true, admin: { description: 'Company or school, and the city.' } },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'start',
          type: 'date',
          required: true,
          admin: { date: { pickerAppearance: 'monthOnly', displayFormat: 'MMM yyyy' } },
        },
        {
          name: 'end',
          type: 'date',
          admin: {
            date: { pickerAppearance: 'monthOnly', displayFormat: 'MMM yyyy' },
            description: 'Leave empty while it’s ongoing: it then shows as current.',
          },
        },
      ],
    },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    {
      name: 'text',
      type: 'textarea',
      localized: true,
      admin: { description: 'What you do or did there, in one or two sentences.' },
    },
    {
      name: 'items',
      type: 'array',
      labels: { singular: 'Item', plural: 'Items' },
      admin: { description: 'Tasks or subjects, each with its technologies.' },
      fields: [
        { name: 'text', type: 'text', required: true, localized: true },
        {
          name: 'technologies',
          type: 'relationship',
          relationTo: 'technologies',
          hasMany: true,
          admin: { isSortable: true },
        },
      ],
    },
  ],
}
