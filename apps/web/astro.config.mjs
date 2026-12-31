// @ts-check

import node from '@astrojs/node';
import { defaultLanguage, languages } from '@portfolio/shared/languages';
import { defineConfig, envField, passthroughImageService } from 'astro/config';
import { loadEnv } from 'vite';
import { fontsource } from './fonts.mjs';
import { redirects } from './redirects.mjs';

const modeAt = process.argv.indexOf('--mode');
const mode = modeAt > -1 ? process.argv[modeAt + 1] : (process.env.NODE_ENV ?? 'production');
const {
  CMS_URL = 'http://localhost:3000',
  CMS_PUBLIC_URL,
  SITE_URL = 'http://localhost:4321',
  PREVIEW: PREVIEW_ENV,
} = loadEnv(mode, process.cwd(), '');
const PREVIEW = mode === 'preview' || PREVIEW_ENV === 'true';
const cms = new URL(CMS_URL);
const cmsPublic = new URL(CMS_PUBLIC_URL || CMS_URL).origin;
const sans = fontsource('atkinson-hyperlegible-next');
const sansFallbacks = ['ui-sans-serif', 'system-ui', 'sans-serif'];

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'ignore',
  ...(PREVIEW
    ? { output: 'server', adapter: node({ mode: 'standalone' }), outDir: 'dist-preview', base: '/preview' }
    : {}),
  // The preview renders on request without nginx: redirects are the published site's
  integrations: PREVIEW ? [] : [redirects({ cmsUrl: CMS_URL })],
  i18n: {
    defaultLocale: defaultLanguage,
    locales: languages.map((l) => l.code),
    routing: { prefixDefaultLocale: false },
  },
  env: {
    schema: {
      CMS_URL: envField.string({ context: 'server', access: 'public', default: 'http://localhost:3000', url: true }),
      CMS_PUBLIC_URL: envField.string({ context: 'client', access: 'public', default: CMS_URL, url: true }),
      PREVIEW: envField.boolean({ context: 'server', access: 'public', default: PREVIEW }),
      PREVIEW_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      NOINDEX: envField.boolean({ context: 'server', access: 'public', default: false }),
      STATISTICS_ID: envField.string({ context: 'server', access: 'public', optional: true }),
    },
  },
  // Italics are a second entry: every weight of an entry comes in each of its styles
  fonts: [
    {
      provider: sans,
      name: 'Atkinson Hyperlegible Next',
      cssVariable: '--font-sans',
      weights: [400, 500, 600, 700],
      styles: ['normal'],
      fallbacks: sansFallbacks,
    },
    {
      provider: sans,
      name: 'Atkinson Hyperlegible Next',
      cssVariable: '--font-sans',
      weights: [400],
      styles: ['italic'],
      fallbacks: sansFallbacks,
    },
    {
      provider: fontsource('atkinson-hyperlegible-mono'),
      name: 'Atkinson Hyperlegible Mono',
      cssVariable: '--font-mono',
      weights: [400, 500],
      styles: ['normal'],
      fallbacks: ['ui-monospace', 'Consolas', 'monospace'],
    },
  ],
  // nginx adds frame-ancestors, which a page's head cannot set. A page rendered on request (preview mode)
  // would send its policy as a header before the layout's inline scripts add their hashes.
  security: {
    csp: !PREVIEW && {
      directives: [
        "default-src 'self'",
        `connect-src 'self' ${cmsPublic}`,
        `form-action 'self' ${cmsPublic}`,
        "object-src 'none'",
        "base-uri 'self'",
      ],
      styleDirective: {
        resources: [
          { resource: "'self'", kind: 'element' },
          { resource: "'unsafe-inline'", kind: 'attribute' },
        ],
      },
    },
  },
  image: {
    service: PREVIEW
      ? passthroughImageService()
      : { entrypoint: './src/lib/image-service.ts', config: { copy: [cms.origin] } },
    remotePatterns: [{ protocol: cms.protocol.replace(':', ''), hostname: cms.hostname, port: cms.port || undefined }],
  },
  // Astro builds for the newest syntax only: the minifier then writes animation-timeline inside `animation`,
  // which every browser refuses, and the scrolling animations are gone
  vite: { build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] } },
  devToolbar: { enabled: false },
  // A class passed to a child component keeps the parent's scope, so the parent can place and size it
  scopedStyleStrategy: 'class',
});
