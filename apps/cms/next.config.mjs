import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { withPayload } from '@payloadcms/next/withPayload'

const dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // The workspace's packages are installed at the repository root
  outputFileTracingRoot: path.join(dirname, '../..'),
  transpilePackages: ['@portfolio/shared'],
  // No AGENTS.md files written into the app
  agentRules: false,
  experimental: { agentUpgrade: false },
  async redirects() {
    return [{ source: '/', destination: '/admin', permanent: false }]
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
