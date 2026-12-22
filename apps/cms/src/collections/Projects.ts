import type { CollectionConfig } from 'payload'

import { publishedOrSignedIn, signedIn } from '../access'
import { writeUpEditor } from '../fields/richText'
import { seoFields } from '../fields/seo'
import { slugField } from '../fields/slug'
import { webAddress } from '../fields/webAddress'

export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: { singular: 'Project', plural: 'Projects' },
  orderable: true,
  admin: {
    group: 'Content',
    useAsTitle: 'title',
    defaultColumns: ['title', 'year', 'ongoing', '_status'],
    description: 'Drag the rows to set their order on the site; the first ones show on Home.',
  },
  access: { read: publishedOrSignedIn, create: signedIn, update: signedIn, delete: signedIn },
  versions: { drafts: { autosave: true }, maxPerDoc: 50 },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'summary',
      type: 'textarea',
      required: true,
      localized: true,
      admin: { description: 'One line on what it is and who it is for. Shown on the card.' },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Write-up',
          fields: [
            {
              name: 'cover',
              type: 'upload',
              relationTo: 'media',
              admin: { description: 'The card’s picture, and the cover of the project’s page.' },
            },
            {
              name: 'story',
              type: 'richText',
              localized: true,
              editor: writeUpEditor,
              admin: { description: 'Each Heading 2 starts a chapter, listed under “On this page”.' },
            },
          ],
        },
        {
          label: 'Details',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'year', type: 'number', min: 2000, max: 2100, admin: { width: '50%' } },
                {
                  name: 'ongoing',
                  type: 'checkbox',
                  label: 'Still in progress',
                  admin: { width: '50%', description: 'Shows “In progress” instead of the year.' },
                },
              ],
            },
            {
              name: 'technologies',
              type: 'relationship',
              relationTo: 'technologies',
              hasMany: true,
              admin: {
                isSortable: true,
                description: 'The stack, in this order. Languages and frameworks also make the project filterable.',
              },
            },
            {
              type: 'row',
              fields: [
                { name: 'url', type: 'text', label: 'Live site', validate: webAddress, admin: { width: '50%' } },
                { name: 'source', type: 'text', label: 'Source code', validate: webAddress, admin: { width: '50%' } },
              ],
            },
          ],
        },
        { label: 'SEO', fields: [seoFields()] },
      ],
    },
    slugField(),
  ],
}
