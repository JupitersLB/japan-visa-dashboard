'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { locationOptions } from '@/utils/options'
import {
  normalizeRatePercent,
  type BackendCoeResponse,
  type BackendProcessingDaysResponse,
} from '@/utils/backendApi'

const ISA_OFFICIAL_URL =
  'https://www.moj.go.jp/isa/applications/resources/nyuukokukanri07_00138.html'

const numberFmt = new Intl.NumberFormat('en')

const labelForLocation = (location: string, fallback?: string) =>
  fallback ||
  locationOptions.find((opt) => opt.value === location)?.label ||
  location

const categoryLabel = (raw: string | undefined) => {
  switch ((raw ?? '').toLowerCase()) {
    case 'coe':
    case 'certificate_of_eligibility':
      return 'Certificate of Eligibility (COE)'
    case 'extension':
      return 'Extension of Period of Stay'
    case 'status_change':
      return 'Change of Status of Residence'
    case 'permanent_residence':
      return 'Permanent Residence (PR)'
    default:
      return raw || 'General'
  }
}

export function CoeView() {
  const [retryToken, setRetryToken] = useState(0)
  const [fetchState, setFetchState] = useState<{
    token: number
    coeData: BackendCoeResponse | null
    daysData: BackendProcessingDaysResponse | null
    coeError: string | null
    daysError: string | null
  } | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  useEffect(() => {
    const controller = new AbortController()

    const loadCoe = fetch('/api/coe', { signal: controller.signal }).then(
      async (res) => {
        if (!res.ok) throw new Error(`COE endpoint returned ${res.status}`)
        return (await res.json()) as BackendCoeResponse
      }
    )

    const loadDays = fetch('/api/processing-days', {
      signal: controller.signal,
    }).then(async (res) => {
      if (!res.ok) {
        throw new Error(`Processing days endpoint returned ${res.status}`)
      }
      return (await res.json()) as BackendProcessingDaysResponse
    })

    Promise.allSettled([loadCoe, loadDays]).then(([coeResult, daysResult]) => {
      if (controller.signal.aborted) return
      setFetchState({
        token: retryToken,
        coeData: coeResult.status === 'fulfilled' ? coeResult.value : null,
        daysData: daysResult.status === 'fulfilled' ? daysResult.value : null,
        coeError:
          coeResult.status === 'rejected'
            ? coeResult.reason instanceof Error
              ? coeResult.reason.message
              : 'Unable to fetch COE data.'
            : null,
        daysError:
          daysResult.status === 'rejected'
            ? daysResult.reason instanceof Error
              ? daysResult.reason.message
              : 'Unable to fetch ISA official average processing days.'
            : null,
      })
    })

    return () => controller.abort()
  }, [retryToken])

  const loading = fetchState?.token !== retryToken
  const coeData = loading ? null : (fetchState?.coeData ?? null)
  const daysData = loading ? null : (fetchState?.daysData ?? null)
  const coeError = loading ? null : (fetchState?.coeError ?? null)
  const daysError = loading ? null : (fetchState?.daysError ?? null)

  const coeRows = useMemo(() => {
    const raw =
      coeData?.offices ??
      coeData?.bureaus ??
      coeData?.items ??
      coeData?.rows ??
      []
    return raw.map((row) => ({
      location: row.location,
      label: labelForLocation(row.location, row.label),
      backlogMonths: row.backlog_months ?? null,
      pendingBacklog: row.pending_backlog ?? null,
      newlyAccepted: row.newly_accepted ?? null,
      totalProcessed: row.total_processed ?? null,
      monthlyThroughput: row.monthly_throughput ?? null,
      grantRate: normalizeRatePercent(row.grant_rate ?? row.approval_rate),
    }))
  }, [coeData])

  const dayRows = useMemo(() => {
    const raw =
      daysData?.categories ??
      daysData?.items ??
      daysData?.records ??
      daysData?.rows ??
      []
    return raw.map((row, idx) => ({
      id: `${row.application_type ?? row.category ?? 'row'}-${row.status_of_residence ?? row.status_label_en ?? idx}`,
      category: row.application_type ?? row.category ?? 'general',
      statusEn:
        row.status_label_en ??
        row.label ??
        row.residence_status ??
        row.visa_status ??
        row.status_of_residence ??
        'Residence status',
      statusJa: row.status_label_ja ?? '',
      averageDays: row.average_days ?? row.mean_days ?? row.days ?? null,
    }))
  }, [daysData])

  const availableCategories = useMemo(() => {
    const set = new Set<string>()
    for (const row of dayRows) {
      set.add(row.category)
    }
    return Array.from(set)
  }, [dayRows])

  const filteredDayRows = useMemo(() => {
    if (selectedCategory === 'all') return dayRows
    return dayRows.filter((row) => row.category === selectedCategory)
  }, [dayRows, selectedCategory])

  const sourceUrl = daysData?.source_url || ISA_OFFICIAL_URL
  const reportingPeriod =
    daysData?.reporting_period ??
    daysData?.reporting_month ??
    daysData?.latest_month

  return (
    <div className="data-page-stack" data-testid="coe-view">
      <section className="workspace-panel data-hero-panel">
        <p className="data-eyebrow">
          Overseas COE &amp; Official ISA Processing Days
        </p>
        <h1 className="data-page-title">
          Japan Certificate of Eligibility (COE) &amp; Official ISA Processing
          Days
        </h1>
        <p className="data-page-lead">
          Track regional Certificate of Eligibility (
          <span lang="ja">在留資格認定証明書</span>) backlog and grant metrics
          alongside the Immigration Services Agency’s official monthly
          nationwide average processing days (
          <span lang="ja">在留審査処理期間</span>) by specific visa category.
        </p>
      </section>

      {loading && (
        <section
          className="workspace-panel data-status-panel"
          role="status"
          data-testid="coe-loading"
        >
          <p className="chart-state-title">
            Loading COE &amp; official ISA processing days…
          </p>
        </section>
      )}

      {!loading && (
        <>
          <section
            className="workspace-panel"
            aria-labelledby="coe-regional-heading"
            data-testid="coe-regional-section"
          >
            <div className="panel-heading">
              <h2 id="coe-regional-heading">
                Regional COE Backlog &amp; Grant Overview
              </h2>
              <p className="chart-description">
                {coeData?.latest_month
                  ? `Latest e-Stat COE reporting month: ${coeData.latest_month}.`
                  : 'Regional Certificate of Eligibility intake, throughput, and 12-month grant rates from official Japanese e-Stat statistics.'}
              </p>
            </div>

            {coeError ? (
              <div className="data-inline-status" role="alert">
                <p>{coeError}</p>
                <button
                  type="button"
                  className="text-action"
                  onClick={() => setRetryToken((count) => count + 1)}
                >
                  Retry COE data
                </button>
              </div>
            ) : coeRows.length === 0 ? (
              <div
                className="data-empty-card"
                data-testid="coe-unpopulated-card"
              >
                <h3>Regional COE table sync pending</h3>
                <p>
                  {coeData?.note ||
                    coeData?.message ||
                    'Regional e-Stat Certificate of Eligibility statistics have not been imported into this environment yet. Once the monthly e-Stat COE importer runs, regional COE backlog months and grant rates will appear here automatically.'}
                </p>
                <p className="data-empty-card-sub">
                  In the meantime, check the official nationwide ISA processing
                  days table below or explore{' '}
                  <Link href="/" className="inline-link">
                    in-Japan residence forecasts
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table" data-testid="coe-table">
                  <thead>
                    <tr>
                      <th scope="col">Regional Bureau</th>
                      <th scope="col">Backlog Months</th>
                      <th scope="col">Pending Queue</th>
                      <th scope="col">Latest Filings</th>
                      <th scope="col">12m Throughput/mo</th>
                      <th scope="col">12m Grant Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coeRows.map((row) => (
                      <tr key={row.location}>
                        <th scope="row">{row.label}</th>
                        <td className="numeric-cell">
                          {row.backlogMonths !== null
                            ? `${row.backlogMonths.toFixed(1)} mo`
                            : '—'}
                        </td>
                        <td className="numeric-cell">
                          {row.pendingBacklog !== null
                            ? numberFmt.format(row.pendingBacklog)
                            : '—'}
                        </td>
                        <td className="numeric-cell">
                          {row.newlyAccepted !== null
                            ? numberFmt.format(row.newlyAccepted)
                            : '—'}
                        </td>
                        <td className="numeric-cell">
                          {row.monthlyThroughput !== null
                            ? numberFmt.format(
                                Math.round(row.monthlyThroughput)
                              )
                            : '—'}
                        </td>
                        <td className="numeric-cell">
                          {row.grantRate !== null
                            ? `${row.grantRate.toFixed(1)}%`
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section
            className="workspace-panel"
            aria-labelledby="isa-days-heading"
            data-testid="isa-processing-days-section"
          >
            <div className="panel-heading">
              <h2 id="isa-days-heading">
                Official ISA Monthly Average Processing Days (
                <span lang="ja">在留審査処理期間</span>)
              </h2>
              <p className="chart-description">
                Nationwide mean processing days published monthly by the
                Immigration Services Agency of Japan (
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-link"
                >
                  moj.go.jp
                </a>
                ).
                {reportingPeriod
                  ? ` Reporting period: ${reportingPeriod}.`
                  : ''}{' '}
                Note: ISA figures are nationwide averages across all bureaus;
                high-volume offices like Tokyo typically take longer than the
                national mean.
              </p>
            </div>

            {availableCategories.length > 1 && (
              <div
                className="filter-pill-bar"
                role="group"
                aria-label="Filter ISA processing days by procedure"
              >
                <button
                  type="button"
                  className="filter-pill"
                  aria-pressed={selectedCategory === 'all'}
                  data-active={selectedCategory === 'all' ? 'true' : 'false'}
                  onClick={() => setSelectedCategory('all')}
                >
                  All categories
                </button>
                {availableCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className="filter-pill"
                    aria-pressed={selectedCategory === cat}
                    data-active={selectedCategory === cat ? 'true' : 'false'}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {categoryLabel(cat)}
                  </button>
                ))}
              </div>
            )}

            {daysError ? (
              <div className="data-inline-status" role="alert">
                <p>{daysError}</p>
                <button
                  type="button"
                  className="text-action"
                  onClick={() => setRetryToken((count) => count + 1)}
                >
                  Retry ISA processing days
                </button>
              </div>
            ) : filteredDayRows.length === 0 ? (
              <div
                className="data-empty-card"
                data-testid="isa-days-unpopulated-card"
              >
                <h3>Official ISA monthly table awaiting import</h3>
                <p>
                  {daysData?.note ||
                    daysData?.message ||
                    'Structured monthly ISA average processing day rows have not been populated yet. You can inspect the latest official PDF directly on the Immigration Services Agency portal.'}
                </p>
                <p className="data-empty-card-sub">
                  Source:{' '}
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-link"
                  >
                    ISA 在留審査処理期間 (moj.go.jp)
                  </a>
                </p>
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table" data-testid="isa-days-table">
                  <thead>
                    <tr>
                      <th scope="col">Procedure</th>
                      <th scope="col">Residence Status</th>
                      <th scope="col">Average Days</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDayRows.map((row) => (
                      <tr key={row.id}>
                        <td>{categoryLabel(row.category)}</td>
                        <th scope="row">
                          <span>{row.statusEn}</span>
                          {row.statusJa && row.statusJa !== row.statusEn && (
                            <span className="status-ja-sub" lang="ja">
                              {' '}
                              ({row.statusJa})
                            </span>
                          )}
                        </th>
                        <td className="numeric-cell">
                          {row.averageDays !== null
                            ? `${row.averageDays.toFixed(1)} days`
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {Array.isArray(daysData?.pdf_links) &&
              daysData.pdf_links.length > 0 && (
                <div className="isa-pdf-links">
                  <h3>Official ISA PDF publications</h3>
                  <ul>
                    {daysData.pdf_links.map((link) => (
                      <li key={link.url}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-link"
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
          </section>
        </>
      )}
    </div>
  )
}
