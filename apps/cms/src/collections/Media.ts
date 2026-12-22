import { defaultLanguage } from '@portfolio/shared/languages'
import { pictureWidths, widestPicture } from '@portfolio/shared/pictures'
import type { CollectionBeforeReadHook, CollectionConfig, ImageSize } from 'payload'

import { anyone, signedIn } from '../access'
import { notFoundUnlessRecorded } from '../uploads/notFoundUnlessRecorded'

const quiet = { disableGroupBy: true, disableListColumn: true, disableListFilter: true }
const webp = { format: 'webp', options: { quality: 80 } } as const

export const imageSizes: ImageSize[] = [
  ...pictureWidths.map((width) => ({ name: `w${width}`, width, formatOptions: webp, admin: quiet })),
  // `true` still makes it, as wide as the picture if narrower; unset, Payload skips sizes wider than the picture
  { name: 'full', width: widestPicture, withoutEnlargement: true, formatOptions: webp, admin: quiet },
  { name: 'w160', width: 160, formatOptions: webp, admin: quiet },
  {
    name: 'share',
    width: 1200,
    height: 630,
    formatOptions: { format: 'jpeg', options: { quality: 82, mozjpeg: true } },
    admin: quiet,
  },
]

// Before reading, a localized field still holds every language's text
const noteAltLanguage: CollectionBeforeReadHook = ({ doc, req }) => {
  const alt: unknown = doc.alt
  if (!alt || typeof alt !== 'object' || !req.locale || req.locale === 'all') return doc
  const text = alt as Record<string, string | null | undefined>
  const language = text[req.locale] ? req.locale : text[defaultLanguage] ? defaultLanguage : null
  return { ...doc, altLanguage: language }
}

export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Content' },
  access: { read: anyone, create: signedIn, update: signedIn, delete: signedIn },
  upload: {
    staticDir: process.env.MEDIA_DIR ?? 'media',
    mimeTypes: ['image/*', 'application/pdf'],
    handlers: [notFoundUnlessRecorded],
    imageSizes,
    adminThumbnail: 'w160',
  },
  hooks: { beforeRead: [noteAltLanguage] },
  fields: [
    {
      name: 'decorative',
      type: 'checkbox',
      label: 'Decorative',
      defaultValue: false,
      admin: {
        description:
          'Adds nothing a reader would miss (an ornament, a texture): screen readers skip it, in every language.',
      },
    },
    {
      name: 'alt',
      type: 'text',
      localized: true,
      admin: {
        description:
          'Describes the picture for people who cannot see it, in each language. Left empty in a language, its pages use the French text, marked as French.',
        condition: (data) => !data?.decorative,
      },
    },
    { name: 'altLanguage', type: 'text', virtual: true, admin: { hidden: true } },
  ],
}
