import { Link, Text } from '@react-email/components'

import { colors, Label, Layout, Quote, text } from './Layout'

export interface NotificationProps {
  lang: string
  intro: string
  replyHint: string
  footer: string
  fields: { label: string; value: string }[]
  email: string
  message: string
}

export function Notification({ lang, intro, replyHint, footer, fields, email, message }: NotificationProps) {
  return (
    <Layout lang={lang} preview={message.slice(0, 120)} footer={footer}>
      <Text style={{ ...text, fontSize: '20px', lineHeight: '28px', fontWeight: 600 }}>{intro}</Text>
      {fields.map((f) => (
        <Text key={f.label} style={{ ...text, margin: '0 0 4px' }}>
          <Label lang={lang}>{f.label}</Label>
          {f.value === email ? (
            <Link href={`mailto:${email}`} style={{ color: colors.accentText }}>
              {email}
            </Link>
          ) : (
            f.value
          )}
        </Text>
      ))}
      <div style={{ height: '16px' }} />
      <Quote>{message}</Quote>
      <Text style={{ ...text, fontSize: '14px', lineHeight: '20px', color: colors.muted }}>{replyHint}</Text>
    </Layout>
  )
}
