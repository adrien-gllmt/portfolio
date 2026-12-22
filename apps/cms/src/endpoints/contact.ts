import {
  type ContactError,
  type ContactField,
  contactError,
  contactFields,
  contactValue,
} from '@portfolio/shared/contact'
import { defaultLanguage, type LanguageCode, languages } from '@portfolio/shared/languages'
import { render } from '@react-email/render'
import { type Endpoint, headersWithCors, type Payload, type PayloadRequest, ValidationError } from 'payload'
import { createElement } from 'react'

import { Confirmation } from '../emails/Confirmation'
import { Notification } from '../emails/Notification'
import { intEnv } from '../env'
import { mailServer } from '../mail'
import type { Message } from '../payload-types'

const MIN_FILL_MS = 3000
const PER_SENDER = { max: 5, windowMs: 15 * 60 * 1000 }
// Under the mail host's daily sending limit (Migadu Micro: 20)
const DAILY_EMAILS = intEnv('MAIL_DAILY_LIMIT', 15)

type Sent = Record<ContactField, string>

const recent = new Map<string, number[]>()
let swept = 0
let sentToday = { day: '', count: 0 }

const siteUrl = process.env.SITE_URL ?? 'http://localhost:4321'

async function readForm(req: PayloadRequest, fromScript: boolean): Promise<Record<string, string> | null> {
  try {
    if (fromScript) {
      const body: unknown = await req.json?.()
      if (!body || typeof body !== 'object' || Array.isArray(body)) return null
      return Object.fromEntries(Object.entries(body).map(([k, v]) => [k, typeof v === 'string' ? v : String(v ?? '')]))
    }
    const form = await req.formData?.()
    const data: Record<string, string> = {}
    form?.forEach((v, k) => {
      if (typeof v === 'string') data[k] = v
    })
    return data
  } catch {
    return null
  }
}

const clientAddress = (req: PayloadRequest) =>
  req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'

export function network(address: string): string {
  const ip = address.replace(/%.*$/, '').toLowerCase()
  const v4 = /^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/.exec(ip)
  if (v4) return v4[1]
  if (!ip.includes(':')) return ip
  const [head, tail] = ip.split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const groups =
    tail === undefined
      ? left
      : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
  return `${groups
    .slice(0, 4)
    .map((g) => g.replace(/^0+(?=.)/, ''))
    .join(':')}::/64`
}

function tooMany(sender: string) {
  const now = Date.now()
  if (now - swept > PER_SENDER.windowMs) {
    swept = now
    for (const [key, times] of recent) if (now - (times.at(-1) ?? 0) >= PER_SENDER.windowMs) recent.delete(key)
  }
  const times = (recent.get(sender) ?? []).filter((t) => now - t < PER_SENDER.windowMs)
  if (times.length >= PER_SENDER.max) return true
  recent.set(sender, [...times, now])
  return false
}

function takeEmail() {
  const day = new Date().toISOString().slice(0, 10)
  if (sentToday.day !== day) sentToday = { day, count: 0 }
  if (sentToday.count >= DAILY_EMAILS) return false
  sentToday.count++
  return true
}

function validate(d: Sent) {
  const errors: Partial<Record<ContactField, ContactError>> = {}
  for (const field of contactFields) {
    const code = contactError(field, d[field])
    if (code) errors[field] = code
  }
  return errors
}

const fill = (template: string | null | undefined, name: string) => (template ?? '').replaceAll('{name}', name)

const sender = (name: string | null | undefined) =>
  name?.trim() && process.env.MAIL_FROM_ADDRESS
    ? { name: name.trim(), address: process.env.MAIL_FROM_ADDRESS }
    : undefined

const homePath = (lang: LanguageCode) => (lang === defaultLanguage ? '/' : `/${lang}/`)

async function deliver(payload: Payload, id: Message['id'], d: Sent, lang: LanguageCode) {
  const [site, home, homeHere, texts, textsHere] = await Promise.all([
    payload.findGlobal({ slug: 'site', depth: 0 }),
    payload.findGlobal({ slug: 'home', locale: defaultLanguage, depth: 0 }),
    payload.findGlobal({ slug: 'home', locale: lang, depth: 0 }),
    payload.findGlobal({ slug: 'emails', locale: defaultLanguage, depth: 0 }),
    payload.findGlobal({ slug: 'emails', locale: lang, depth: 0 }),
  ])
  const footer = site.titleSuffix || site.author

  let emailStatus: Message['emailStatus'] = 'sent'
  let emailError: string | undefined
  if (!site.contactInbox) emailStatus = 'no-inbox'
  else if (!mailServer) emailStatus = 'no-mail-server'
  else if (!takeEmail()) emailStatus = 'limit'
  else {
    const c = home.contact
    const props = {
      lang: defaultLanguage,
      intro: fill(texts.notification?.intro, d.name),
      replyHint: fill(texts.notification?.replyHint, d.name),
      footer,
      email: d.email,
      message: d.message,
      fields: [
        { label: c?.nameLabel ?? 'Name', value: d.name },
        { label: c?.emailLabel ?? 'Email', value: d.email },
        ...(d.subject ? [{ label: c?.subjectLabel ?? 'Subject', value: d.subject }] : []),
      ],
    }
    try {
      const element = createElement(Notification, props)
      await payload.sendEmail({
        from: sender(texts.notification?.senderName),
        to: site.contactInbox,
        replyTo: { name: d.name, address: d.email },
        subject: d.subject || fill(texts.notification?.subject, d.name),
        html: await render(element),
        text: await render(element, { plainText: true }),
      })
    } catch (e) {
      emailStatus = 'failed'
      emailError = e instanceof Error ? e.message.slice(0, 300) : String(e)
      payload.logger.error({ err: e }, 'contact: the email about a message failed')
    }
  }
  await payload.update({ collection: 'messages', id, overrideAccess: true, data: { emailStatus, emailError } })

  const conf = textsHere.confirmation
  if (texts.confirmation?.enabled && conf?.subject && conf.body && site.contactInbox && mailServer && takeEmail()) {
    try {
      const element = createElement(Confirmation, {
        lang,
        paragraphs: fill(conf.body, d.name)
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean),
        copyLabel: conf.copyLabel ?? undefined,
        subject: d.subject ? { label: homeHere.contact?.subjectLabel ?? 'Subject', value: d.subject } : undefined,
        signature: conf.signature ?? undefined,
        message: d.message,
        footer,
      })
      await payload.sendEmail({
        from: sender(conf.senderName),
        to: d.email,
        replyTo: site.contactInbox,
        subject: fill(conf.subject, d.name),
        html: await render(element),
        text: await render(element, { plainText: true }),
      })
    } catch (e) {
      payload.logger.error({ err: e }, 'contact: the confirmation email failed')
    }
  }
}

export const contactEndpoint: Endpoint = {
  path: '/contact',
  method: 'post',
  handler: async (req) => {
    const { payload } = req
    const fromScript = (req.headers.get('content-type') ?? '').includes('application/json')
    const raw = await readForm(req, fromScript)
    const lang: LanguageCode = languages.find((l) => l.code === raw?.lang)?.code ?? defaultLanguage

    const answer = (status: number, body: Record<string, unknown>) => {
      if (fromScript) return Response.json(body, { status, headers: headersWithCors({ headers: new Headers(), req }) })
      // A cross-site post usually sends only the origin as Referer: the form's language then picks the page
      const site = new URL(siteUrl)
      const referer = URL.canParse(req.headers.get('referer') ?? '') ? new URL(req.headers.get('referer')!) : null
      const back = referer?.origin === site.origin && referer.pathname !== '/' ? referer : new URL(homePath(lang), site)
      back.hash = `contact-${body.ok ? 'sent' : status === 429 ? 'too-many' : 'failed'}`
      return Response.redirect(back.href, 303)
    }

    if (!raw) return answer(400, { ok: false, error: 'unreadable' })

    // Spam gets a success answer, so bots learn nothing
    const elapsed = Number(raw.elapsed)
    if (raw.website || (fromScript && (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS)))
      return answer(200, { ok: true })

    const d = Object.fromEntries(contactFields.map((f) => [f, contactValue(f, raw[f] ?? '')])) as Sent
    const errors = validate(d)
    if (Object.keys(errors).length) return answer(400, { ok: false, errors })

    // Counted once valid, so correcting a mistake doesn't use up an attempt
    if (tooMany(network(clientAddress(req)))) return answer(429, { ok: false, error: 'tooMany' })

    let message: { id: number }
    try {
      message = await payload.create({
        collection: 'messages',
        overrideAccess: true,
        data: { ...d, language: lang, status: 'new' },
      })
    } catch (e) {
      // Payload's own check of the address, should it ever refuse one the shared rule took
      if (e instanceof ValidationError && e.data.errors.some((err) => err.path === 'email'))
        return answer(400, { ok: false, errors: { email: 'invalid' } })
      payload.logger.error({ err: e }, 'contact: the message could not be saved')
      return answer(500, { ok: false, error: 'failed' })
    }

    // The sender gets the answer now; the emails follow in the background
    void deliver(payload, message.id, d, lang).catch((e: unknown) =>
      payload.logger.error({ err: e }, 'contact: a message was kept, but what follows failed'),
    )
    return answer(200, { ok: true })
  },
}
