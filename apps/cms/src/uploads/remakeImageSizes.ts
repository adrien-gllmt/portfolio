import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import type { Payload } from 'payload'

import { imageSizes } from '../collections/Media'

const LIST = createHash('sha256').update(JSON.stringify(imageSizes)).digest('hex').slice(0, 16)
const MARK = '.image-sizes'
const RESIZABLE = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/tiff', 'image/avif'])

const log = (payload: Payload, msg: string) => payload.logger.info(`image sizes: ${msg}`)

function mediaDir(payload: Payload): string {
  const { upload, slug } = payload.collections.media.config
  return path.resolve((typeof upload === 'object' && upload.staticDir) || slug)
}

export const markImageSizesMade = (payload: Payload) => fs.writeFile(path.join(mediaDir(payload), MARK), `${LIST}\n`)

export async function remakeImageSizes(payload: Payload): Promise<{ remade: number; failed: number }> {
  const dir = mediaDir(payload)
  const { docs } = await payload.find({ collection: 'media', pagination: false, depth: 0, overrideAccess: true })
  let remade = 0
  let failed = 0
  for (const doc of docs) {
    if (!doc.filename || !doc.mimeType || !RESIZABLE.has(doc.mimeType)) continue
    const file = path.join(dir, doc.filename)
    let original: Buffer
    try {
      original = await fs.readFile(file)
    } catch {
      payload.logger.error(`image sizes: ${doc.filename} is missing from the disk`)
      failed += 1
      continue
    }
    try {
      await payload.update({
        collection: 'media',
        id: doc.id,
        depth: 0,
        overrideAccess: true,
        overwriteExistingFiles: true,
        // A new file resets the focal point unless it is given again
        data: { focalX: doc.focalX, focalY: doc.focalY },
        file: { data: original, mimetype: doc.mimeType, name: doc.filename, size: original.length },
      })
      remade += 1
    } catch (err) {
      failed += 1
      payload.logger.error({ err, msg: `image sizes: ${doc.filename} not made again` })
      // Payload deletes the old files before it writes the new ones
      await fs.access(file).catch(() => fs.writeFile(file, original))
    }
  }
  if (failed === 0) await markImageSizesMade(payload)
  await logStrayFiles(payload, dir)
  return { remade, failed }
}

async function logStrayFiles(payload: Payload, dir: string) {
  const named = new Set<string>()
  const { docs } = await payload.find({ collection: 'media', pagination: false, depth: 0, overrideAccess: true })
  for (const doc of docs) {
    if (doc.filename) named.add(doc.filename)
    for (const size of Object.values(doc.sizes ?? {})) if (size?.filename) named.add(size.filename)
  }
  const stray = (await fs.readdir(dir)).filter((name) => !name.startsWith('.') && !named.has(name))
  if (stray.length > 0) {
    payload.logger.warn(
      `image sizes: ${stray.length} files in ${dir} belong to no upload (delete them by hand):\n  ${stray.join('\n  ')}`,
    )
  }
}

let started = false

export function remakeImageSizesIfChanged(payload: Payload): void {
  if (started) return
  started = true
  void (async () => {
    const made = await fs.readFile(path.join(mediaDir(payload), MARK), 'utf8').then(
      (text) => text.trim(),
      () => null,
    )
    if (made === LIST) return
    log(payload, made ? 'their list changed: making them again' : 'making them for the pictures already uploaded')
    const { remade, failed } = await remakeImageSizes(payload)
    log(payload, `${remade} pictures done${failed ? `, ${failed} failed (tried again at the next start)` : ''}`)
  })().catch((err: unknown) => payload.logger.error({ err, msg: 'image sizes: not made again' }))
}
