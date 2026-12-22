import { defaultLanguage, type LanguageCode, languages } from '@portfolio/shared/languages'
import { getPayload } from 'payload'
import { strings as uiEn } from '../globals/UI'
import config from '../payload.config'
import * as content from './content'

const payload = await getPayload({ config })
const LOCALES = languages.map((l) => l.code)
const uiText: Record<LanguageCode, Record<string, Record<string, string>>> = { fr: content.uiFr, en: uiEn }
const log = (msg: string) => payload.logger.info(`seed: ${msg}`)

type Slugged = 'technologies' | 'topics' | 'projects'
const isEmpty = async (collection: Slugged | 'experience' | 'posts') =>
  (await payload.count({ collection })).totalDocs === 0

const own = { fallbackLocale: false as const, depth: 0 }

const withIds = <T extends object>(existing: { id?: string | null }[] | null | undefined, rows: T[]) =>
  rows.map((row, i) => ({ ...row, id: existing?.[i]?.id ?? undefined }))

{
  const have = new Set(
    (await payload.find({ collection: 'technologies', pagination: false, depth: 0 })).docs.map((d) => d.slug),
  )
  const missing = content.technologies.filter((t) => !have.has(t.slug))
  for (const tech of missing) await payload.create({ collection: 'technologies', data: tech })
  if (missing.length) log(`${missing.length} technologies`)
}
const techIds = new Map(
  (await payload.find({ collection: 'technologies', pagination: false, depth: 0 })).docs.map((d) => [d.slug, d.id]),
)
const ids = (slugs: string[]) => slugs.map((s) => techIds.get(s)).filter((id): id is number => id !== undefined)

if (await isEmpty('topics')) {
  for (const topic of content.topics)
    await payload.create({
      collection: 'topics',
      locale: defaultLanguage,
      data: { slug: topic.slug, name: topic.name[defaultLanguage] },
    })
  log(`${content.topics.length} topics`)
}
for (const locale of LOCALES) {
  let n = 0
  for (const topic of content.topics) {
    const [doc] = (
      await payload.find({ collection: 'topics', locale, ...own, where: { slug: { equals: topic.slug } } })
    ).docs
    if (doc && !doc.name) {
      await payload.update({ collection: 'topics', id: doc.id, locale, data: { name: topic.name[locale] } })
      n++
    }
  }
  if (n) log(`topics in ${locale}: ${n}`)
}
const topicIds = new Map(
  (await payload.find({ collection: 'topics', pagination: false, depth: 0 })).docs.map((d) => [d.slug, d.id]),
)

const projectText = (p: (typeof content.projects)[number], locale: LanguageCode) => ({
  title: p.title[locale],
  summary: content.projectSummary[locale],
  story: content.sampleStory(locale),
})
if (await isEmpty('projects')) {
  for (const p of content.projects) {
    await payload.create({
      collection: 'projects',
      locale: defaultLanguage,
      data: {
        _status: 'published',
        slug: p.slug,
        ongoing: p.ongoing ?? false,
        technologies: ids(p.technologies),
        ...projectText(p, defaultLanguage),
      },
    })
  }
  log(`${content.projects.length} projects`)
}
for (const locale of LOCALES) {
  let n = 0
  for (const p of content.projects) {
    const [doc] = (await payload.find({ collection: 'projects', locale, ...own, where: { slug: { equals: p.slug } } }))
      .docs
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

type Entry = (typeof content.experience)[number]
const entryText = (e: Entry, locale: LanguageCode) => ({
  title: e.title[locale],
  place: e.place[locale],
  text: e.text[locale],
})
if (await isEmpty('experience')) {
  for (const e of content.experience) {
    await payload.create({
      collection: 'experience',
      locale: defaultLanguage,
      data: {
        start: e.start,
        end: e.end,
        ...entryText(e, defaultLanguage),
        items: e.items.map((it) => ({ text: it.text[defaultLanguage], technologies: ids(it.technologies) })),
      },
    })
  }
  log(`${content.experience.length} experience entries`)
}
for (const locale of LOCALES) {
  let n = 0
  const { docs } = await payload.find({ collection: 'experience', locale, ...own, pagination: false })
  for (const e of content.experience) {
    const doc = docs.find((d) => d.start.slice(0, 10) === e.start)
    if (doc && !doc.title) {
      const items = withIds(
        doc.items,
        e.items.map((it) => ({ text: it.text[locale], technologies: ids(it.technologies) })),
      )
      await payload.update({ collection: 'experience', id: doc.id, locale, data: { ...entryText(e, locale), items } })
      n++
    }
  }
  if (n) log(`experience in ${locale}: ${n}`)
}

if (await isEmpty('posts')) {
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
        topics: post.topics.map((s) => topicIds.get(s)).filter((id): id is number => id !== undefined),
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

for (const locale of LOCALES) {
  const site = await payload.findGlobal({ slug: 'site', locale, ...own })
  if (!site.title) {
    await payload.updateGlobal({
      slug: 'site',
      locale,
      data: {
        author: site.author || content.site.author,
        titleSuffix: site.titleSuffix || content.site.titleSuffix,
        title: content.site.title[locale],
        description: content.site.description[locale],
      },
    })
    log(`site in ${locale}`)
  }

  const home = await payload.findGlobal({ slug: 'home', locale, ...own })
  if (!home.hero?.tagline) {
    const h = content.home
    const pick = <K extends string>(o: Record<K, Record<LanguageCode, string>>) =>
      Object.fromEntries(Object.entries(o).map(([k, v]) => [k, (v as Record<LanguageCode, string>)[locale]])) as Record<
        K,
        string
      >
    await payload.updateGlobal({
      slug: 'home',
      locale,
      data: {
        _status: 'published',
        hero: pick(h.hero),
        headings: pick(h.headings),
        about: { text: h.about.text[locale] },
        skills: {
          branches: withIds(
            home.skills?.branches,
            h.skills.map((b) => ({ name: b.name[locale], shape: b.shape, technologies: ids(b.technologies) })),
          ),
        },
        contact: {
          ...pick({
            question: h.contact.question,
            sub: h.contact.sub,
            nameLabel: h.contact.nameLabel,
            emailLabel: h.contact.emailLabel,
            emailHint: h.contact.emailHint,
            subjectLabel: h.contact.subjectLabel,
            messageLabel: h.contact.messageLabel,
            submitLabel: h.contact.submitLabel,
            sent: h.contact.sent,
            failed: h.contact.failed,
          }),
        },
      },
    })
    log(`home in ${locale}`)
  }

  const pages = await payload.findGlobal({ slug: 'pages', locale, ...own })
  if (!pages.projects?.title) {
    const pg = content.pages
    await payload.updateGlobal({
      slug: 'pages',
      locale,
      data: {
        projects: { title: pg.projects.title[locale], lead: pg.projects.lead[locale] },
        blog: { title: pg.blog.title[locale], lead: pg.blog.lead[locale] },
        project: { moreProjects: pg.project.moreProjects[locale] },
        post: { morePosts: pg.post.morePosts[locale] },
      },
    })
    log(`pages in ${locale}`)
  }
  if (!pages.notFound?.title) {
    const nf = content.pages.notFound
    await payload.updateGlobal({
      slug: 'pages',
      locale,
      data: {
        notFound: {
          title: nf.title[locale],
          errorCode: nf.errorCode[locale],
          lead: nf.lead[locale],
          homeLink: nf.homeLink[locale],
          backLink: nf.backLink[locale],
        },
      },
    })
    log(`page not found in ${locale}`)
  }

  const emails = await payload.findGlobal({ slug: 'emails', locale, ...own })
  if (!emails.notification?.subject) {
    const pick = (o: Record<string, Record<LanguageCode, string>>) =>
      Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v[locale]]))
    await payload.updateGlobal({
      slug: 'emails',
      locale,
      data: {
        notification: pick(content.emails.notification),
        confirmation: { enabled: emails.confirmation?.enabled ?? false, ...pick(content.emails.confirmation) },
      },
    })
    log(`emails in ${locale}`)
  }

  const source = uiText[locale]
  const ui = (await payload.findGlobal({ slug: 'ui', locale, ...own })) as unknown as Record<
    string,
    Record<string, string | null> | undefined
  >
  const added = Object.entries(source).flatMap(([g, e]) => Object.keys(e).filter((k) => !ui[g]?.[k]))
  if (added.length) {
    const data = Object.fromEntries(
      Object.entries(source).map(([group, entries]) => [
        group,
        Object.fromEntries(Object.entries(entries).map(([key, text]) => [key, ui[group]?.[key] || text])),
      ]),
    )
    await payload.updateGlobal({ slug: 'ui', locale, data })
    log(`interface text in ${locale}: ${added.length} strings`)
  }
}

log('done')
process.exit(0)
