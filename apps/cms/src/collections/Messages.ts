import { defaultLanguage, languages } from '@portfolio/shared/languages'
import type { CollectionConfig } from 'payload'
import { signedIn } from '../access'

export const Messages: CollectionConfig = {
  slug: 'messages',
  labels: { singular: 'Message', plural: 'Messages' },
  admin: {
    group: 'Inbox',
    useAsTitle: 'name',
    defaultColumns: ['name', 'subject', 'status', 'createdAt'],
    description:
      'Sent through the contact form. Reply from your mailbox: the email about each message replies to its sender.',
  },
  defaultSort: '-createdAt',
  access: { read: signedIn, create: () => false, update: signedIn, delete: signedIn },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, admin: { readOnly: true } },
        { name: 'email', type: 'email', required: true, admin: { readOnly: true } },
      ],
    },
    { name: 'subject', type: 'text', admin: { readOnly: true } },
    { name: 'message', type: 'textarea', required: true, admin: { readOnly: true, rows: 10 } },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Replied', value: 'replied' },
        { label: 'Archived', value: 'archived' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'language',
      type: 'select',
      defaultValue: defaultLanguage,
      options: languages.map((l) => ({ label: l.name, value: l.code })),
      admin: { position: 'sidebar', readOnly: true, description: 'The site’s language when it was sent.' },
    },
    {
      name: 'emailStatus',
      label: 'Email to you',
      type: 'select',
      options: [
        { label: 'Sent', value: 'sent' },
        { label: 'Not sent: no address set', value: 'no-inbox' },
        { label: 'Not sent: no mail server set', value: 'no-mail-server' },
        { label: 'Not sent: daily limit reached', value: 'limit' },
        { label: 'Failed', value: 'failed' },
      ],
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'emailError',
      label: 'Email error',
      type: 'text',
      admin: { position: 'sidebar', readOnly: true, condition: (d) => Boolean(d?.emailError) },
    },
  ],
}
