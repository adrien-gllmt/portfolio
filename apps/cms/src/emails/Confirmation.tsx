import { Text } from '@react-email/components'

import { colors, Label, Layout, Quote, text } from './Layout'

export interface ConfirmationProps {
  lang: string
  paragraphs: string[]
  copyLabel?: string
  subject?: { label: string; value: string }
  message: string
  signature?: string
  footer: string
}

export function Confirmation({ lang, paragraphs, copyLabel, subject, message, signature, footer }: ConfirmationProps) {
  return (
    <Layout lang={lang} preview={paragraphs[0] ?? ''} footer={footer}>
      {paragraphs.map((p, i) => (
        <Text key={i} style={text}>
          {p}
        </Text>
      ))}
      {signature && <Text style={{ ...text, fontWeight: 600 }}>{signature}</Text>}
      {copyLabel && (
        <Text style={{ ...text, fontSize: '14px', lineHeight: '20px', color: colors.muted, margin: '24px 0 8px' }}>
          {copyLabel}
        </Text>
      )}
      {subject && (
        <Text style={{ ...text, margin: '0 0 8px' }}>
          <Label lang={lang}>{subject.label}</Label>
          {subject.value}
        </Text>
      )}
      <Quote>{message}</Quote>
    </Layout>
  )
}
