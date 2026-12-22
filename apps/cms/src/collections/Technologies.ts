import type { CollectionConfig } from 'payload'

import { anyone, signedIn } from '../access'
import { slugField } from '../fields/slug'

export const Technologies: CollectionConfig = {
  slug: 'technologies',
  labels: { singular: 'Technology', plural: 'Technologies' },
  orderable: true,
  admin: {
    group: 'Lists',
    useAsTitle: 'name',
    defaultColumns: ['name', 'kind'],
    description: 'Drag the rows to set the order of the filters on the Projects page.',
  },
  access: { read: anyone, create: signedIn, update: signedIn, delete: signedIn },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'language',
      options: [
        { label: 'Language', value: 'language' },
        { label: 'Framework', value: 'framework' },
        { label: 'Tool', value: 'tool' },
        { label: 'Design', value: 'design' },
      ],
      admin: { description: 'Languages and frameworks become the Projects page’s two filter groups.' },
    },
    slugField('name'),
  ],
}
