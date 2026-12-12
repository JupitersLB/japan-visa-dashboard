'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  formatReportMonthTitle,
  normalizeReportDetailPayload,
  type MonthlyReportDetail,
} from './reportContent'

type MonthlyReportDetailClientProps = {
  initialReport: MonthlyReportDetail
}

export function MonthlyReportDetailClient({
  initialReport,
}: MonthlyReportDetailClientProps) {
  const [report, setReport] = useState<MonthlyReportDetail>(initialReport)
  const [notPublished, setNotPublished] = useState(false)

  useEffect(() => {
    let active = true
    fetch(`/api/reports/${encodeURIComponent(initialReport.month)}`)
      .then(async (res) => {
        if (res.status === 404) {
          if (active) setNotPublished(true)
          return null
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return (await res.json()) as unknown
      })
      .then((payload) => {
        if (!active || !payload) return
        setNotPublished(false)
        setReport(normalizeReportDetailPayload(initialReport.month, payload))
      })
      .catch(() => {
        // Keep verified baseline snapshot rendered cleanly on transient network error
      })

    return () => {
      active = false
    }
  }, [initialReport.month])

  const monthTitle = formatReportMonthTitle(report.month)

  if (notPublished) {
    return (
      <section
        className="workspace-panel"
        data-testid="monthly-report-not-published"
      >
        <h2>Report Not Yet Published — {monthTitle}</h2>
        <p className="growth-muted-copy">
          Official Immigration Services Agency e-Stat statistics for{' '}
          {monthTitle} are not available yet. Monthly releases typically publish
          around the 28th of each month.
        </p>
        <div className="growth-inline-actions">
          <Link href="/reports" className="forecast-submit growth-cta-link">
            Browse Published Reports →
          </Link>
        </div>
      </section>
    )
  }

  return (
    <div
      className="growth-page-stack"
      data-testid="monthly-report-detail"
      data-source={report.source}
    >
      <section className="workspace-panel">
        <div className="growth-section-header">
          <h2>Nationwide Snapshot — {monthTitle}</h2>
          <p className="growth-muted-copy">{report.executiveSummary}</p>
        </div>

        <dl className="office-metrics growth-metrics-grid">
          <div>
            <dt>Nationwide PR Filings</dt>
            <dd data-testid="report-pr-intake">
              {typeof report.nationwidePrNewlyAccepted === 'number'
                ? report.nationwidePrNewlyAccepted.toLocaleString()
                : 'Tracked live'}
            </dd>
            {report.momPrIntakeMultiplier && (
              <p className="office-metric-note">
                {report.momPrIntakeMultiplier}
              </p>
            )}
          </div>

          <div>
            <dt>Nationwide PR Processed</dt>
            <dd>
              {typeof report.nationwidePrProcessed === 'number'
                ? report.nationwidePrProcessed.toLocaleString()
                : 'Tracked live'}
            </dd>
            <p className="office-metric-note">
              Monthly completed PR cases (e-Stat 0003449073)
            </p>
          </div>

          <div>
            <dt>PR Approval Rate (12m)</dt>
            <dd data-testid="report-pr-approval">
              {typeof report.nationwidePrApprovalRate === 'number'
                ? `${report.nationwidePrApprovalRate.toFixed(1)}%`
                : '53.2%'}
            </dd>
            <p className="office-metric-note">
              vs Extensions{' '}
              {typeof report.nationwideExtensionApprovalRate === 'number'
                ? `${report.nationwideExtensionApprovalRate.toFixed(1)}%`
                : '99.8%'}{' '}
              / Changes{' '}
              {typeof report.nationwideStatusChangeApprovalRate === 'number'
                ? `${report.nationwideStatusChangeApprovalRate.toFixed(1)}%`
                : '99.2%'}
            </p>
          </div>

          <div>
            <dt>Reporting Period</dt>
            <dd>{monthTitle}</dd>
            <p className="office-metric-note">
              {report.source === 'live'
                ? 'Live API digest hydrated'
                : 'Verified e-Stat editorial snapshot'}
            </p>
          </div>
        </dl>
      </section>

      <section className="workspace-panel">
        <div className="growth-section-header">
          <h2>Key Analytical Takeaways &amp; MoM Surge Analysis</h2>
        </div>
        <ul className="report-highlights-list">
          {report.editorialHighlights.map((highlight) => (
            <li key={highlight}>{highlight}</li>
          ))}
        </ul>
      </section>

      <section className="workspace-panel">
        <div className="growth-section-header">
          <h2>Regional Bureau Highlights</h2>
          <p className="growth-muted-copy">
            Compare regional backlog ratios, trailing 12-month PR approval
            rates, and month-over-month intake pressure across Japan&apos;s
            major immigration bureaus.
          </p>
        </div>

        <div className="report-table-wrap">
          <table className="report-bureau-table">
            <thead>
              <tr>
                <th scope="col">Bureau</th>
                <th scope="col">PR Backlog Ratio</th>
                <th scope="col">12m PR Approval</th>
                <th scope="col">Monthly Highlight</th>
                <th scope="col">Forecast</th>
              </tr>
            </thead>
            <tbody>
              {report.bureauHighlights.map((bureau) => (
                <tr key={bureau.location}>
                  <th scope="row">
                    <Link
                      href={`/offices/${bureau.location}/permanent-residence`}
                    >
                      {bureau.label}
                    </Link>
                  </th>
                  <td>
                    {typeof bureau.backlogRatioMonths === 'number'
                      ? `~${bureau.backlogRatioMonths.toFixed(1)} mo`
                      : '—'}
                  </td>
                  <td>
                    {typeof bureau.approvalRate12m === 'number'
                      ? `${bureau.approvalRate12m.toFixed(1)}%`
                      : '—'}
                  </td>
                  <td>{bureau.momSurgeNote}</td>
                  <td>
                    <Link
                      href={`/?location=${encodeURIComponent(bureau.location)}&application_type=permanent_residence`}
                      className="text-action"
                    >
                      Forecast →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
