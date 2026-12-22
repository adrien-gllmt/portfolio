import type { CollectionConfig } from 'payload'

import { signedIn } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    cookies: { secure: process.env.SERVER_URL?.startsWith('https://') ?? false },
  },
  access: { read: signedIn, create: signedIn, update: signedIn, delete: signedIn },
  admin: {
    group: 'Admin',
    useAsTitle: 'email',
    defaultColumns: ['name', 'email'],
  },
  fields: [{ name: 'name', type: 'text' }],
}
