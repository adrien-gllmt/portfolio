import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Endpoint } from 'payload'

const headers = { 'Cache-Control': 'no-store' }

export const healthEndpoint: Endpoint = {
  path: '/health',
  method: 'get',
  handler: async (req) => {
    try {
      await (req.payload.db as unknown as PostgresAdapter).drizzle.execute(sql`select 1`)
      return Response.json({ status: 'ok' }, { headers })
    } catch {
      return Response.json({ status: 'database unavailable' }, { status: 503, headers })
    }
  },
}
