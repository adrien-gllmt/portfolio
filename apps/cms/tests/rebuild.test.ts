import { beforeEach, expect, test, vi } from 'vitest'

const fetched = vi.fn(async (_url: string, _init: RequestInit) => new Response(null, { status: 204 }))
vi.useFakeTimers()
vi.stubGlobal('fetch', fetched)
vi.stubEnv('REBUILD_WEBHOOK_URL', 'https://api.example.com/dispatches')
vi.stubEnv('REBUILD_WEBHOOK_REF', 'v1.2.0-rc.1')
vi.stubEnv('REBUILD_WEBHOOK_TOKEN', 'token')
vi.stubEnv('REBUILD_DELAY', '60')
vi.stubEnv('DEPLOY_ENVIRONMENT', 'staging')

const { rebuildOnChange, rebuildOnGlobalChange } = await import('../src/rebuild')

const payload = { logger: { error: vi.fn(), info: vi.fn() } }
const projects = rebuildOnChange({ slug: 'projects', fields: [], versions: { drafts: true } })
const topics = rebuildOnChange({ slug: 'topics', fields: [] })
const site = rebuildOnGlobalChange({ slug: 'site', fields: [] })

type Saved = { _status?: 'draft' | 'published' }
const save = (
  part: typeof projects | typeof site,
  doc: Saved = {},
  previousDoc: Saved = {},
  { query = {}, context = {} } = {},
) => {
  for (const hook of part.hooks?.afterChange ?? [])
    hook({ doc, previousDoc, req: { payload, query, context } } as never)
}
const remove = (part: typeof projects, doc: Saved = {}) => {
  for (const hook of part.hooks?.afterDelete ?? []) hook({ doc, req: { payload, context: {} } } as never)
}
const asked = () => fetched.mock.calls.map(([, init]) => JSON.parse(String(init.body)))

beforeEach(async () => {
  await vi.runAllTimersAsync()
  vi.clearAllMocks()
})

test('asks for one rebuild a minute after the last change, and says what changed', async () => {
  save(projects, { _status: 'published' })
  await vi.advanceTimersByTimeAsync(59_000)
  save(topics)
  save(site)
  save(topics)
  await vi.advanceTimersByTimeAsync(59_000)
  expect(fetched).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1_000)
  expect(asked()).toEqual([
    { ref: 'v1.2.0-rc.1', inputs: { environment: 'staging', content_only: 'true', changes: 'projects, topics, site' } },
  ])
  expect(fetched.mock.calls[0][1].headers).toMatchObject({ Authorization: 'Bearer token' })
})

test.each([
  ['a draft is saved', () => save(projects, { _status: 'draft' }, { _status: 'draft' })],
  [
    'a draft is saved over what is published',
    () => save(projects, { _status: 'draft' }, { _status: 'published' }, { query: { draft: 'true' } }),
  ],
  ['a draft is deleted', () => remove(projects, { _status: 'draft' })],
  ['a new CMS gets its first content', () => save(site, {}, {}, { context: { firstContent: true } })],
])('leaves the site alone when %s', async (_, change) => {
  change()
  await vi.runAllTimersAsync()
  expect(fetched).not.toHaveBeenCalled()
})

test.each([
  ['a page is unpublished', () => save(projects, { _status: 'draft' }, { _status: 'published' })],
  ['a published page is deleted', () => remove(projects, { _status: 'published' })],
  ['something without drafts is deleted', () => remove(topics)],
])('rebuilds when %s', async (_, change) => {
  change()
  await vi.runAllTimersAsync()
  expect(fetched).toHaveBeenCalledOnce()
})

test('a refused request is logged, and does not stop the next one', async () => {
  fetched.mockResolvedValueOnce(new Response(null, { status: 403 }))
  save(topics)
  await vi.runAllTimersAsync()
  expect(payload.logger.error).toHaveBeenCalledOnce()
  save(topics)
  await vi.runAllTimersAsync()
  expect(payload.logger.info).toHaveBeenCalledExactlyOnceWith('rebuild: asked for (topics)')
})
