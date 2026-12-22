import type { GlobalConfig } from 'payload'

import { signedIn } from '../access'

const hint = '{name} is replaced by the sender’s name.'

export const Emails: GlobalConfig = {
  slug: 'emails',
  label: 'Emails',
  admin: { group: 'Inbox', description: 'The emails the contact form sends. Messages go to the address set in Site.' },
  access: { read: signedIn, update: signedIn },
  fields: [
    {
      name: 'notification',
      label: 'Email to you, for each message',
      type: 'group',
      fields: [
        {
          name: 'senderName',
          label: 'Sender name',
          type: 'text',
          localized: true,
          admin: { description: 'The name it comes from. Empty: MAIL_FROM_NAME from the server’s settings.' },
        },
        {
          name: 'subject',
          type: 'text',
          required: true,
          localized: true,
          admin: { description: `Used when the sender leaves the form’s subject empty. ${hint}` },
        },
        { name: 'intro', type: 'text', required: true, localized: true, admin: { description: hint } },
        {
          name: 'replyHint',
          label: 'Reply hint',
          type: 'text',
          required: true,
          localized: true,
          admin: { description: hint },
        },
      ],
    },
    {
      name: 'confirmation',
      label: 'Confirmation to the sender',
      type: 'group',
      fields: [
        {
          name: 'enabled',
          label: 'Send a confirmation',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description:
              'Leave off until the form has spam protection: anyone could make the site email any address, with their own text copied in. Each confirmation counts towards the mail host’s daily sending limit.',
          },
        },
        {
          name: 'senderName',
          label: 'Sender name',
          type: 'text',
          localized: true,
          admin: {
            description:
              'The name it comes from: say it is automatic. Empty: MAIL_FROM_NAME from the server’s settings.',
          },
        },
        { name: 'subject', type: 'text', localized: true },
        {
          name: 'body',
          type: 'textarea',
          localized: true,
          admin: { description: `Paragraphs separated by an empty line. ${hint}` },
        },
        { name: 'copyLabel', label: 'Above the copy of their message', type: 'text', localized: true },
        { name: 'signature', type: 'text', localized: true },
      ],
    },
  ],
}
