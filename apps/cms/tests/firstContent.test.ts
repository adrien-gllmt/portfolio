import { existsSync } from 'node:fs'
import path from 'node:path'
import { defaultLanguage, languages } from '@portfolio/shared/languages'
import type { Payload } from 'payload'
import { beforeEach, expect, test, vi } from 'vitest'

import { createFirstContent } from '../src/firstContent'
import { pictures, project } from '../src/firstContent/project'

const db = {
  beginTransaction: vi.fn(async () => 'transaction'),
  commitTransaction: vi.fn(),
  rollbackTransaction: vi.fn(),
}
type Call = { req: object; collection: string; locale: string; data: Record<string, unknown>; filePath?: string }
const create = vi.fn(async (_: Call) => ({ id: 1 }))
const update = vi.fn(async (_: Call) => ({}))
const calls = (to: typeof create | typeof update, of: string) =>
  to.mock.calls.map(([call]) => call).filter(({ collection }) => collection === of)
const updateGlobal = vi.fn(async (_: { req: object; slug: string; locale: string }) => ({}))
const withSite = (site: { author?: string }) =>
  ({
    db,
    create,
    update,
    updateGlobal,
    find: async () => ({ docs: [] }),
    count: async () => ({ totalDocs: 0 }),
    findGlobal: async ({ slug }: { slug: string }) => (slug === 'site' ? site : {}),
    logger: { info: vi.fn() },
  }) as unknown as Payload

beforeEach(() => vi.clearAllMocks())

test('gives a new CMS its texts in every language, in one transaction', async () => {
  expect(await createFirstContent(withSite({}))).toBe(true)
  for (const { code } of languages) {
    const written = updateGlobal.mock.calls.filter(([{ locale }]) => locale === code).map(([{ slug }]) => slug)
    expect(written).toEqual(['site', 'home', 'pages', 'emails', 'ui'])
  }
  for (const [{ req }] of [...create.mock.calls, ...update.mock.calls, ...updateGlobal.mock.calls]) {
    expect(req).toMatchObject({ transactionID: 'transaction', context: { firstContent: true } })
  }
  expect(db.commitTransaction).toHaveBeenCalledExactlyOnceWith('transaction')
})

test('gives it one project, published in every language, and no post', async () => {
  await createFirstContent(withSite({}))
  const [created, ...others] = calls(create, 'projects')
  expect(others).toEqual([])
  expect(created).toMatchObject({ locale: defaultLanguage, data: { slug: project.slug, _status: 'published' } })
  const versions = [created, ...calls(update, 'projects')]
  expect(versions.map(({ locale }) => locale).sort()).toEqual(languages.map(({ code }) => code).sort())
  for (const { data } of versions) expect(data).toMatchObject({ title: expect.stringMatching(/./), story: {} })
  expect(calls(create, 'posts')).toEqual([])
})

test('has a file for each of its pictures, and a description in every language or none', async () => {
  await createFirstContent(withSite({}))
  const created = calls(create, 'media')
  expect(created).toHaveLength(Object.keys(pictures).length)
  for (const { filePath, data } of created) {
    const file = path.basename(filePath ?? '')
    expect(existsSync(new URL(`../src/firstContent/pictures/${file}`, import.meta.url)), file).toBe(true)
    expect(Boolean(data.alt) !== Boolean(data.decorative), file).toBe(true)
  }
  const described = created.filter(({ data }) => data.alt).length
  expect(calls(update, 'media')).toHaveLength(described * (languages.length - 1))
})

test('never touches a CMS in use', async () => {
  expect(await createFirstContent(withSite({ author: 'Ada' }))).toBe(false)
  expect(create).not.toHaveBeenCalled()
  expect(update).not.toHaveBeenCalled()
  expect(updateGlobal).not.toHaveBeenCalled()
})

test('leaves nothing behind when a text can’t be written', async () => {
  updateGlobal.mockRejectedValueOnce(new Error('refused'))
  await expect(createFirstContent(withSite({}))).rejects.toThrow('refused')
  expect(db.rollbackTransaction).toHaveBeenCalledExactlyOnceWith('transaction')
  expect(db.commitTransaction).not.toHaveBeenCalled()
})
