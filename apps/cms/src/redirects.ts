import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { languages } from '@portfolio/shared/languages'
import {
  documentPath,
  type PageCollection,
  pageCollections,
  type RedirectCode,
  redirectCodes,
} from '@portfolio/shared/paths'
import type {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  CollectionConfig,
  Field,
  FieldHook,
  Plugin,
  TextFieldSingleValidation,
} from 'payload'
import { text } from 'payload/shared'

import { anyone, signedIn } from './access'
import { webAddress } from './fields/webAddress'
import { rebuildOnChange } from './rebuild'

const MOVED: RedirectCode = '308'

type Page = { id: number; slug?: string | null; _status?: 'draft' | 'published' | null }

const isPage = (slug: string): slug is PageCollection => (pageCollections as string[]).includes(slug)

const onSite =
  (pattern: RegExp, example: string): TextFieldSingleValidation =>
  (value, options) => {
    const checked = text(value, options)
    if (checked !== true || !value) return checked
    return pattern.test(value) ? true : `Enter an address on this site, starting with /, like ${example}`
  }

const oldAddress = onSite(/^\/[^\s?#"'\\$]*$/, '/projects/old-name/')
const siteAddress = onSite(/^\/[^\s"'\\$]*$/, '/#contact')

const destination: TextFieldSingleValidation = (value, options) =>
  typeof value === 'string' && value.trim().startsWith('/')
    ? siteAddress(value.trim(), options)
    : webAddress(value, options)

// A whole address pasted in keeps its path
const pathOnly: FieldHook = ({ value }) => {
  if (typeof value !== 'string' || !value.trim()) return value
  const address = value.trim()
  const url = URL.canParse(address) ? new URL(address) : null
  const path = url && (url.protocol === 'https:' || url.protocol === 'http:') ? url.pathname : address
  return path.startsWith('/') ? path : `/${path}`
}

const checked = (field: Field): Field => {
  if (!('name' in field)) return field
  if (field.name === 'from' && field.type === 'text' && !field.hasMany) {
    return {
      ...field,
      validate: oldAddress,
      hooks: { beforeValidate: [pathOnly] },
      admin: {
        description:
          'The old address, from the site’s root: /projects/old-name/. Each language has its own: /en/projects/old-name/.',
      },
    }
  }
  if (field.name === 'to' && field.type === 'group') {
    const url = 'An address on this site, like /blog/ or /#contact, or a full one, like https://…'
    return {
      ...field,
      fields: field.fields.map((sub) =>
        'name' in sub && sub.name === 'url' && sub.type === 'text' && !sub.hasMany
          ? { ...sub, validate: destination, admin: { ...sub.admin, description: url } }
          : sub,
      ),
    }
  }
  return field
}

const liveSlugKey = (collection: string, id: number | string) => `redirects:live-slug:${collection}:${id}`

// Saving a draft leaves the published document alone: it holds the slug visitors know
const rememberLiveSlug: CollectionBeforeChangeHook = async ({ collection, data, operation, originalDoc, req }) => {
  if (operation !== 'update' || data._status === 'draft' || !originalDoc?.id || !isPage(collection.slug)) return data
  const live = (await req.payload.findByID({
    collection: collection.slug,
    id: originalDoc.id,
    depth: 0,
    draft: false,
    overrideAccess: true,
    req,
  })) as Page
  // A call given req hands req a copy of its context: the hook's own context is left behind
  if (live._status === 'published' && live.slug) req.context[liveSlugKey(collection.slug, originalDoc.id)] = live.slug
  return data
}

const followSlug: CollectionAfterChangeHook = async ({ collection, context, doc, req }) => {
  const page = doc as Page
  if (page._status !== 'published' || !page.slug || !isPage(collection.slug)) return doc
  const relationTo = collection.slug
  const slug = page.slug
  const former = context[liveSlugKey(relationTo, page.id)]
  // A redirect from where the page now lives would hide it
  await req.payload.delete({
    collection: 'redirects',
    where: { from: { in: languages.map(({ code }) => documentPath(relationTo, slug, code)) } },
    overrideAccess: true,
    req,
  })
  if (typeof former !== 'string' || former === slug) return doc
  for (const { code } of languages) {
    const from = documentPath(relationTo, former, code)
    const data = { from, to: { type: 'reference' as const, reference: { relationTo, value: page.id } }, type: MOVED }
    const { docs } = await req.payload.find({
      collection: 'redirects',
      where: { from: { equals: from } },
      depth: 0,
      limit: 1,
      overrideAccess: true,
      req,
    })
    if (docs[0]) await req.payload.update({ collection: 'redirects', id: docs[0].id, data, overrideAccess: true, req })
    else await req.payload.create({ collection: 'redirects', data, overrideAccess: true, req })
  }
  return doc
}

// Before: deleting the page takes its rows in redirects_rels with it, and the query below needs them
const dropRedirects: CollectionBeforeDeleteHook = async ({ collection, id, req }) => {
  if (!isPage(collection.slug)) return
  await req.payload.delete({
    collection: 'redirects',
    where: {
      and: [{ 'to.reference.relationTo': { equals: collection.slug } }, { 'to.reference.value': { equals: id } }],
    },
    overrideAccess: true,
    req,
  })
}

const followSlugs = (collection: CollectionConfig): CollectionConfig => ({
  ...collection,
  hooks: {
    ...collection.hooks,
    beforeChange: [...(collection.hooks?.beforeChange ?? []), rememberLiveSlug],
    afterChange: [...(collection.hooks?.afterChange ?? []), followSlug],
    beforeDelete: [...(collection.hooks?.beforeDelete ?? []), dropRedirects],
  },
})

const addList = redirectsPlugin({
  collections: pageCollections,
  redirectTypes: [...redirectCodes],
  redirectTypeFieldOverride: {
    defaultValue: MOVED,
    admin: { description: 'Moved for good: 301 or 308. For a while: 302 or 307.' },
  },
  overrides: {
    labels: { singular: 'Redirect', plural: 'Redirects' },
    admin: {
      group: 'Site',
      useAsTitle: 'from',
      defaultColumns: ['from', 'to.type', 'type', 'updatedAt'],
      description:
        'Old addresses and where they lead. Publishing a project or post under a new slug adds its old addresses here.',
    },
    access: { read: anyone, create: signedIn, update: signedIn, delete: signedIn },
    fields: ({ defaultFields }) => defaultFields.map(checked),
  },
})

export const redirects: Plugin = async (incoming) => {
  const config = await addList(incoming)
  return {
    ...config,
    collections: config.collections?.map((c) =>
      c.slug === 'redirects' ? rebuildOnChange(c) : isPage(c.slug) ? followSlugs(c) : c,
    ),
  }
}
