import { defaultLanguage, type LanguageCode, languages } from '@portfolio/shared/languages'
import { getPayload, type Where } from 'payload'

import { fillTexts } from '../firstContent'
import config from '../payload.config'
import * as content from './content'

const payload = await getPayload({ config })
const LOCALES = languages.map((l) => l.code)
const log = (msg: string) => payload.logger.info(`seed: ${msg}`)

const none = async (collection: 'projects' | 'posts', where?: Where) =>
  (await payload.count({ collection, where })).totalDocs === 0

const idsOf = async (collection: 'technologies' | 'topics') => {
  const { docs } = await payload.find({ collection, pagination: false, depth: 0 })
  const bySlug = new Map(docs.map((d) => [d.slug, d.id]))
  return (slugs: string[]) => slugs.map((slug) => bySlug.get(slug)).filter((id) => id !== undefined)
}

await fillTexts(payload)
const technologyIds = await idsOf('technologies')
const topicIds = await idsOf('topics')

const projectText = (p: (typeof content.projects)[number], locale: LanguageCode) => ({
  title: p.title[locale],
  summary: content.projectSummary[locale],
  story: content.sampleStory(locale),
})
if (await none('projects', { slug: { in: content.projects.map((p) => p.slug) } })) {
  for (const p of content.projects) {
    await payload.create({
      collection: 'projects',
      locale: defaultLanguage,
      data: {
        _status: 'published',
        slug: p.slug,
        ongoing: p.ongoing ?? false,
        technologies: technologyIds(p.technologies),
        ...projectText(p, defaultLanguage),
      },
    })
  }
  log(`${content.projects.length} projects`)
}
for (const locale of LOCALES) {
  let n = 0
  for (const p of content.projects) {
    const [doc] = (
      await payload.find({
        collection: 'projects',
        locale,
        fallbackLocale: false,
        depth: 0,
        where: { slug: { equals: p.slug } },
      })
    ).docs
    if (doc && !doc.title) {
      await payload.update({
        collection: 'projects',
        id: doc.id,
        locale,
        data: { _status: 'published', ...projectText(p, locale) },
      })
      n++
    }
  }
  if (n) log(`projects in ${locale}: ${n}`)
}

if (await none('posts')) {
  for (const [i, post] of content.posts.entries()) {
    await payload.create({
      collection: 'posts',
      data: {
        _status: 'published',
        title: post.title,
        slug: `post-${i + 1}`,
        excerpt: post.excerpt,
        language: post.language,
        publishedAt: new Date(`${post.date}T09:00:00Z`).toISOString(),
        readingTime: post.read,
        topics: topicIds(post.topics),
      },
    })
  }
  log(`${content.posts.length} posts`)
}

{
  const { docs } = await payload.find({
    collection: 'posts',
    limit: 0,
    depth: 0,
    select: { content: true, language: true },
  })
  const bare = docs.filter((p) => !p.content)
  for (const p of bare) {
    await payload.update({ collection: 'posts', id: p.id, data: { content: content.sampleStory(p.language) } })
  }
  if (bare.length) log(`text for ${bare.length} posts`)
}

log('done')
process.exit(0)
