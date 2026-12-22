import type { Payload } from 'payload'

export async function createFirstAdmin(payload: Payload) {
  const email = process.env.FIRST_ADMIN_EMAIL?.trim()
  const password = process.env.FIRST_ADMIN_PASSWORD
  if (!email || !password) return
  const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
  if (totalDocs > 0) return
  await payload.create({ collection: 'users', overrideAccess: true, data: { email, password } })
  payload.logger.info('first admin: account created')
}
