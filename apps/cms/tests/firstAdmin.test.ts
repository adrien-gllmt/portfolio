import type { Payload } from 'payload'
import { beforeEach, expect, test, vi } from 'vitest'

import { createFirstAdmin } from '../src/firstAdmin'

const create = vi.fn()
const withUsers = (totalDocs: number) =>
  ({ count: async () => ({ totalDocs }), create, logger: { info: vi.fn() } }) as unknown as Payload

beforeEach(() => {
  create.mockClear()
  vi.stubEnv('FIRST_ADMIN_EMAIL', ' admin@example.com ')
  vi.stubEnv('FIRST_ADMIN_PASSWORD', 'test password')
})

test('creates the first account of an empty CMS', async () => {
  await createFirstAdmin(withUsers(0))
  expect(create.mock.calls[0][0]).toMatchObject({
    collection: 'users',
    data: { email: 'admin@example.com', password: 'test password' },
  })
})

test('never touches the accounts there are', async () => {
  await createFirstAdmin(withUsers(1))
  expect(create).not.toHaveBeenCalled()
})

test.each(['FIRST_ADMIN_EMAIL', 'FIRST_ADMIN_PASSWORD'])('does nothing without %s', async (name) => {
  vi.stubEnv(name, '')
  await createFirstAdmin(withUsers(0))
  expect(create).not.toHaveBeenCalled()
})
