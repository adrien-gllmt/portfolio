import type { GlobalConfig } from 'payload'

import { anyone, signedIn } from '../access'
import { seoFields } from '../fields/seo'

const intro = (name: string, label: string) => ({
  name,
  label,
  type: 'group' as const,
  fields: [
    { name: 'title', type: 'text' as const, required: true, localized: true },
    { name: 'lead', type: 'textarea' as const, required: true, localized: true },
    seoFields({ inside: name }),
  ],
})

export const Pages: GlobalConfig = {
  slug: 'pages',
  label: 'Pages',
  admin: {
    group: 'Site',
    description:
      'Live Preview shows the Projects page for all of these texts: the others show on their own pages once saved.',
  },
  access: { read: anyone, update: signedIn },
  fields: [
    intro('projects', 'Projects page'),
    intro('blog', 'Blog page'),
    {
      name: 'project',
      label: 'A project’s page',
      type: 'group',
      fields: [{ name: 'moreProjects', type: 'text', required: true, localized: true, label: 'More projects heading' }],
    },
    {
      name: 'post',
      label: 'A post’s page',
      type: 'group',
      fields: [{ name: 'morePosts', type: 'text', required: true, localized: true, label: 'More posts heading' }],
    },
    {
      name: 'notFound',
      label: 'Page not found (404)',
      type: 'group',
      admin: {
        description:
          'Shown for an address that leads nowhere, with one link: back to the last page the visitor saw on the site, or to Home when there is none.',
      },
      fields: [
        { name: 'title', type: 'text', required: true, localized: true },
        {
          name: 'errorCode',
          type: 'text',
          required: true,
          localized: true,
          label: 'Error code',
          admin: { description: 'Opens the lead, in bold, so the page says which error it is.' },
        },
        { name: 'lead', type: 'textarea', required: true, localized: true },
        { name: 'homeLink', type: 'text', required: true, localized: true, label: 'Link to Home' },
        {
          name: 'backLink',
          type: 'text',
          required: true,
          localized: true,
          label: 'Link to the last page seen',
          admin: { description: 'Replaces the link to Home when the visitor came from another page of the site.' },
        },
      ],
    },
  ],
}
