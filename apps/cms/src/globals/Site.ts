import type { GlobalConfig } from 'payload'

import { anyone, signedIn } from '../access'
import { webAddress } from '../fields/webAddress'

export const Site: GlobalConfig = {
  slug: 'site',
  label: 'Site',
  admin: { group: 'Site' },
  access: { read: anyone, update: signedIn },
  fields: [
    {
      name: 'author',
      type: 'text',
      required: true,
      admin: { description: 'Your name: Home’s heading and the logo’s label.' },
    },
    {
      name: 'titleSuffix',
      type: 'text',
      label: 'Name in page titles',
      admin: {
        description:
          'Follows every other page’s title in browser tabs and search results: “Projets | Adrien GUILLEMOT”. Empty, your name is used.',
      },
    },
    {
      name: 'contactInbox',
      label: 'Contact messages go to',
      type: 'email',
      access: { read: ({ req }) => Boolean(req.user) },
      admin: {
        description:
          'Where the contact form’s messages are emailed. Empty, they are only kept in Inbox → Messages. Not public.',
      },
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      localized: true,
      admin: { description: 'Home’s page title, in search results and browser tabs.' },
    },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      localized: true,
      admin: { description: 'The default description for search results and link previews.' },
    },
    {
      name: 'shareImage',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description:
          'The default picture for link previews, when a page has none of its own: cropped to 1200 × 630 around its focal point. Not an SVG, which link previews can’t show.',
      },
    },
    {
      name: 'cv',
      type: 'upload',
      relationTo: 'media',
      localized: true,
      filterOptions: { mimeType: { equals: 'application/pdf' } },
      admin: {
        description: 'The CV as a PDF, one per language. A language without its own uses the default language’s.',
      },
    },
    {
      name: 'socials',
      type: 'array',
      labels: { singular: 'Link', plural: 'Social links' },
      admin: { description: 'Shown as icons in the footer.' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'platform',
              type: 'select',
              required: true,
              options: [
                { label: 'GitHub', value: 'github' },
                { label: 'LinkedIn', value: 'linkedin' },
              ],
            },
            { name: 'url', type: 'text', required: true, validate: webAddress },
          ],
        },
      ],
    },
  ],
}
