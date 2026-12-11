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

const siteUrl = (() => {
  const configuredUrl =
    process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
  if (/^https?:\/\//.test(configuredUrl)) return configuredUrl
  return `http://${configuredUrl}`
})()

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
  title: 'Japan Visa Predictions',
  description:
    'A modern platform providing predictive analytics for visa application processing timelines in Japan. Featuring interactive charts and user-friendly input fields for precise and personalized insights.',
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Japan Visa Predictions',
    description:
      'Predictive analytics for visa application processing timelines in Japan.',
    url: siteUrl,
    siteName: 'Japan Visa Predictions',
    locale: 'en_US',
    type: 'website',
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'JP Visa Predict',
    statusBarStyle: 'black-translucent',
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
