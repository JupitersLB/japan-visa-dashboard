import type { Metadata } from 'next'
import { Suspense } from 'react'
import { SiteFooter } from '../_components/nav/SiteFooter'
import { SiteSubpageHeader } from '../_components/nav/SiteNav'
import { ApprovalRatesView } from '../_components/dataPages/ApprovalRatesView'

export const metadata: Metadata = {
  title: 'Japan Visa & Permanent Residence Approval Rates by Bureau',
  description:
    'Compare 12-month Permanent Residence (PR), visa extension, and status change approval vs denial rates across Tokyo, Yokohama, Osaka, Kobe, Nagoya, Hiroshima, Fukuoka, and all 11 Japanese regional immigration bureaus.',
  alternates: {
    canonical: '/approval-rates',
  },
}

export default function ApprovalRatesPage() {
  return (
    <main className="forecast-shell">
      <div className="forecast-container">
        <SiteSubpageHeader />
        <Suspense
          fallback={
            <section className="workspace-panel data-status-panel">
              <p className="chart-state-title">Loading approval rates…</p>
            </section>
          }
        >
          <ApprovalRatesView />
        </Suspense>
        <SiteFooter />
      </div>
    </main>
  )
}
