import type { Metadata } from 'next'
import Link from 'next/link'
import { RetryButton } from './RetryButton'

export const metadata: Metadata = {
  title: 'Offline | Japan Visa Predictions',
  robots: {
    index: false,
    follow: false,
  },
}

export default function OfflinePage() {
  return (
    <main className="forecast-shell">
      <div className="forecast-container">
        <header className="site-masthead">
          <Link href="/" className="site-brand">
            <span className="site-brand-mark" aria-hidden="true" />
            Japan Visa Predictions
          </Link>
        </header>

        <section
          className="workspace-panel pwa-offline-panel"
          aria-labelledby="offline-heading"
        >
          <p className="pwa-offline-eyebrow">Offline mode</p>
          <h1 id="offline-heading" className="pwa-offline-title">
            You&apos;re currently offline
          </h1>
          <p className="pwa-offline-copy">
            Japan Visa Predictions couldn&apos;t reach the network to load this
            page. Previously viewed visa forecasts remain available on the
            dashboard when cached on this device.
          </p>
          <div className="pwa-offline-actions">
            <RetryButton />
            <Link href="/" className="pwa-offline-home-link">
              Return to dashboard
            </Link>
          </div>
          <p className="pwa-offline-note">
            Reconnect to fetch the latest monthly e-Stat immigration statistics.
          </p>
        </section>
      </div>
    </main>
  )
}
