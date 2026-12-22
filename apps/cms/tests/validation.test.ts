import { contactError } from '@portfolio/shared/contact'
import { email, type TextFieldSingleValidation } from 'payload/shared'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { intEnv } from '../src/env'
import { webAddress } from '../src/fields/webAddress'

const options = { req: { payload: { config: {} }, t: (key: string) => key } }
const isPayloadEmail = (value: string) => email(value, options as unknown as Parameters<typeof email>[1]) === true
const isWebAddress = (value: string) => webAddress(value, options as Parameters<TextFieldSingleValidation>[1]) === true

// The form checks addresses with a copy of Payload's rule: what it takes, the CMS has to keep
test.each([
  'ada@example.com',
  "o'hara@example.com",
  'ada.lovelace+site@mail.example.co.uk',
  '_ada-@ex--ample.com',
  'ada@example.museum',
  '.ada@example.com',
  'ada.@example.com',
  'ada..lovelace@example.com',
  'ada@-example.com',
  'ada@example.c',
  'ada@localhost',
  'ada lovelace@example.com',
  '"ada"@example.com',
])('the contact form and Payload agree on %s', (address) => {
  expect(contactError('email', address) === null).toBe(isPayloadEmail(address))
})

test.each(['https://example.com', 'http://example.com/a?b#c', ' https://example.com '])(
  '%j is a web address',
  (url) => {
    expect(isWebAddress(url)).toBe(true)
  },
)

test.each(['example.com', '/projects/', 'javascript:alert(1)', 'mailto:ada@example.com', 'https://'])(
  '%j is not a web address',
  (url) => {
    expect(isWebAddress(url)).toBe(false)
  },
)

describe('a number in the settings', () => {
  afterEach(() => vi.unstubAllEnvs())

  test.each([
    ['', 15],
    [' ', 15],
    ['0', 0],
    [' 30 ', 30],
  ])('%j reads as %i', (value, number) => {
    vi.stubEnv('LIMIT', value)
    expect(intEnv('LIMIT', 15)).toBe(number)
  })

  test.each(['many', '-1', '1.5', '10s'])('%j stops the CMS', (value) => {
    vi.stubEnv('LIMIT', value)
    expect(() => intEnv('LIMIT', 15)).toThrow('LIMIT must be a whole number')
  })
})
