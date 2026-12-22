import { Body, Container, Head, Hr, Html, Preview, Section, Text } from '@react-email/components'
import type { ReactNode } from 'react'

export const colors = {
  page: '#f1eee9', // graphite-100
  card: '#f9f6f2', // graphite-50
  text: '#14151b', // graphite-950
  muted: '#3d3e42', // graphite-700
  faint: '#636469', // graphite-600
  line: '#d9d5cf', // graphite-200
  accent: '#f6ad3b', // marigold-400
  accentText: '#985611', // marigold-700
}

const font = "'Atkinson Hyperlegible Next', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"

export const text = { fontFamily: font, fontSize: '16px', lineHeight: '24px', color: colors.text, margin: '0 0 16px' }

export function Layout({
  lang,
  preview,
  footer,
  children,
}: {
  lang: string
  preview: string
  footer: string
  children: ReactNode
}) {
  return (
    <Html lang={lang}>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: colors.page, margin: 0, padding: '24px 0' }}>
        <Container style={{ maxWidth: '560px', backgroundColor: colors.card, borderRadius: '8px', overflow: 'hidden' }}>
          <Section style={{ height: '4px', backgroundColor: colors.accent }} />
          <Section style={{ padding: '24px 32px 8px' }}>{children}</Section>
          <Hr style={{ borderColor: colors.line, margin: '0 32px' }} />
          <Section style={{ padding: '16px 32px 24px' }}>
            <Text style={{ ...text, fontSize: '14px', lineHeight: '20px', color: colors.faint, margin: 0 }}>
              {footer}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export function Label({ lang, children }: { lang: string; children: ReactNode }) {
  return (
    <span style={{ color: colors.muted }}>
      {children}
      {lang === 'fr' ? '\u00a0: ' : ': '}
    </span>
  )
}

export function Quote({ children }: { children: string }) {
  return (
    <Section style={{ borderLeft: `3px solid ${colors.accent}`, padding: '4px 0 4px 16px', margin: '0 0 16px' }}>
      {children.split(/\n\s*\n/).map((para, i, all) => (
        <Text key={i} style={{ ...text, margin: i === all.length - 1 ? 0 : '0 0 12px' }}>
          {para.split('\n').flatMap((line, j) => (j ? [<br key={j} />, line] : [line]))}
        </Text>
      ))}
    </Section>
  )
}
