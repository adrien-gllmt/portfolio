import { timingSafeEqual } from 'node:crypto'

import type { Access, PayloadRequest } from 'payload'

export const anyone: Access = () => true

export const signedIn: Access = ({ req }) => Boolean(req.user)

export function fromPreview(req: PayloadRequest): boolean {
  const secret = process.env.PREVIEW_SECRET
  const sent = req.headers?.get('x-preview-secret')
  if (!secret || secret.length < 32 || !sent) return false
  const a = Buffer.from(secret)
  const b = Buffer.from(sent)
  return a.length === b.length && timingSafeEqual(a, b)
}

export const publishedOrSignedIn: Access = ({ req }) =>
  req.user || fromPreview(req) ? true : { _status: { equals: 'published' } }
