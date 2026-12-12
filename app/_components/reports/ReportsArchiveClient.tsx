'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  FALLBACK_REPORT_ARCHIVE,
  formatReportMonthTitle,
  normalizeArchivePayload,
  type ReportArchiveItem,
} from './reportContent'

export function ReportsArchiveClient() {
  const [reports, setReports] = useState<ReportArchiveItem[]>(
    FALLBACK_REPORT_ARCHIVE
  )
  const [source, setSource] = useState<'loading' | 'live' | 'baseline'>(
    'loading'
  )

  useEffect(() => {
    let active = true
    fetch('/api/reports')
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return (await res.json()) as unknown
      })
      .then((payload) => {
        if (!active) return
        setReports(normalizeArchivePayload(payload))
        setSource('live')
      })
      .catch(() => {
        if (!active) return
        setSource('baseline')
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <section
      className="workspace-panel"
      data-testid="reports-archive-list"
      data-source={source}
    >
      <div className="growth-section-header">
        <h2>Chronological Monthly Processing Digests</h2>
        <p className="growth-muted-copy">
          {source === 'live'
            ? 'Synced with live e-Stat 0003449073 monthly report snapshots.'
            : 'Showing verified e-Stat 0003449073 monthly report archive (auto-hydrates whenever the live API publishes new months).'}
        </p>
      </div>

      <div className="reports-archive-grid">
        {reports.map((item) => (
          <article
            key={item.month}
            className="growth-directory-card report-archive-card"
            data-testid={`report-card-${item.month}`}
          >
            <div className="growth-directory-card-head">
              <span className="growth-eyebrow">
                {formatReportMonthTitle(item.month)} ({item.month})
              </span>
              <div className="growth-chip-row">
                {item.notableSurge && (
                  <span
                    className="growth-badge"
                    data-testid={`report-surge-${item.month}`}
                  >
                    Intake Surge
                  </span>
                )}
                {typeof item.prApprovalRate12m === 'number' && (
                  <span className="growth-badge">
                    PR Approval {item.prApprovalRate12m.toFixed(1)}%
                  </span>
                )}
              </div>
            </div>
            <h3>
              <Link href={`/reports/${item.month}`}>{item.headline}</Link>
            </h3>
            <p className="growth-muted-copy">{item.summary}</p>
            <div className="report-card-footer">
              {typeof item.prNewlyAccepted === 'number' && (
                <span>
                  PR Intake: {item.prNewlyAccepted.toLocaleString()} filings
                </span>
              )}
              <Link
                href={`/reports/${item.month}`}
                className="text-action"
                data-testid={`report-link-${item.month}`}
              >
                Read full report →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
