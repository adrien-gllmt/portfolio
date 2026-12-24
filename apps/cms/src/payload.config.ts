import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { defaultLanguage, languages } from '@portfolio/shared/languages'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import { Experience } from './collections/Experience'
import { Media } from './collections/Media'
import { Messages } from './collections/Messages'
import { Posts } from './collections/Posts'
import { Projects } from './collections/Projects'
import { Technologies } from './collections/Technologies'
import { Topics } from './collections/Topics'
import { Users } from './collections/Users'
import { contactEndpoint } from './endpoints/contact'
import { healthEndpoint } from './endpoints/health'
import { proseEditor } from './fields/richText'
import { createFirstAdmin } from './firstAdmin'
import { createFirstContent } from './firstContent'
import { Emails } from './globals/Emails'
import { Home } from './globals/Home'
import { Pages } from './globals/Pages'
import { Site } from './globals/Site'
import { UI } from './globals/UI'
import { mailAdapter } from './mail'
import { migrations } from './migrations'
import { livePreview } from './preview'
import { rebuildOnChange, rebuildOnGlobalChange } from './rebuild'
import { redirects } from './redirects'
import { markImageSizesMade, remakeImageSizesIfChanged } from './uploads/remakeImageSizes'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  serverURL: process.env.SERVER_URL,
  secret: process.env.PAYLOAD_SECRET ?? '',

  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname },
    meta: { titleSuffix: ' · Portfolio CMS' },
    livePreview,
  },

  collections: [...[Projects, Posts, Experience, Media, Technologies, Topics].map(rebuildOnChange), Messages, Users],

  globals: [...[Site, Home, Pages, UI].map(rebuildOnGlobalChange), Emails],

  endpoints: [contactEndpoint, healthEndpoint],

  onInit: async (payload) => {
    await createFirstAdmin(payload)
    const isNew = await createFirstContent(payload)
    if (isNew) await markImageSizesMade(payload)
    // Not in a script (payload run) or the build, which may end before the sizes are made
    if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NEXT_PHASE !== 'phase-production-build') {
      remakeImageSizesIfChanged(payload)
    }
  },
  cors: [process.env.SITE_URL ?? 'http://localhost:4321'],

  localization: {
    locales: languages.map((l) => ({ code: l.code, label: l.name })),
    defaultLocale: defaultLanguage,
    fallback: true,
  },

  editor: proseEditor,

  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL },
    migrationDir: path.resolve(dirname, 'migrations'),
    prodMigrations: migrations,
  }),

  email: mailAdapter,

  graphQL: { disable: true },

  telemetry: false,

  sharp,

  // The SEO fields are placed by hand (src/fields/seo.ts); the plugin brings their admin labels.
  plugins: [seoPlugin({ uploadsCollection: 'media' }), redirects],

  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
