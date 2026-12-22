import { defaultLanguage, languages } from '@portfolio/shared/languages'
import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import { publishedOrSignedIn, signedIn } from '../access'
import { writeUpEditor } from '../fields/richText'
import { seoFields } from '../fields/seo'
import { slugField } from '../fields/slug'

type LexicalNode = { text?: string; children?: LexicalNode[]; fields?: { code?: string; text?: string } }

const countWords = (node: LexicalNode | undefined): number => {
  if (!node) return 0
  const own = [node.text, node.fields?.text, node.fields?.code]
    .filter((s): s is string => typeof s === 'string')
    .reduce((n, s) => n + s.split(/\s+/).filter(Boolean).length, 0)
  return own + (node.children ?? []).reduce((n, child) => n + countWords(child), 0)
}

const setReadingTime: CollectionBeforeChangeHook = ({ data }) => {
  const words = countWords(data.content?.root)
  if (words === 0) return data
  return { ...data, readingTime: Math.max(1, Math.round(words / 200)) }
}

export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: 'Post', plural: 'Posts' },
  defaultSort: '-publishedAt',
  admin: {
    group: 'Content',
    useAsTitle: 'title',
    defaultColumns: ['title', 'language', 'publishedAt', '_status'],
  },
  access: { read: publishedOrSignedIn, create: signedIn, update: signedIn, delete: signedIn },
  versions: { drafts: { autosave: true }, maxPerDoc: 50 },
  hooks: { beforeChange: [setReadingTime] },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
      admin: { description: 'One or two sentences, shown in the list.' },
    },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    { name: 'content', type: 'richText', editor: writeUpEditor },
    seoFields({ translated: false }),
    slugField(),
    {
      name: 'language',
      type: 'select',
      required: true,
      defaultValue: defaultLanguage,
      options: languages.map((l) => ({ label: l.name, value: l.code })),
      admin: { position: 'sidebar', description: 'The language the post is written in.' },
    },
    {
      name: 'publishedAt',
      type: 'date',
      required: true,
      // Today in Paris, at noon UTC as the date picker stores a day: the same date in every time zone
      defaultValue: () =>
        `${new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date())}T12:00:00.000Z`,
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' } },
    },
    { name: 'topics', type: 'relationship', relationTo: 'topics', hasMany: true, admin: { position: 'sidebar' } },
    {
      name: 'readingTime',
      type: 'number',
      admin: { position: 'sidebar', readOnly: true, description: 'Minutes, counted from the content when saving.' },
    },
  ],
}
