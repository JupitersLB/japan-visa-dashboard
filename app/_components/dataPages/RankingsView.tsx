'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { applicationTypeOptions, locationOptions } from '@/utils/options'
import {
  normalizeRatePercent,
  type BackendRankingRow,
  type BackendRankingsResponse,
} from '@/utils/backendApi'
import type { ApplicationType } from '@/utils/types'

type SortKey =
  | 'backlogMonths'
  | 'momBacklogDelta'
  | 'latestFilings'
  | 'approvalRate'
  | 'label'

type NormalizedRankingRow = {
  rank: number | null
  location: string
  label: string
  backlog: number | null
  backlogMonths: number | null
  momBacklogDelta: number | null
  momBacklogDeltaPct: number | null
  latestFilings: number | null
  monthlyThroughput: number | null
  approvalRate: number | null
}

const numberFmt = new Intl.NumberFormat('en')

const officeSlugForType = (appType: ApplicationType) => {
  switch (appType) {
    case 'permanent_residence':
      return 'permanent-residence'
    case 'extension':
      return 'extension'
    case 'status_change':
      return 'status-change'
    case 'residence_status_acquisition':
      return 'residence-status-acquisition'
    case 'activities_outside_scope':
      return 'activities-outside-scope'
    case 're_entry':
      return 're-entry'
  }
}

const labelForLocation = (location: string, fallback?: string) =>
  fallback ||
  locationOptions.find((opt) => opt.value === location)?.label ||
  location

const normalizeRow = (row: BackendRankingRow): NormalizedRankingRow => ({
  rank: row.rank_fastest ?? row.rank ?? null,
  location: row.location,
  label: labelForLocation(row.location, row.label),
  backlog: row.backlog ?? row.current_backlog ?? null,
  backlogMonths: row.backlog_months ?? row.backlog_ratio_months ?? null,
  momBacklogDelta: row.mom_backlog_delta ?? row.backlog_delta_mom ?? null,
  momBacklogDeltaPct: row.mom_backlog_delta_pct ?? null,
  latestFilings:
    row.newly_accepted_latest ??
    row.latest_filings ??
    row.latest_received ??
    null,
  monthlyThroughput:
    row.monthly_throughput_12m ?? row.monthly_average_processed ?? null,
  approvalRate: normalizeRatePercent(
    row.approval_rate_12m ?? row.approval_rate
  ),
})

const isValidAppType = (value: string | null): value is ApplicationType =>
  Boolean(value && applicationTypeOptions.some((opt) => opt.value === value))

function formatSignedNumber(value: number | null) {
  if (value === null || !Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  return `${value > 0 ? '+' : ''}${numberFmt.format(value)}`
}

export function RankingsView() {
  const searchParams = useSearchParams()
  const initialType = isValidAppType(searchParams.get('application_type'))
    ? (searchParams.get('application_type') as ApplicationType)
    : 'permanent_residence'

  const [applicationType, setApplicationType] =
    useState<ApplicationType>(initialType)
  const [retryToken, setRetryToken] = useState(0)
  const requestKey = `${applicationType}:${retryToken}`
  const [fetchState, setFetchState] = useState<{
    key: string
    data: BackendRankingsResponse | null
    error: string | null
  } | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('backlogMonths')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  useEffect(() => {
    const controller = new AbortController()

    fetch(
      `/api/rankings?application_type=${encodeURIComponent(applicationType)}`,
      { signal: controller.signal }
    )
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Rankings request failed (${res.status})`)
        }
        return (await res.json()) as BackendRankingsResponse
      })
      .then((json) => {
        setFetchState({ key: requestKey, data: json, error: null })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setFetchState({
          key: requestKey,
          data: null,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to load regional bureau rankings.',
        })
      })

    return () => controller.abort()
  }, [applicationType, requestKey])

  const loading = fetchState?.key !== requestKey
  const data = loading ? null : (fetchState?.data ?? null)
  const error = loading ? null : (fetchState?.error ?? null)

  const bureauRows = useMemo(() => {
    const raw =
      data?.bureaus ?? data?.rankings ?? data?.offices ?? data?.items ?? []
    return raw.map(normalizeRow).filter((row) => row.location !== 'total')
  }, [data])

  const fastest = useMemo(() => {
    if (data?.fastest) return normalizeRow(data.fastest)
    const ranked = bureauRows.filter((row) => row.backlogMonths !== null)
    if (ranked.length === 0) return null
    return [...ranked].sort(
      (a, b) => (a.backlogMonths ?? Infinity) - (b.backlogMonths ?? Infinity)
    )[0]
  }, [data, bureauRows])

  const slowest = useMemo(() => {
    if (data?.slowest) return normalizeRow(data.slowest)
    const ranked = bureauRows.filter((row) => row.backlogMonths !== null)
    if (ranked.length === 0) return null
    return [...ranked].sort(
      (a, b) => (b.backlogMonths ?? -1) - (a.backlogMonths ?? -1)
    )[0]
  }, [data, bureauRows])

  const sortedRows = useMemo(() => {
    const list = [...bureauRows]
    list.sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'label') {
        return a.label.localeCompare(b.label) * dir
      }
      const fallback = sortDir === 'asc' ? Infinity : -Infinity
      const aVal = a[sortKey] ?? fallback
      const bVal = b[sortKey] ?? fallback
      return (aVal - bVal) * dir
    })
    return list
  }, [bureauRows, sortKey, sortDir])

  const handleSort = (nextKey: SortKey) => {
    if (sortKey === nextKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(nextKey)
      setSortDir(
        nextKey === 'backlogMonths' || nextKey === 'label' ? 'asc' : 'desc'
      )
    }
  }

  const activeTypeLabel =
    applicationTypeOptions.find((opt) => opt.value === applicationType)
      ?.label ?? applicationType
  const reportingMonth = data?.reporting_month ?? data?.latest_month

  return (
    <div className="data-page-stack" data-testid="rankings-view">
      <section className="workspace-panel data-hero-panel">
        <p className="data-eyebrow">Regional Immigration Bureau Leaderboard</p>
        <h1 className="data-page-title">
          Fastest &amp; Slowest Japan Immigration Bureaus
        </h1>
        <p className="data-page-lead">
          Live backlog-to-throughput ratio across all 11 regional immigration
          bureaus and district offices — comparing queue depth in months,
          month-over-month backlog delta, latest monthly filings, and 12-month
          approval rate.
          {reportingMonth ? ` Reporting month: ${reportingMonth}.` : ''}
        </p>

        <div
          className="filter-pill-bar"
          role="group"
          aria-label="Select application type"
        >
          {applicationTypeOptions.map((option) => {
            const active = applicationType === option.value
            return (
              <button
                key={option.value}
                type="button"
                className="filter-pill"
                aria-pressed={active}
                data-active={active ? 'true' : 'false'}
                data-testid={`rankings-type-${option.value}`}
                onClick={() => setApplicationType(option.value)}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </section>

      {loading && (
        <section
          className="workspace-panel data-status-panel"
          role="status"
          data-testid="rankings-loading"
        >
          <p className="chart-state-title">
            Loading {activeTypeLabel.toLowerCase()} bureau rankings…
          </p>
          <p className="chart-state-description">
            Ranking regional immigration bureaus by backlog months and 12-month
            throughput.
          </p>
        </section>
      )}

      {!loading && error && (
        <section
          className="workspace-panel data-status-panel"
          role="alert"
          data-testid="rankings-error"
        >
          <p className="chart-state-title">Couldn’t load bureau rankings</p>
          <p className="chart-state-description">{error}</p>
          <button
            type="button"
            className="text-action"
            onClick={() => setRetryToken((count) => count + 1)}
          >
            Retry rankings
          </button>
        </section>
      )}

      {!loading && !error && bureauRows.length === 0 && (
        <section
          className="workspace-panel data-status-panel"
          data-testid="rankings-empty"
        >
          <p className="chart-state-title">
            No regional bureau rankings available for {activeTypeLabel}
          </p>
          <p className="chart-state-description">
            Try switching to Permanent residence, Extension, or Status change.
          </p>
        </section>
      )}

      {!loading && !error && bureauRows.length > 0 && (
        <>
          {(fastest || slowest) && (
            <section
              className="spotlight-grid"
              aria-label="Fastest and slowest bureau spotlight"
              data-testid="rankings-spotlight"
            >
              {fastest && (
                <article className="workspace-panel kpi-card">
                  <span className="kpi-label">Fastest bureau queue</span>
                  <strong
                    className="kpi-value kpi-value-favorable"
                    data-testid="fastest-bureau"
                  >
                    {fastest.label}
                    {fastest.backlogMonths !== null
                      ? ` · ${fastest.backlogMonths.toFixed(1)} mo`
                      : ''}
                  </strong>
                  <span className="kpi-note">
                    {fastest.approvalRate !== null
                      ? `12m approval rate ${fastest.approvalRate.toFixed(1)}%`
                      : 'Lowest backlog-to-throughput ratio'}
                  </span>
                </article>
              )}
              {slowest && (
                <article className="workspace-panel kpi-card">
                  <span className="kpi-label">Slowest bureau queue</span>
                  <strong
                    className="kpi-value kpi-value-unfavorable"
                    data-testid="slowest-bureau"
                  >
                    {slowest.label}
                    {slowest.backlogMonths !== null
                      ? ` · ${slowest.backlogMonths.toFixed(1)} mo`
                      : ''}
                  </strong>
                  <span className="kpi-note">
                    {fastest?.backlogMonths &&
                    slowest.backlogMonths &&
                    fastest.backlogMonths > 0
                      ? `${(slowest.backlogMonths / fastest.backlogMonths).toFixed(1)}× slower than ${fastest.label}`
                      : 'Longest backlog-to-throughput ratio'}
                  </span>
                </article>
              )}
            </section>
          )}

          <section
            className="workspace-panel"
            aria-labelledby="rankings-table-heading"
          >
            <div className="panel-heading">
              <h2 id="rankings-table-heading">
                Regional bureau leaderboard — {activeTypeLabel}
              </h2>
              <p className="chart-description">
                Backlog months equals current pending queue divided by 12-month
                average monthly completions. Click any column header to sort.
              </p>
            </div>

            <div className="data-table-wrap">
              <table className="data-table" data-testid="rankings-table">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => handleSort('label')}
                      >
                        Bureau
                        {sortKey === 'label'
                          ? sortDir === 'asc'
                            ? ' ↑'
                            : ' ↓'
                          : ''}
                      </button>
                    </th>
                    <th scope="col">
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => handleSort('backlogMonths')}
                      >
                        Backlog Months
                        {sortKey === 'backlogMonths'
                          ? sortDir === 'asc'
                            ? ' ↑'
                            : ' ↓'
                          : ''}
                      </button>
                    </th>
                    <th scope="col">
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => handleSort('momBacklogDelta')}
                      >
                        MoM Backlog Delta
                        {sortKey === 'momBacklogDelta'
                          ? sortDir === 'asc'
                            ? ' ↑'
                            : ' ↓'
                          : ''}
                      </button>
                    </th>
                    <th scope="col">
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => handleSort('latestFilings')}
                      >
                        Latest Filings
                        {sortKey === 'latestFilings'
                          ? sortDir === 'asc'
                            ? ' ↑'
                            : ' ↓'
                          : ''}
                      </button>
                    </th>
                    <th scope="col">
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => handleSort('approvalRate')}
                      >
                        12m Approval Rate
                        {sortKey === 'approvalRate'
                          ? sortDir === 'asc'
                            ? ' ↑'
                            : ' ↓'
                          : ''}
                      </button>
                    </th>
                    <th scope="col">Explore</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedRows.map((row, idx) => {
                    const deltaTone =
                      row.momBacklogDelta === null || row.momBacklogDelta === 0
                        ? 'neutral'
                        : row.momBacklogDelta > 0
                          ? 'unfavorable'
                          : 'favorable'
                    return (
                      <tr key={row.location}>
                        <td className="numeric-cell">{row.rank ?? idx + 1}</td>
                        <th scope="row">
                          <Link
                            href={`/offices/${row.location}/${officeSlugForType(applicationType)}`}
                            prefetch={false}
                            className="table-entity-link"
                          >
                            {row.label}
                          </Link>
                        </th>
                        <td className="numeric-cell">
                          {row.backlogMonths !== null
                            ? `${row.backlogMonths.toFixed(1)} mo`
                            : '—'}
                        </td>
                        <td className="numeric-cell" data-tone={deltaTone}>
                          {formatSignedNumber(row.momBacklogDelta)}
                        </td>
                        <td className="numeric-cell">
                          {row.latestFilings !== null
                            ? numberFmt.format(row.latestFilings)
                            : '—'}
                        </td>
                        <td className="numeric-cell">
                          {row.approvalRate !== null
                            ? `${row.approvalRate.toFixed(1)}%`
                            : '—'}
                        </td>
                        <td className="table-actions-cell">
                          <Link
                            href={`/?location=${encodeURIComponent(row.location)}&application_type=${encodeURIComponent(applicationType)}`}
                            className="table-action-link"
                          >
                            Forecast →
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
