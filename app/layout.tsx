import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { ClientLayout } from './ClientLayout'
import Script from 'next/script'
import { GoogleAnalytics } from './_components/analytics'
import { Provider as RollbarProvider } from '@rollbar/react'
import { clientConfig } from '@/utils/rollbar'
import {
  getNewRelicBrowserTimingHeader,
  isNewRelicBrowserTimingEnabled,
} from '@/utils/newRelic'
import {
  getSiteUrl,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_TITLE_DEFAULT,
} from './_components/seo/seoConfig'

const siteUrl = getSiteUrl()

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const viewport: Viewport = {
  themeColor: '#100f1c',
  colorScheme: 'dark',
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: SITE_TITLE_DEFAULT,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  category: 'utilities',
  keywords: SITE_KEYWORDS,
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  openGraph: {
    title: SITE_TITLE_DEFAULT,
    description: SITE_DESCRIPTION,
    url: siteUrl,
    siteName: SITE_NAME,
    locale: 'en_US',
    type: 'website',
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'JP Visa Predict',
    statusBarStyle: 'black-translucent',
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE_DEFAULT,
    description: SITE_DESCRIPTION,
  },
}

const GA_TRACKING_ID = process.env.NEXT_PUBLIC_GA_ID
const isProduction = process.env.NODE_ENV === 'production'
const isGoogleAnalyticsEnabled = isProduction && Boolean(GA_TRACKING_ID)

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const browserTimingHeader = await getNewRelicBrowserTimingHeader()

  return (
    <RollbarProvider config={clientConfig}>
      <html lang="en">
        <head>
          {isGoogleAnalyticsEnabled && (
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_TRACKING_ID}`}
              strategy="afterInteractive"
            />
          )}
        </head>

        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        >
          <GoogleAnalytics
            measurementId={GA_TRACKING_ID}
            isProduction={isGoogleAnalyticsEnabled}
          />
          <ClientLayout>{children}</ClientLayout>
          {isNewRelicBrowserTimingEnabled && (
            <Script
              id="nr-browser-agent"
              strategy="beforeInteractive"
              dangerouslySetInnerHTML={{ __html: browserTimingHeader }}
            />
          )}
        </body>
      </html>
    </RollbarProvider>
  )
}
