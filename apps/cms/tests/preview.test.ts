import { verify } from '@portfolio/shared/preview-token'
import type { PayloadRequest } from 'payload'
import { beforeEach, expect, test, vi } from 'vitest'

import { fromPreview, publishedOrSignedIn } from '../src/access'
import { livePreview } from '../src/preview'

const secret = 'one secret of thirty-two letters'
const short = 'too short'

beforeEach(() => {
  vi.stubEnv('PREVIEW_SECRET', secret)
  vi.stubEnv('PREVIEW_URL', 'https://cms.example.com/preview')
})

type Url = Extract<typeof livePreview.url, (...args: never[]) => unknown>
const open = (kind: 'collection' | 'global', slug: string, data: object, locale = 'fr') =>
  (livePreview.url as Url)({
    data,
    [`${kind}Config`]: { slug },
    locale: { code: locale },
  } as unknown as Parameters<Url>[0]) as string | null

test.each([
  ['collection', 'projects', { slug: 'tower' }, 'fr', '/preview/projects/tower/'],
  ['collection', 'posts', { slug: 'hello' }, 'en', '/preview/en/blog/hello/'],
  ['global', 'home', {}, 'en', '/preview/en/'],
  ['global', 'pages', {}, 'fr', '/preview/projects/'],
] as const)('the %s %s opens its page, with a link the site accepts', (kind, slug, data, locale, path) => {
  const url = new URL(open(kind, slug, data, locale) ?? '')
  expect(url.origin + url.pathname).toBe(`https://cms.example.com${path}`)
  expect(verify(secret, 'link', url.searchParams.get('preview') ?? undefined)).toBe(true)
})

test('there is nothing to open before a page has an address, or without a proper secret', () => {
  expect(open('collection', 'projects', {})).toBeNull()
  expect(open('collection', 'media', { slug: 'x' })).toBeNull()
  vi.stubEnv('PREVIEW_SECRET', short)
  expect(open('global', 'home', {})).toBeNull()
})

const request = (sent?: string, user?: object) =>
  ({ headers: new Headers(sent ? { 'x-preview-secret': sent } : undefined), user }) as unknown as PayloadRequest

test('drafts are for the preview server and whoever is signed in', () => {
  const reads = (req: PayloadRequest) => publishedOrSignedIn({ req })
  expect(reads(request(secret))).toBe(true)
  expect(reads(request(undefined, { id: 1 }))).toBe(true)
  const published = { _status: { equals: 'published' } }
  expect(reads(request())).toEqual(published)
  expect(reads(request('another secret of thirty letters'))).toEqual(published)
})

test('a short secret opens nothing, even when it is the right one', () => {
  vi.stubEnv('PREVIEW_SECRET', short)
  expect(fromPreview(request(short))).toBe(false)
})
