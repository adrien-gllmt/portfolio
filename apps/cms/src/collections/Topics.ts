import type { CollectionConfig } from 'payload'

import { anyone, signedIn } from '../access'
import { slugField } from '../fields/slug'

export const Topics: CollectionConfig = {
  slug: 'topics',
  labels: { singular: 'Topic', plural: 'Topics' },
  orderable: true,
  admin: {
    group: 'Lists',
    useAsTitle: 'name',
    description: 'Drag the rows to set the order of the filters on the Blog page.',
  },
  access: { read: anyone, create: signedIn, update: signedIn, delete: signedIn },
  fields: [{ name: 'name', type: 'text', required: true, localized: true }, slugField('name')],
}
