import type { CollectionConfig, GlobalConfig, Payload, PayloadRequest } from 'payload'

import { intEnv } from './env'

const DELAY_MS = intEnv('REBUILD_DELAY', 60) * 1000
const pending = new Set<string>()
let timer: NodeJS.Timeout | undefined

function schedule({ payload, context }: PayloadRequest, what: string) {
  const url = process.env.REBUILD_WEBHOOK_URL
  // The first content is written as a deploy starts the CMS, and that deploy builds the site right after
  if (!url || context.firstContent) return
  pending.add(what)
  clearTimeout(timer)
  timer = setTimeout(() => void send(payload, url), DELAY_MS)
  timer.unref?.()
}

async function send(payload: Payload, url: string) {
  const changes = [...pending]
  pending.clear()
  const token = process.env.REBUILD_WEBHOOK_TOKEN
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/vnd.github+json, application/json',
        'User-Agent': 'portfolio-cms',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        ref: process.env.REBUILD_WEBHOOK_REF,
        inputs: {
          environment: process.env.DEPLOY_ENVIRONMENT ?? '',
          content_only: 'true',
          changes: changes.join(', '),
        },
      }),
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) throw new Error(`answered ${res.status}`)
    payload.logger.info(`rebuild: asked for (${changes.join(', ')})`)
  } catch (e) {
    payload.logger.error({ err: e }, `rebuild: the webhook failed (${changes.join(', ')})`)
  }
}

type Status = { _status?: 'draft' | 'published' | null } | null | undefined

function published(doc: Status, previousDoc: Status, req: PayloadRequest, hasDrafts: boolean) {
  if (!hasDrafts) return true
  if (doc?._status === 'published') return true
  // A draft save (autosaves too) sends draft=true and leaves the published version as it is
  return previousDoc?._status === 'published' && req.query?.draft !== 'true'
}

export function rebuildOnChange(collection: CollectionConfig): CollectionConfig {
  const hasDrafts = Boolean(typeof collection.versions === 'object' && collection.versions?.drafts)
  return {
    ...collection,
    hooks: {
      ...collection.hooks,
      afterChange: [
        ...(collection.hooks?.afterChange ?? []),
        ({ doc, previousDoc, req }) => {
          if (published(doc, previousDoc, req, hasDrafts)) schedule(req, collection.slug)
        },
      ],
      afterDelete: [
        ...(collection.hooks?.afterDelete ?? []),
        ({ doc, req }) => {
          if (!hasDrafts || doc?._status === 'published') schedule(req, collection.slug)
        },
      ],
    },
  }
}

export function rebuildOnGlobalChange(global: GlobalConfig): GlobalConfig {
  const hasDrafts = Boolean(typeof global.versions === 'object' && global.versions?.drafts)
  return {
    ...global,
    hooks: {
      ...global.hooks,
      afterChange: [
        ...(global.hooks?.afterChange ?? []),
        ({ doc, previousDoc, req }) => {
          if (published(doc, previousDoc, req, hasDrafts)) schedule(req, global.slug)
        },
      ],
    },
  }
}
