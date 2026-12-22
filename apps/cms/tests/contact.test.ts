import type { PayloadRequest } from 'payload'
import { ValidationError } from 'payload'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { contactEndpoint, network } from '../src/endpoints/contact'

const site = 'http://localhost:4321'
const create = vi.fn()
const payload = {
  config: { cors: [site] },
  create,
  findGlobal: vi.fn(async () => ({})),
  logger: { error: vi.fn(), info: vi.fn() },
  update: vi.fn(async () => ({})),
}
const message = { name: 'Ada', email: 'ada@example.com', subject: '', message: 'Hello', lang: 'en' }
const patient = { ...message, elapsed: 9000 }

let senders = 0
const someone = () => `192.0.2.${++senders}`

beforeEach(() => {
  vi.clearAllMocks()
  create.mockResolvedValue({ id: 1 })
})

/** Posts as the site's script does; as a plain form with `form`. */
async function post(body: unknown, { from = someone(), form = false, referer = '' } = {}) {
  const headers = new Headers({
    'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json',
    origin: site,
    'x-real-ip': from,
    ...(referer && { referer }),
  })
  const formData = async () => {
    const data = new FormData()
    for (const [name, value] of Object.entries(body as object)) data.set(name, String(value))
    return data
  }
  const res = await contactEndpoint.handler({
    payload,
    headers,
    formData,
    json: async () => body,
  } as unknown as PayloadRequest)
  return { status: res.status, to: res.headers.get('location'), body: form ? null : await res.json() }
}

test('keeps a message, cleaned, and says so', async () => {
  const sent = { ...patient, name: ' Ada\nLovelace ', email: 'ada@bücher.example' }
  expect(await post(sent)).toMatchObject({ status: 200, body: { ok: true } })
  expect(create.mock.calls[0][0]).toMatchObject({
    collection: 'messages',
    data: { name: 'Ada Lovelace', email: 'ada@xn--bcher-kva.example', message: 'Hello', language: 'en', status: 'new' },
  })
})

test.each([
  ['fills the field people never see', { ...patient, website: 'https://spam.example' }],
  ['answers in no time', { ...message, elapsed: 40 }],
  ['does not say how long it took', message],
])('thanks a bot that %s, and keeps nothing', async (_, body) => {
  expect(await post(body)).toMatchObject({ status: 200, body: { ok: true } })
  expect(create).not.toHaveBeenCalled()
})

test('names what is wrong with each field, without using up an attempt', async () => {
  const from = someone()
  for (let i = 0; i < 6; i++) {
    expect(await post({ ...patient, name: ' ', email: 'ada', message: 'a'.repeat(5001) }, { from })).toMatchObject({
      status: 400,
      body: { ok: false, errors: { name: 'required', email: 'invalid', message: 'tooLong' } },
    })
  }
  expect(create).not.toHaveBeenCalled()
  expect((await post(patient, { from })).status).toBe(200)
})

test('takes five messages from a network, not a sixth, and still hears the others', async () => {
  for (let i = 1; i <= 5; i++) expect((await post(patient, { from: `2001:db8:0:1::${i}` })).status).toBe(200)
  expect(await post(patient, { from: '2001:db8:0:1:ffff::6' })).toMatchObject({
    status: 429,
    body: { ok: false, error: 'tooMany' },
  })
  expect((await post(patient, { from: '2001:db8:0:2::1' })).status).toBe(200)
})

test.each([null, 'text', [], 12])('refuses a body that is %j', async (body) => {
  expect(await post(body)).toMatchObject({ status: 400, body: { ok: false, error: 'unreadable' } })
})

test('does not hide a failure', async () => {
  create.mockRejectedValue(new Error('no database'))
  expect(await post(patient)).toMatchObject({ status: 500, body: { ok: false, error: 'failed' } })
  expect(payload.logger.error).toHaveBeenCalledOnce()

  create.mockRejectedValue(new ValidationError({ errors: [{ message: 'no', path: 'email' }] }))
  expect(await post(patient)).toMatchObject({ status: 400, body: { ok: false, errors: { email: 'invalid' } } })
})

describe('without JavaScript', () => {
  test('goes back to the page the form was on', async () => {
    const answer = await post(message, { form: true, referer: `${site}/en/projects/` })
    expect(answer).toMatchObject({ status: 303, to: `${site}/en/projects/#contact-sent` })
    expect(create).toHaveBeenCalledOnce()
  })

  test('goes to the home page of the form’s language when that page is not known, never to another site', async () => {
    for (const referer of ['', `${site}/`, 'https://evil.example/en/', 'nonsense']) {
      expect((await post(message, { form: true, referer })).to).toBe(`${site}/en/#contact-sent`)
    }
    expect((await post({ ...message, lang: 'xx' }, { form: true })).to).toBe(`${site}/#contact-sent`)
  })

  test('says when it failed', async () => {
    expect((await post({ ...message, email: 'ada' }, { form: true })).to).toBe(`${site}/en/#contact-failed`)
  })
})

test.each([
  ['192.0.2.7', '192.0.2.7'],
  ['::ffff:192.0.2.7', '192.0.2.7'],
  ['2001:db8:0:1::7', '2001:db8:0:1::/64'],
  ['2001:0DB8:0000:0001:ffff::7', '2001:db8:0:1::/64'],
  ['fe80::1%eth0', 'fe80:0:0:0::/64'],
  ['::1', '0:0:0:0::/64'],
  ['unknown', 'unknown'],
])('%s counts as %s', (address, sender) => {
  expect(network(address)).toBe(sender)
})
