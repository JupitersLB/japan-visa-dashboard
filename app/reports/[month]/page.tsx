import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MonthlyReportDetailClient } from '@/app/_components/reports/MonthlyReportDetailClient'
import {
  buildReportStructuredData,
  FALLBACK_REPORT_ARCHIVE,
  formatReportMonthTitle,
  getBaselineReportDetail,
  isValidReportMonth,
} from '@/app/_components/reports/reportContent'
import { GrowthPageChrome } from '@/app/_components/seo/GrowthPageChrome'
import { getSiteUrl, SITE_NAME } from '@/app/_components/seo/seoConfig'

type ReportDetailPageProps = {
  params: Promise<{
    month: string
  }>
}

export function generateStaticParams() {
  return FALLBACK_REPORT_ARCHIVE.map((item) => ({ month: item.month }))
}

export async function generateMetadata({
  params,
}: ReportDetailPageProps): Promise<Metadata> {
  const { month } = await params
  if (!isValidReportMonth(month)) {
    return {
      title: 'Report Not Found',
      robots: { index: false, follow: false },
    }
  }

  const report = getBaselineReportDetail(month)
  const siteUrl = getSiteUrl()
  const canonicalPath = `/reports/${month}`

  return {
    title: report.headline,
    description: report.executiveSummary,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: report.headline,
      description: report.executiveSummary,
      url: `${siteUrl}${canonicalPath}`,
      siteName: SITE_NAME,
      locale: 'en_US',
      type: 'article',
    },
  }
}

export default async function MonthlyReportPage({
  params,
}: ReportDetailPageProps) {
  const { month } = await params
  if (!isValidReportMonth(month)) {
    notFound()
  }

  const initialReport = getBaselineReportDetail(month)
  const structuredData = buildReportStructuredData(initialReport)
  const monthTitle = formatReportMonthTitle(month)

  return (
    <GrowthPageChrome locale="en" alternateHref="/ja" alternateLabel="日本語">
      <script
        type="application/ld+json"
        data-testid="report-detail-structured-data"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />

      <nav className="growth-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/reports">Monthly Reports</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{monthTitle}</span>
      </nav>

      <section className="workspace-panel forecast-hero growth-hero">
        <div className="forecast-panel-top">
          <p className="growth-eyebrow">
            Monthly Processing Report · {monthTitle} ({month})
          </p>
          <h1>{initialReport.headline}</h1>
        </div>
        <div className="growth-inline-actions">
          <Link
            href="/?location=tokyo&application_type=permanent_residence"
            className="forecast-submit growth-cta-link"
          >
            Open Interactive Forecast →
          </Link>
          <Link href="/calculators/hsp-points" className="growth-secondary-btn">
            HSP Points Calculator →
          </Link>
          <Link href="/reports" className="growth-secondary-btn">
            ← All Monthly Reports
          </Link>
        </div>
      </section>

      <MonthlyReportDetailClient initialReport={initialReport} />
    </GrowthPageChrome>
  )
}
