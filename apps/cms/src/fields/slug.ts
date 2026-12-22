import { slugify } from '@portfolio/shared/slug'
import type { FieldHook, TextField } from 'payload'

export const slugField = (from = 'title'): TextField => {
  const format: FieldHook = ({ value, data, originalDoc }) => {
    if (typeof value === 'string' && value.length > 0) return slugify(value)
    const source = data?.[from] ?? originalDoc?.[from]
    const text = typeof source === 'string' ? source : (source?.en ?? '')
    return text ? slugify(text) : value
  }
  return {
    name: 'slug',
    type: 'text',
    required: true,
    unique: true,
    index: true,
    admin: {
      position: 'sidebar',
      description:
        'The address in the URL, the same in every language: best in English. Filled from the title if left empty.',
    },
    hooks: { beforeValidate: [format] },
  }
}
