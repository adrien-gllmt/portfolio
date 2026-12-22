import type { TextFieldSingleValidation } from 'payload'
import { text } from 'payload/shared'

export const webAddress: TextFieldSingleValidation = (value, options) => {
  const checked = text(value, options)
  if (checked !== true || !value) return checked
  const address = value.trim()
  const url = URL.canParse(address) ? new URL(address) : null
  return url?.protocol === 'https:' || url?.protocol === 'http:' ? true : 'Enter a full address, starting with https://'
}
