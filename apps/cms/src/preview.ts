import type { LivePreviewConfig } from 'payload'
import { defaultLanguage } from '@portfolio/shared/languages'
import { documentPath, localePath } from '@portfolio/shared/paths'
import { linkToken } from '@portfolio/shared/preview-token'

const pathOf = (slug: string | undefined, data: Record<string, unknown>, lang: string) => {
  switch (slug) {
    case 'home':
      return localePath(lang)
    case 'pages':
      return localePath(lang, 'projects/')
    case 'projects':
    case 'posts':
      return typeof data.slug === 'string' && data.slug ? documentPath(slug, data.slug, lang) : null
    default:
      return null
  }
}

export const livePreview: LivePreviewConfig & { collections: string[]; globals: string[] } = {
  collections: ['projects', 'posts'],
  globals: ['home', 'pages'],
  breakpoints: [
    { name: 'phone', label: 'Phone', width: 375, height: 812 },
    { name: 'tablet', label: 'Tablet', width: 768, height: 1024 },
    { name: 'desktop', label: 'Desktop', width: 1440, height: 900 },
  ],
  url: ({ data, collectionConfig, globalConfig, locale }) => {
    const secret = process.env.PREVIEW_SECRET
    if (!secret || secret.length < 32) return null
    const path = pathOf(collectionConfig?.slug ?? globalConfig?.slug, data, locale?.code || defaultLanguage)
    if (path === null) return null
    const base = process.env.PREVIEW_URL || 'http://localhost:4322/preview/'
    const url = new URL(path.slice(1), base.endsWith('/') ? base : `${base}/`)
    url.searchParams.set('preview', linkToken(secret))
    return url.href
  },
}
