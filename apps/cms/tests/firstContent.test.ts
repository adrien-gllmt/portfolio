import { languages } from '@portfolio/shared/languages'
import type { Payload } from 'payload'
import { beforeEach, expect, test, vi } from 'vitest'

import { createFirstContent } from '../src/firstContent'

const db = {
  beginTransaction: vi.fn(async () => 'transaction'),
  commitTransaction: vi.fn(),
  rollbackTransaction: vi.fn(),
}
const create = vi.fn(async (_: { req: object }) => ({ id: 1 }))
const updateGlobal = vi.fn(async (_: { req: object; slug: string; locale: string }) => ({}))
const withSite = (site: { author?: string }) =>
  ({
    db,
    create,
    updateGlobal,
    find: async () => ({ docs: [] }),
    count: async () => ({ totalDocs: 0 }),
    findGlobal: async ({ slug }: { slug: string }) => (slug === 'site' ? site : {}),
    logger: { info: vi.fn() },
  }) as unknown as Payload

beforeEach(() => vi.clearAllMocks())

test('gives a new CMS its texts in every language, in one transaction', async () => {
  await createFirstContent(withSite({}))
  for (const { code } of languages) {
    const written = updateGlobal.mock.calls.filter(([{ locale }]) => locale === code).map(([{ slug }]) => slug)
    expect(written).toEqual(['site', 'home', 'pages', 'emails', 'ui'])
  }
  for (const [{ req }] of [...create.mock.calls, ...updateGlobal.mock.calls]) {
    expect(req).toMatchObject({ transactionID: 'transaction', context: { firstContent: true } })
  }
  expect(db.commitTransaction).toHaveBeenCalledExactlyOnceWith('transaction')
})

test('never touches a CMS in use', async () => {
  await createFirstContent(withSite({ author: 'Ada' }))
  expect(create).not.toHaveBeenCalled()
  expect(updateGlobal).not.toHaveBeenCalled()
})

test('leaves nothing behind when a text can’t be written', async () => {
  updateGlobal.mockRejectedValueOnce(new Error('refused'))
  await expect(createFirstContent(withSite({}))).rejects.toThrow('refused')
  expect(db.rollbackTransaction).toHaveBeenCalledExactlyOnceWith('transaction')
  expect(db.commitTransaction).not.toHaveBeenCalled()
})
