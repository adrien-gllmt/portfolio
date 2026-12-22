import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import type { GroupField } from 'payload'

export const seoFields = ({
  inside,
  translated = true,
}: {
  inside?: string
  translated?: boolean
} = {}): GroupField => {
  const at = inside ? `${inside}.meta` : 'meta'
  const overrides = { localized: translated }
  return {
    name: 'meta',
    label: 'SEO',
    type: 'group',
    interfaceName: 'Meta',
    admin: {
      description: 'Optional. Left empty, search results and link previews use the page’s own title, text and picture.',
    },
    fields: [
      OverviewField({ titlePath: `${at}.title`, descriptionPath: `${at}.description`, imagePath: `${at}.image` }),
      MetaTitleField({ hasGenerateFn: false, overrides }),
      MetaDescriptionField({ hasGenerateFn: false, overrides }),
      MetaImageField({ relationTo: 'media', hasGenerateFn: false, overrides }),
      PreviewField({ hasGenerateFn: false, titlePath: `${at}.title`, descriptionPath: `${at}.description` }),
      {
        name: 'noindex',
        type: 'checkbox',
        label: 'Hide from search engines',
        admin: {
          description: 'The page stays on the site, but asks search engines not to list it and leaves the sitemap.',
        },
      },
    ],
  }
}
