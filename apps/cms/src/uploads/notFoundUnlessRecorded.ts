// Payload serves a public upload collection's files straight from the disk and answers 500 both to a name
// nobody uploaded and to an upload lost from the disk: the first gets 404 here, the second keeps its 500.
import fs from 'node:fs/promises'
import path from 'node:path'

import {
  headersWithCors,
  type CollectionConfig,
  type CollectionSlug,
  type PayloadRequest,
  type Where,
} from 'payload'

type UploadHandler = NonNullable<Extract<CollectionConfig['upload'], object>['handlers']>[number]

const notFound = (req: PayloadRequest) =>
  Response.json(
    { errors: [{ message: 'Not Found' }] },
    { status: 404, headers: headersWithCors({ headers: new Headers(), req }) },
  )

async function answer(
  req: PayloadRequest,
  { collection, filename }: { collection: string; filename: string },
): Promise<Response | undefined> {
  // Payload also runs upload handlers for client uploads (POST, PATCH): answering nothing keeps those refused
  if (req.method?.toUpperCase() !== 'GET') return
  // The CMS's own files beside the uploads (.image-sizes), which Payload would serve
  if (filename.startsWith('.')) return notFound(req)
  const { config } = req.payload.collections[collection as CollectionSlug]
  if (typeof config.upload !== 'object') return
  const dir = path.resolve(config.upload.staticDir || config.slug)
  const file = path.resolve(dir, filename)
  if (!file.startsWith(dir + path.sep)) return
  try {
    if ((await fs.stat(file)).isFile()) return
  } catch (error) {
    const { code } = error as NodeJS.ErrnoException
    if (code !== 'ENOENT' && code !== 'ENOTDIR') return
  }
  const names: Where[] = [{ filename: { equals: filename } }]
  for (const { name } of config.upload.imageSizes ?? []) {
    names.push({ [`sizes.${name}.filename`]: { equals: filename } })
  }
  const { totalDocs } = await req.payload.count({
    collection: config.slug as CollectionSlug,
    where: { or: names },
    req,
  })
  if (totalDocs > 0) return
  return notFound(req)
}

// Payload's type wants Promise<Response> or Promise<void>, not Promise<Response | void>, though it only awaits the result
export const notFoundUnlessRecorded: UploadHandler = (req, { params }) =>
  answer(req, params) as Promise<Response> | Promise<void>
