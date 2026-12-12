import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Japan Visa Predictions',
    short_name: 'JP Visa Predict',
    description:
      'Japan immigration visa processing time forecasts based on official e-Stat monthly statistics.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    launch_handler: {
      client_mode: 'focus-existing',
    },
    background_color: '#100f1c',
    theme_color: '#100f1c',
    categories: ['utilities', 'productivity', 'travel'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Tokyo Permanent Residence',
        short_name: 'Tokyo PR',
        description:
          'Check Tokyo regional immigration permanent residence forecast.',
        url: '/?location=tokyo&application_type=permanent_residence',
      },
      {
        name: 'Osaka Permanent Residence',
        short_name: 'Osaka PR',
        description:
          'Check Osaka regional immigration permanent residence forecast.',
        url: '/?location=osaka&application_type=permanent_residence',
      },
      {
        name: 'Tokyo Visa Extension',
        short_name: 'Tokyo Ext',
        description:
          'Check Tokyo regional immigration visa extension forecast.',
        url: '/?location=tokyo&application_type=extension',
      },
      {
        name: 'HSP Points Calculator',
        short_name: 'HSP Points',
        description:
          'Calculate Highly Skilled Professional visa points for fast-track PR.',
        url: '/calculators/hsp-points',
      },
      {
        name: 'Regional Office Rankings',
        short_name: 'Rankings',
        description:
          'Compare Japan immigration regional bureau processing times.',
        url: '/rankings',
      },
    ],
  }
}
