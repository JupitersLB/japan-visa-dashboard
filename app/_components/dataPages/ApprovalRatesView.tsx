'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { applicationTypeOptions, locationOptions } from '@/utils/options'
import {
  normalizeRatePercent,
  type BackendApprovalRateRow,
  type BackendApprovalRatesResponse,
} from '@/utils/backendApi'
import type { ApplicationType } from '@/utils/types'

type SortKey =
  | 'approvalRate'
  | 'approved'
  | 'notApproved'
  | 'totalDecided'
  | 'latestRate'
  | 'label'

type NormalizedBureauRow = {
  location: string
  label: string
  approved: number
  notApproved: number
  otherProcessed: number
  totalDecided: number
  approvalRate: number | null
  latestRate: number | null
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
  locationOptions.find((option) => option.value === location)?.label ||
  location

const normalizeBureauRow = (
  row: BackendApprovalRateRow
): NormalizedBureauRow => {
  const approved =
    typeof row.approved_12m === 'number'
      ? row.approved_12m
      : typeof row.approved === 'number'
        ? row.approved
        : 0
  const notApproved =
    typeof row.not_approved_12m === 'number'
      ? row.not_approved_12m
      : typeof row.not_approved === 'number'
        ? row.not_approved
        : 0
  const otherProcessed =
    typeof row.other_processed_12m === 'number'
      ? row.other_processed_12m
      : typeof row.other_processed === 'number'
        ? row.other_processed
        : 0
  const totalDecided =
    typeof row.total_decided === 'number'
      ? row.total_decided
      : approved + notApproved
  const computedRate = totalDecided > 0 ? (approved / totalDecided) * 100 : null
  const approvalRate =
    normalizeRatePercent(row.approval_rate_12m ?? row.approval_rate) ??
    computedRate
  const latestMonthlyPoint =
    Array.isArray(row.monthly) && row.monthly.length > 0
      ? row.monthly[row.monthly.length - 1]
      : undefined
  const latestRate = normalizeRatePercent(
    row.latest_month_approval_rate ?? latestMonthlyPoint?.approval_rate
  )

  return {
    location: row.location,
    label: labelForLocation(row.location, row.label),
    approved,
    notApproved,
    otherProcessed,
    totalDecided,
    approvalRate,
    latestRate,
  }
}

const isValidAppType = (value: string | null): value is ApplicationType =>
  Boolean(value && applicationTypeOptions.some((opt) => opt.value === value))

export function ApprovalRatesView() {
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
    data: BackendApprovalRatesResponse | null
    error: string | null
  } | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('approvalRate')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  useEffect(() => {
    const controller = new AbortController()

    fetch(
      `/api/approval-rates?application_type=${encodeURIComponent(applicationType)}`,
      { signal: controller.signal }
    )
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Approval rates request failed (${res.status})`)
        }
        return (await res.json()) as BackendApprovalRatesResponse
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
              : 'Unable to load approval rate statistics.',
        })
      })

    return () => controller.abort()
  }, [applicationType, requestKey])

  const loading = fetchState?.key !== requestKey
  const data = loading ? null : (fetchState?.data ?? null)
  const error = loading ? null : (fetchState?.error ?? null)

  const rawRows = useMemo(
    () => data?.bureaus ?? data?.offices ?? data?.items ?? [],
    [data]
  )

  const bureauRows = useMemo(
    () =>
      rawRows.map(normalizeBureauRow).filter((row) => row.location !== 'total'),
    [rawRows]
  )

  const nationalRow = useMemo(() => {
    if (
      typeof data?.national_rate_12m === 'number' ||
      typeof data?.national_approved_12m === 'number'
    ) {
      const approved = data.national_approved_12m ?? 0
      const notApproved = data.national_not_approved_12m ?? 0
      const otherProcessed = data.national_other_processed_12m ?? 0
      const totalDecided = approved + notApproved
      return {
        location: 'total',
        label: 'National Total',
        approved,
        notApproved,
        otherProcessed,
        totalDecided,
        approvalRate:
          normalizeRatePercent(data.national_rate_12m) ??
          (totalDecided > 0 ? (approved / totalDecided) * 100 : null),
        latestRate: null,
      }
    }
    if (data?.national) return normalizeBureauRow(data.national)
    if (data?.total) return normalizeBureauRow(data.total)
    const fromList = rawRows.find((r) => r.location === 'total')
    if (fromList) return normalizeBureauRow(fromList)
    if (bureauRows.length === 0) return null
    const approved = bureauRows.reduce((acc, r) => acc + r.approved, 0)
    const notApproved = bureauRows.reduce((acc, r) => acc + r.notApproved, 0)
    const totalDecided = approved + notApproved
    return {
      location: 'total',
      label: 'National Total',
      approved,
      notApproved,
      otherProcessed: bureauRows.reduce((acc, r) => acc + r.otherProcessed, 0),
      totalDecided,
      approvalRate: totalDecided > 0 ? (approved / totalDecided) * 100 : null,
      latestRate: null,
    }
  }, [data, rawRows, bureauRows])

  const sortedBureaus = useMemo(() => {
    const list = [...bureauRows]
    list.sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'label') {
        return a.label.localeCompare(b.label) * dir
      }
      const aVal = a[sortKey] ?? -1
      const bVal = b[sortKey] ?? -1
      return (aVal - bVal) * dir
    })
    return list
  }, [bureauRows, sortKey, sortDir])

  const rateStats = useMemo(() => {
    const withRates = bureauRows.filter((row) => row.approvalRate !== null)
    if (withRates.length === 0) return null
    const sorted = [...withRates].sort(
      (a, b) => (b.approvalRate ?? 0) - (a.approvalRate ?? 0)
    )
    const highest = sorted[0]
    const lowest = sorted[sorted.length - 1]
    const spread =
      highest.approvalRate !== null && lowest.approvalRate !== null
        ? highest.approvalRate - lowest.approvalRate
        : null
    return { highest, lowest, spread }
  }, [bureauRows])

  const monthlyTrend = useMemo(() => {
    const list = data?.monthly ?? data?.monthly_trend ?? data?.trend ?? []
    return list
      .filter((point) => point && typeof point.month === 'string')
      .map((point) => ({
        month: point.month,
        approved: point.approved ?? 0,
        notApproved: point.not_approved ?? 0,
        rate:
          normalizeRatePercent(point.approval_rate) ??
          ((point.approved ?? 0) + (point.not_approved ?? 0) > 0
            ? ((point.approved ?? 0) /
                ((point.approved ?? 0) + (point.not_approved ?? 0))) *
              100
            : null),
      }))
  }, [data])

  const handleSort = (nextKey: SortKey) => {
    if (sortKey === nextKey) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortKey(nextKey)
      setSortDir(nextKey === 'label' ? 'asc' : 'desc')
    }
  }

  const activeTypeLabel =
    applicationTypeOptions.find((opt) => opt.value === applicationType)
      ?.label ?? applicationType
  const reportingMonth = data?.latest_month ?? data?.reporting_month
  const windowMonths = data?.window_months ?? 12

  return (
    <div className="data-page-stack" data-testid="approval-rates-view">
      <section className="workspace-panel data-hero-panel">
        <p className="data-eyebrow">
          Official e-Stat Approval &amp; Denial Data
        </p>
        <h1 className="data-page-title">
          Japan Visa Approval Rates by Regional Bureau
        </h1>
        <p className="data-page-lead">
          Trailing {windowMonths}-month approval ratio —{' '}
          <code>approved / (approved + not approved)</code> — computed directly
          from official Immigration Services Agency monthly statistics (e-Stat{' '}
          <code>0003449073</code>).
          {reportingMonth ? ` Latest reporting month: ${reportingMonth}.` : ''}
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
                data-testid={`approval-type-${option.value}`}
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
          data-testid="approval-rates-loading"
        >
          <p className="chart-state-title">
            Loading {activeTypeLabel.toLowerCase()} approval rates…
          </p>
          <p className="chart-state-description">
            Fetching the latest 12-month approved and denied counts across all
            regional immigration bureaus.
          </p>
        </section>
      )}

      {!loading && error && (
        <section
          className="workspace-panel data-status-panel"
          role="alert"
          data-testid="approval-rates-error"
        >
          <p className="chart-state-title">Couldn’t load approval rates</p>
          <p className="chart-state-description">{error}</p>
          <button
            type="button"
            className="text-action"
            onClick={() => setRetryToken((count) => count + 1)}
          >
            Retry approval rates
          </button>
        </section>
      )}

      {!loading && !error && bureauRows.length === 0 && (
        <section
          className="workspace-panel data-status-panel"
          data-testid="approval-rates-empty"
        >
          <p className="chart-state-title">
            No decided cases recorded for {activeTypeLabel}
          </p>
          <p className="chart-state-description">
            Try switching to Permanent residence, Extension, or Status change to
            compare regional approval rates.
          </p>
        </section>
      )}

      {!loading && !error && bureauRows.length > 0 && (
        <>
          <section
            className="kpi-grid"
            aria-label="Approval rate highlights"
            data-testid="approval-rates-kpis"
          >
            <article className="workspace-panel kpi-card">
              <span className="kpi-label">
                National {windowMonths}m approval rate
              </span>
              <strong
                className="kpi-value"
                data-testid="national-approval-rate"
              >
                {nationalRow?.approvalRate !== null &&
                nationalRow?.approvalRate !== undefined
                  ? `${nationalRow.approvalRate.toFixed(1)}%`
                  : '—'}
              </strong>
              <span className="kpi-note">
                {nationalRow
                  ? `${numberFmt.format(nationalRow.approved)} approved · ${numberFmt.format(nationalRow.notApproved)} denied`
                  : activeTypeLabel}
              </span>
            </article>

            {rateStats && (
              <>
                <article className="workspace-panel kpi-card">
                  <span className="kpi-label">Highest bureau approval</span>
                  <strong className="kpi-value kpi-value-favorable">
                    {rateStats.highest.label}{' '}
                    {rateStats.highest.approvalRate?.toFixed(1)}%
                  </strong>
                  <span className="kpi-note">
                    {numberFmt.format(rateStats.highest.totalDecided)} decided
                    cases ({windowMonths}m)
                  </span>
                </article>

                <article className="workspace-panel kpi-card">
                  <span className="kpi-label">Lowest bureau approval</span>
                  <strong className="kpi-value kpi-value-unfavorable">
                    {rateStats.lowest.label}{' '}
                    {rateStats.lowest.approvalRate?.toFixed(1)}%
                  </strong>
                  <span className="kpi-note">
                    {rateStats.spread !== null
                      ? `${rateStats.spread.toFixed(1)} percentage-point spread vs ${rateStats.highest.label}`
                      : `${numberFmt.format(rateStats.lowest.totalDecided)} decided cases`}
                  </span>
                </article>
              </>
            )}
          </section>

          <section
            className="workspace-panel"
            aria-labelledby="bureau-approval-bars-heading"
          >
            <div className="panel-heading">
              <h2 id="bureau-approval-bars-heading">
                Regional bureau comparison — {activeTypeLabel}
              </h2>
              <p className="chart-description">
                Click any column header to sort. Excludes withdrawn/other
                closures from the approval denominator so rates match official
                decided-case ratios.
              </p>
            </div>

            <div className="data-table-wrap">
              <table className="data-table" data-testid="approval-rates-table">
                <thead>
                  <tr>
                    <th scope="col">
                      <button
                        type="button"
                        className="sort-header-btn"
                        onClick={() => handleSort('label')}
                      >
                        Regional Bureau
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
                        onClick={() => handleSort('approvalRate')}
                      >
                        {windowMonths}m Approval Rate
                        {sortKey === 'approvalRate'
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
                        onClick={() => handleSort('approved')}
                      >
                        Approved
                        {sortKey === 'approved'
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
                        onClick={() => handleSort('notApproved')}
                      >
                        Not Approved
                        {sortKey === 'notApproved'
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
                        onClick={() => handleSort('latestRate')}
                      >
                        Latest Month
                        {sortKey === 'latestRate'
                          ? sortDir === 'asc'
                            ? ' ↑'
                            : ' ↓'
                          : ''}
                      </button>
                    </th>
                    <th scope="col">Forecast</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedBureaus.map((row) => {
                    const rate = row.approvalRate
                    const barWidth =
                      rate !== null ? Math.min(Math.max(rate, 0), 100) : 0
                    const tone =
                      rate === null
                        ? 'neutral'
                        : rate >= 68
                          ? 'favorable'
                          : rate < 52
                            ? 'unfavorable'
                            : 'neutral'
                    return (
                      <tr key={row.location}>
                        <th scope="row">
                          <Link
                            href={`/offices/${row.location}/${officeSlugForType(applicationType)}`}
                            prefetch={false}
                            className="table-entity-link"
                          >
                            {row.label}
                          </Link>
                        </th>
                        <td>
                          <div className="rate-bar-cell">
                            <span className="rate-bar-value" data-tone={tone}>
                              {rate !== null ? `${rate.toFixed(1)}%` : '—'}
                            </span>
                            <div className="rate-bar-track" aria-hidden="true">
                              <div
                                className="rate-bar-fill"
                                data-tone={tone}
                                style={{ width: `${barWidth}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="numeric-cell">
                          {numberFmt.format(row.approved)}
                        </td>
                        <td className="numeric-cell">
                          {numberFmt.format(row.notApproved)}
                        </td>
                        <td className="numeric-cell">
                          {row.latestRate !== null
                            ? `${row.latestRate.toFixed(1)}%`
                            : '—'}
                        </td>
                        <td>
                          <Link
                            href={`/?location=${encodeURIComponent(row.location)}&application_type=${encodeURIComponent(applicationType)}`}
                            className="table-action-link"
                          >
                            View forecast →
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {monthlyTrend.length > 0 && (
            <section
              className="workspace-panel"
              aria-labelledby="monthly-approval-trend-heading"
            >
              <div className="panel-heading">
                <h2 id="monthly-approval-trend-heading">
                  Monthly approval trend — {activeTypeLabel}
                </h2>
                <p className="chart-description">
                  Month-by-month decided counts and approval rates over the
                  recent reporting window.
                </p>
              </div>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Month</th>
                      <th scope="col">Approval Rate</th>
                      <th scope="col">Approved</th>
                      <th scope="col">Not Approved</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyTrend.map((point) => (
                      <tr key={point.month}>
                        <th scope="row">{point.month}</th>
                        <td className="numeric-cell">
                          {point.rate !== null
                            ? `${point.rate.toFixed(1)}%`
                            : '—'}
                        </td>
                        <td className="numeric-cell">
                          {numberFmt.format(point.approved)}
                        </td>
                        <td className="numeric-cell">
                          {numberFmt.format(point.notApproved)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
