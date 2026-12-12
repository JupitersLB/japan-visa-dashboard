import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SiteFooter } from '../_components/nav/SiteFooter'
import { SiteSubpageHeader } from '../_components/nav/SiteNav'
import { RankingsView } from '../_components/dataPages/RankingsView'

export const metadata: Metadata = {
  title: 'Japan Immigration Bureau Speed Rankings & Backlog Leaderboard',
  description:
    'Compare backlog months, month-over-month queue growth, latest monthly filings, and 12-month approval rates across all 11 regional Japanese immigration bureaus.',
  alternates: {
    canonical: '/rankings',
  },
}

export default function RankingsPage() {
  return (
    <main className="forecast-shell">
      <div className="forecast-container">
        <SiteSubpageHeader />
        <Suspense
          fallback={
            <section className="workspace-panel data-status-panel">
              <p className="chart-state-title">Loading bureau rankings…</p>
            </section>
          }
        >
          <RankingsView />
        </Suspense>
        <SiteFooter />
      </div>
    </main>
  )
}
