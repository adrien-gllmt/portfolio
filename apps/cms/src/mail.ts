import { nodemailerAdapter } from '@payloadcms/email-nodemailer'

import { intEnv } from './env'

export const mailServer = Boolean(process.env.SMTP_HOST)

if (mailServer && !process.env.MAIL_FROM_ADDRESS) {
  throw new Error('MAIL_FROM_ADDRESS must be set with SMTP_HOST: mail servers refuse mail without a sender address.')
}

const port = intEnv('SMTP_PORT', 465)

export const mailAdapter = mailServer
  ? nodemailerAdapter({
      defaultFromAddress: process.env.MAIL_FROM_ADDRESS ?? '',
      defaultFromName: process.env.MAIL_FROM_NAME || 'Portfolio',
      transportOptions: {
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
        ...(process.env.SMTP_USER ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } } : {}),
      },
    })
  : undefined
