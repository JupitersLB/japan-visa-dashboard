'use strict'
import { createRequire } from 'module'
import { dirname } from 'path'
import { fileURLToPath } from 'url'
import type { NextConfig } from 'next'

const require = createRequire(import.meta.url)
const nrExternals = require('newrelic/load-externals')
const rootDir = dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  productionBrowserSourceMaps: true,
  reactStrictMode: true, // Helps identify potential problems in your app
  output: 'standalone', // Optimize for containerized environments (e.g., Docker)
  outputFileTracingRoot: rootDir,
  compress: true, // Enable gzip compression for better performance
  typescript: {
    ignoreBuildErrors: false, // Ensure TypeScript errors block production builds
  },
  serverExternalPackages: ['newrelic'],
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/javascript; charset=utf-8',
          },
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
          {
            key: 'Service-Worker-Allowed',
            value: '/',
          },
        ],
      },
      {
        source: '/manifest.webmanifest',
        headers: [
          {
            key: 'Content-Type',
            value: 'application/manifest+json; charset=utf-8',
          },
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, must-revalidate',
          },
        ],
      },
    ]
  },
  webpack: (config, { dev, isServer }) => {
    nrExternals(config)
    if (!dev && !isServer) {
      config.devtool = 'hidden-source-map'
    }
    return config
  },
}

export default nextConfig
