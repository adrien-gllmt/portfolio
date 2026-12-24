import path from 'node:path'
import { defaultLanguage, type LanguageCode, languages } from '@portfolio/shared/languages'
import type { Payload, PayloadRequest } from 'payload'

import { strings as uiEn } from '../globals/UI'
import { type Picture, type PictureIds, pictures, project, story } from './project'
import * as texts from './texts'

type Localized = Record<LanguageCode, string>
type Groups = Record<string, Record<string, string>>
type Request = Partial<PayloadRequest>
type Ids = (slugs: string[]) => number[]

const LOCALES = languages.map((l) => l.code)
const TRANSLATIONS = LOCALES.filter((l) => l !== defaultLanguage)
const uiText: Record<LanguageCode, Groups> = { fr: texts.uiFr, en: uiEn }

const pick = <K extends string>(group: Record<K, Localized>, locale: LanguageCode) =>
  Object.fromEntries(Object.entries<Localized>(group).map(([key, text]) => [key, text[locale]])) as Record<K, string>

const withIds = <T extends object>(existing: { id?: string | null }[] | null | undefined, rows: T[]) =>
  rows.map((row, i) => ({ ...row, id: existing?.[i]?.id ?? undefined }))

const own = (req: Request, locale: LanguageCode = defaultLanguage) => ({
  locale,
  fallbackLocale: false as const,
  depth: 0,
  // A copy: Payload keeps each call's language on the request it is given
  req: { ...req },
})

export async function createFirstContent(payload: Payload): Promise<boolean> {
  const site = await payload.findGlobal({ slug: 'site', depth: 0 })
  // A required field: only a new CMS, where Site was never saved, has none
  if (site.author) return false
  const transactionID = (await payload.db.beginTransaction()) ?? undefined
  try {
    const req = { transactionID, context: { firstContent: true } }
    const ids = await fillTexts(payload, req)
    await addProject(payload, req, ids)
    if (transactionID) await payload.db.commitTransaction(transactionID)
  } catch (err) {
    if (transactionID) await payload.db.rollbackTransaction(transactionID)
    throw err
  }
  payload.logger.info('first content: created')
  return true
}

export async function fillTexts(payload: Payload, req: Request = {}): Promise<Ids> {
  const ids = await fillTechnologies(payload, req)
  await fillTopics(payload, req)
  await fillExperience(payload, req, ids)
  for (const locale of LOCALES) {
    await fillSite(payload, req, locale)
    await fillHome(payload, req, locale, ids)
    await fillPages(payload, req, locale)
    await fillEmails(payload, req, locale)
    await fillInterface(payload, req, locale)
  }
  return ids
}

async function fillTechnologies(payload: Payload, req: Request): Promise<Ids> {
  const { docs } = await payload.find({ collection: 'technologies', pagination: false, ...own(req) })
  const bySlug = new Map(docs.map((d) => [d.slug, d.id]))
  for (const data of texts.technologies) {
    if (bySlug.has(data.slug)) continue
    const { id } = await payload.create({ collection: 'technologies', data, ...own(req) })
    bySlug.set(data.slug, id)
  }
  return (slugs) => slugs.map((slug) => bySlug.get(slug)).filter((id) => id !== undefined)
}

async function fillTopics(payload: Payload, req: Request) {
  const { totalDocs } = await payload.count({ collection: 'topics', ...own(req) })
  if (totalDocs === 0) {
    for (const { slug, name } of texts.topics) {
      await payload.create({ collection: 'topics', data: { slug, name: name[defaultLanguage] }, ...own(req) })
    }
  }
  for (const locale of LOCALES) {
    const { docs } = await payload.find({ collection: 'topics', pagination: false, ...own(req, locale) })
    for (const { slug, name } of texts.topics) {
      const doc = docs.find((d) => d.slug === slug)
      if (!doc || doc.name) continue
      await payload.update({ collection: 'topics', id: doc.id, data: { name: name[locale] }, ...own(req, locale) })
    }
  }
}

async function fillExperience(payload: Payload, req: Request, ids: Ids) {
  const entry = ({ title, place, text, items }: (typeof texts.experience)[number], locale: LanguageCode) => ({
    ...pick({ title, place, text }, locale),
    items: items.map((item) => ({ text: item.text[locale], technologies: ids(item.technologies) })),
  })
  const { totalDocs } = await payload.count({ collection: 'experience', ...own(req) })
  if (totalDocs === 0) {
    for (const e of texts.experience) {
      const data = { start: e.start, end: e.end, ...entry(e, defaultLanguage) }
      await payload.create({ collection: 'experience', data, ...own(req) })
    }
  }
  for (const locale of LOCALES) {
    const { docs } = await payload.find({ collection: 'experience', pagination: false, ...own(req, locale) })
    for (const e of texts.experience) {
      const doc = docs.find((d) => d.start.slice(0, 10) === e.start)
      if (!doc || doc.title) continue
      const translated = entry(e, locale)
      const data = { ...translated, items: withIds(doc.items, translated.items) }
      await payload.update({ collection: 'experience', id: doc.id, data, ...own(req, locale) })
    }
  }
}

async function fillSite(payload: Payload, req: Request, locale: LanguageCode) {
  const site = await payload.findGlobal({ slug: 'site', ...own(req, locale) })
  if (site.title) return
  const { author, titleSuffix, socials, ...localized } = texts.site
  const data = {
    author: site.author || author,
    titleSuffix: site.titleSuffix || titleSuffix,
    socials: site.socials?.length ? site.socials : socials,
    ...pick(localized, locale),
  }
  await payload.updateGlobal({ slug: 'site', data, ...own(req, locale) })
}

async function fillHome(payload: Payload, req: Request, locale: LanguageCode, ids: Ids) {
  const home = await payload.findGlobal({ slug: 'home', ...own(req, locale) })
  if (home.hero?.tagline) return
  const { hero, headings, about, skills, contact } = texts.home
  const branches = skills.map(({ name, shape, technologies }) => ({
    name: name[locale],
    shape,
    technologies: ids(technologies),
  }))
  const data = {
    _status: 'published' as const,
    hero: pick(hero, locale),
    headings: pick(headings, locale),
    about: { text: about.text[locale], short: about.short[locale] },
    skills: { branches: withIds(home.skills?.branches, branches) },
    contact: pick(contact, locale),
  }
  await payload.updateGlobal({ slug: 'home', data, ...own(req, locale) })
}

async function fillPages(payload: Payload, req: Request, locale: LanguageCode) {
  const pages = await payload.findGlobal({ slug: 'pages', ...own(req, locale) })
  if (pages.projects?.title) return
  const { projects, blog, project, post, notFound } = texts.pages
  const data = {
    projects: pick(projects, locale),
    blog: pick(blog, locale),
    project: pick(project, locale),
    post: pick(post, locale),
    notFound: pick(notFound, locale),
  }
  await payload.updateGlobal({ slug: 'pages', data, ...own(req, locale) })
}

async function fillEmails(payload: Payload, req: Request, locale: LanguageCode) {
  const emails = await payload.findGlobal({ slug: 'emails', ...own(req, locale) })
  if (emails.notification?.subject) return
  const { notification, confirmation } = texts.emails
  const data = {
    notification: pick(notification, locale),
    confirmation: { enabled: emails.confirmation?.enabled ?? false, ...pick(confirmation, locale) },
  }
  await payload.updateGlobal({ slug: 'emails', data, ...own(req, locale) })
}

async function fillInterface(payload: Payload, req: Request, locale: LanguageCode) {
  const ui = (await payload.findGlobal({ slug: 'ui', ...own(req, locale) })) as unknown as Partial<Groups>
  const groups = Object.entries(uiText[locale])
  if (groups.every(([group, entries]) => Object.keys(entries).every((key) => ui[group]?.[key]))) return
  const data = Object.fromEntries(groups.map(([group, entries]) => [group, { ...entries, ...present(ui[group]) }]))
  await payload.updateGlobal({ slug: 'ui', data, ...own(req, locale) })
}

async function addProject(payload: Payload, req: Request, ids: Ids) {
  const pictureIds = {} as PictureIds
  for (const name of Object.keys(pictures) as (keyof PictureIds)[]) {
    pictureIds[name] = await addPicture(payload, req, pictures[name])
  }
  const { title, summary, technologies, ...shared } = project
  const written = (locale: LanguageCode) => ({
    _status: 'published' as const,
    ...pick({ title, summary }, locale),
    story: story(locale, pictureIds),
  })
  const { id } = await payload.create({
    collection: 'projects',
    data: { ...shared, ...written(defaultLanguage), cover: pictureIds.cover, technologies: ids(technologies) },
    ...own(req),
  })
  for (const locale of TRANSLATIONS) {
    await payload.update({ collection: 'projects', id, data: written(locale), ...own(req, locale) })
  }
}

async function addPicture(payload: Payload, req: Request, { file, alt }: Picture): Promise<number> {
  const { id } = await payload.create({
    collection: 'media',
    data: alt ? { alt: alt[defaultLanguage] } : { decorative: true },
    filePath: path.resolve('src/firstContent/pictures', file),
    // A first start that failed may have left it on the disk
    overwriteExistingFiles: true,
    ...own(req),
  })
  if (alt) {
    for (const locale of TRANSLATIONS) {
      await payload.update({ collection: 'media', id, data: { alt: alt[locale] }, ...own(req, locale) })
    }
  }
  return id
}

const present = (group: Record<string, string> = {}) =>
  Object.fromEntries(Object.entries(group).filter(([, text]) => text))
