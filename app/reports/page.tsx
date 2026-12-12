import type { Metadata } from 'next'
import Link from 'next/link'
import { ReportsArchiveClient } from '@/app/_components/reports/ReportsArchiveClient'
import { GrowthPageChrome } from '@/app/_components/seo/GrowthPageChrome'
import {
  ESTAT_DATASET_ID,
  getSiteUrl,
  SITE_NAME,
} from '@/app/_components/seo/seoConfig'

const siteUrl = getSiteUrl()

export const metadata: Metadata = {
  title:
    'Monthly Japan Immigration Processing Reports (2026 Archive — e-Stat Data)',
  description:
    'Chronological monthly Japan Immigration Processing Reports tracking nationwide Permanent Residence filings, the September 2026 ¥200,000 fee-hike surge (43,110 PR filings), bureau approval rates, and regional queue backlogs.',
  alternates: {
    canonical: '/reports',
  },
  openGraph: {
    title:
      'Monthly Japan Immigration Processing Reports — Japan Visa Predictions',
    description:
      'Auto-generated monthly digests of official Japan ISA e-Stat processing statistics across all 11 regional immigration bureaus.',
    url: `${siteUrl}/reports`,
    siteName: SITE_NAME,
    locale: 'en_US',
    type: 'website',
  },
}

export default function ReportsArchivePage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Japan Immigration Monthly Processing Reports',
        url: `${siteUrl}/reports`,
        description: `Monthly statistical digests of Japan Immigration Services Agency e-Stat (${ESTAT_DATASET_ID}) visa and Permanent Residence processing activity.`,
      },
      {
        '@type': 'Dataset',
        name: `Japan Immigration Monthly Processing Reports Dataset (e-Stat ${ESTAT_DATASET_ID})`,
        url: `${siteUrl}/reports`,
        identifier: `e-Stat-${ESTAT_DATASET_ID}-reports`,
        spatialCoverage: 'Japan',
        isAccessibleForFree: true,
        creator: {
          '@type': 'GovernmentOrganization',
          name: 'Immigration Services Agency of Japan',
          url: 'https://www.moj.go.jp/isa/',
        },
      },
    ],
  }

  return (
    <GrowthPageChrome locale="en" alternateHref="/ja" alternateLabel="日本語">
      <script
        type="application/ld+json"
        data-testid="reports-structured-data"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />

      <section className="workspace-panel forecast-hero growth-hero">
        <div className="forecast-panel-top">
          <p className="growth-eyebrow">
            Auto-Generated Monthly Intelligence · Official e-Stat{' '}
            {ESTAT_DATASET_ID}
          </p>
          <h1>Japan Immigration Processing Reports</h1>
          <p className="growth-hero-lead">
            Every month after the Immigration Services Agency of Japan publishes
            new e-Stat figures, we publish a regional digest covering nationwide
            filing surges, backlog ratios, and 12-month approval rate shifts.
          </p>
        </div>

        <div className="growth-callout-banner">
          <div>
            <strong>
              Featured Edition — September 2026 Fee-Hike Rush (43,110 PR
              Filings)
            </strong>
            <p>
              Ahead of Japan&apos;s October 1, 2026 ¥200,000 PR fee overhaul,
              nationwide PR filings spiked 3.19× normal (24,239 in Tokyo alone)
              while Tokyo&apos;s 12-month approval rate stood at 45.1%.
            </p>
          </div>
          <Link
            href="/reports/2026-09"
            className="forecast-submit growth-cta-link"
          >
            Read September 2026 Report →
          </Link>
        </div>
      </section>

      <ReportsArchiveClient />
    </GrowthPageChrome>
  )
}
