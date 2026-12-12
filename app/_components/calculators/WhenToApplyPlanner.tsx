'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { DateTime } from 'luxon'
import { locationOptions } from '@/utils/options'
import {
  mapPredictionResponse,
  type BackendPredictionResponse,
} from '@/utils/backendApi'
import type { ApplicationLocation } from '@/utils/types'
import {
  calculateFilingPlan,
  type ReversePlannerApplicationType,
} from './whenToApplyMath'

const regionalLocations = locationOptions.filter(
  (opt) => !opt.value.endsWith('_airport')
)

const plannerTypes: {
  value: ReversePlannerApplicationType
  label: string
  defaultMonths: number
}[] = [
  {
    value: 'extension',
    label: 'Extension of Period of Stay',
    defaultMonths: 2.0,
  },
  {
    value: 'status_change',
    label: 'Change of Status of Residence',
    defaultMonths: 2.5,
  },
  {
    value: 'permanent_residence',
    label: 'Permanent Residence (PR)',
    defaultMonths: 18.0,
  },
]

function formatDisplayDate(iso: string | null) {
  if (!iso) return '—'
  const dt = DateTime.fromISO(iso, { zone: 'Asia/Tokyo' })
  return dt.isValid ? dt.toFormat('MMMM d, yyyy') : iso
}

function defaultExpiryDateIso() {
  return DateTime.now().setZone('Asia/Tokyo').plus({ months: 6 }).toISODate()!
}

export function WhenToApplyPlanner() {
  const [location, setLocation] = useState<ApplicationLocation>('tokyo')
  const [applicationType, setApplicationType] =
    useState<ReversePlannerApplicationType>('extension')
  const [targetDate, setTargetDate] = useState<string>(defaultExpiryDateIso)
  const [manualMonths, setManualMonths] = useState<number>(2.0)
  const [manualOverride, setManualOverride] = useState(false)
  const requestKey = `${location}:${applicationType}`
  const [forecastState, setForecastState] = useState<{
    key: string
    liveP80Months: number | null
    liveP50Months: number | null
    status: 'loaded' | 'fallback'
  } | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    fetch(
      `/api/predictions?location=${encodeURIComponent(location)}&application_type=${encodeURIComponent(applicationType)}`,
      { signal: controller.signal }
    )
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return (await res.json()) as BackendPredictionResponse
      })
      .then((raw) => {
        const mapped = mapPredictionResponse(raw)
        const v2P80 = mapped.forecastV2?.p80MonthsFromSubmission ?? null
        const v2P50 = mapped.forecastV2?.p50MonthsFromSubmission ?? null

        let derivedMonths = v2P80
        if (derivedMonths === null) {
          const submitted = DateTime.fromISO(
            raw.filters?.submitted_from ?? '',
            {
              zone: 'Asia/Tokyo',
            }
          )
          const latestZero =
            mapped.predictedZeroMonthAverage ??
            mapped.predictedZeroMonthWeighted
          if (submitted.isValid && latestZero?.isValid) {
            const diff = latestZero.diff(submitted, 'months').months
            if (Number.isFinite(diff) && diff > 0) {
              derivedMonths = Math.round(diff * 10) / 10
            }
          }
        }

        setForecastState({
          key: requestKey,
          liveP80Months:
            derivedMonths !== null
              ? Math.max(0.5, Math.min(48, derivedMonths))
              : null,
          liveP50Months: v2P50,
          status: derivedMonths !== null ? 'loaded' : 'fallback',
        })
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setForecastState({
          key: requestKey,
          liveP80Months: null,
          liveP50Months: null,
          status: 'fallback',
        })
      })

    return () => controller.abort()
  }, [location, applicationType, requestKey])

  const activeForecast =
    forecastState?.key === requestKey ? forecastState : null
  const forecastStatus = activeForecast ? activeForecast.status : 'loading'
  const liveP80Months = activeForecast?.liveP80Months ?? null
  const liveP50Months = activeForecast?.liveP50Months ?? null
  const presetDefaultMonths =
    plannerTypes.find((item) => item.value === applicationType)
      ?.defaultMonths ?? 2.0
  const estimatedMonths = manualOverride
    ? manualMonths
    : (liveP80Months ?? presetDefaultMonths)

  const handleTypeChange = (nextType: ReversePlannerApplicationType) => {
    setApplicationType(nextType)
    setManualOverride(false)
    const preset = plannerTypes.find((item) => item.value === nextType)
    if (preset) {
      setManualMonths(preset.defaultMonths)
    }
  }

  const plan = useMemo(
    () =>
      calculateFilingPlan({
        applicationType,
        targetDateIso: targetDate,
        p80Months: estimatedMonths,
        p50Months: liveP50Months,
      }),
    [applicationType, targetDate, estimatedMonths, liveP50Months]
  )

  const selectedOfficeLabel =
    regionalLocations.find((opt) => opt.value === location)?.label ?? location

  return (
    <div className="data-page-stack" data-testid="when-to-apply-planner">
      <section className="workspace-panel data-hero-panel">
        <p className="data-eyebrow">Reverse Visa Filing Planner</p>
        <h1 className="data-page-title">
          When Should I Apply? — Japan Visa Reverse Planner
        </h1>
        <p className="data-page-lead">
          Enter your Residence Card expiry date (or target Permanent Residence
          decision date) to calculate your recommended safe filing window using
          conservative P80 processing estimates, Japan’s 3-month early filing
          rule, and the 2-month automatic grace period (
          <span lang="ja">特例期間</span>).
        </p>
      </section>

      <section
        className="workspace-panel planner-form-panel"
        aria-labelledby="planner-inputs-heading"
      >
        <h2 id="planner-inputs-heading" className="planner-section-title">
          1. Enter your visa timeline
        </h2>

        <div className="planner-grid">
          <div className="forecast-field">
            <label htmlFor="planner-office">Regional Immigration Bureau</label>
            <select
              id="planner-office"
              className="planner-select"
              data-testid="planner-office-select"
              value={location}
              onChange={(e) => {
                setManualOverride(false)
                setLocation(e.target.value as ApplicationLocation)
              }}
            >
              {regionalLocations.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="forecast-field">
            <label htmlFor="planner-app-type">Application Type</label>
            <select
              id="planner-app-type"
              className="planner-select"
              data-testid="planner-type-select"
              value={applicationType}
              onChange={(e) =>
                handleTypeChange(
                  e.target.value as ReversePlannerApplicationType
                )
              }
            >
              {plannerTypes.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="forecast-field">
            <label htmlFor="planner-expiry-date">
              {applicationType === 'permanent_residence'
                ? 'Current Residence Card Expiry (or Target Date)'
                : 'Residence Card Expiry Date'}
            </label>
            <input
              id="planner-expiry-date"
              type="date"
              className="planner-input"
              data-testid="planner-date-input"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>

          <div className="forecast-field">
            <label htmlFor="planner-months">
              Conservative Wait Estimate (months):{' '}
              <strong data-testid="planner-months-readout">
                {estimatedMonths.toFixed(1)} mo
              </strong>
            </label>
            <div className="planner-range-row">
              <input
                id="planner-months"
                type="range"
                min={0.5}
                max={36}
                step={0.5}
                className="planner-range"
                data-testid="planner-months-slider"
                value={estimatedMonths}
                onChange={(e) => {
                  setManualOverride(true)
                  setManualMonths(Number(e.target.value))
                }}
              />
              {manualOverride && liveP80Months !== null && (
                <button
                  type="button"
                  className="text-action planner-reset-btn"
                  onClick={() => {
                    setManualOverride(false)
                    setManualMonths(liveP80Months)
                  }}
                >
                  Use live P80 ({liveP80Months.toFixed(1)} mo)
                </button>
              )}
            </div>
            <p className="planner-field-hint">
              {forecastStatus === 'loading'
                ? `Checking live ${selectedOfficeLabel} forecast…`
                : liveP80Months !== null
                  ? `Synced with ${selectedOfficeLabel} P80 conservative forecast (${liveP80Months.toFixed(1)} months). Drag slider to test custom scenarios.`
                  : 'Adjust the slider to test conservative processing durations.'}
            </p>
          </div>
        </div>
      </section>

      {plan && (
        <section
          className="workspace-panel planner-result-panel"
          aria-labelledby="planner-result-heading"
          data-testid="planner-result"
        >
          <div className="planner-result-header">
            <span
              className="planner-risk-badge"
              data-risk={plan.riskLevel}
              data-testid="planner-risk-badge"
            >
              {plan.riskLevel === 'safe'
                ? 'Safe buffer'
                : plan.riskLevel === 'tight'
                  ? 'Tight — uses grace period / early action needed'
                  : 'High risk — action required'}
            </span>
            <h2 id="planner-result-heading" className="planner-result-headline">
              {plan.headline}
            </h2>
            <p className="planner-result-summary">{plan.summary}</p>
          </div>

          {plan.prNoExtensionWarning && (
            <aside
              className="pr-warning-callout"
              role="alert"
              data-testid="pr-no-extension-warning"
            >
              <h3>
                Important: A pending Permanent Residence (PR) application does
                NOT extend your existing visa
              </h3>
              <p>
                Unlike Extensions or Changes of Status, applying for Permanent
                Residence does <strong>not</strong> grant Japan’s 2-month
                automatic grace period (<span lang="ja">特例期間</span>). If
                your current Residence Card will expire before your PR decision
                arrives, you <strong>must</strong> file a separate Extension of
                Period of Stay before your expiry date to avoid overstaying.
              </p>
            </aside>
          )}

          <dl className="planner-dates-grid">
            {plan.earliestAllowedFilingDate && (
              <div className="planner-date-card">
                <dt>Earliest allowed filing (3-month rule)</dt>
                <dd data-testid="planner-earliest-date">
                  {formatDisplayDate(plan.earliestAllowedFilingDate)}
                </dd>
                <span className="kpi-note">
                  ISA accepts renewals &amp; changes up to 3 months before card
                  expiry
                </span>
              </div>
            )}

            <div className="planner-date-card planner-date-card-primary">
              <dt>Recommended filing window</dt>
              <dd data-testid="planner-recommended-window">
                {formatDisplayDate(plan.recommendedFilingStartDate)} –{' '}
                {formatDisplayDate(plan.recommendedFilingEndDate)}
              </dd>
              <span className="kpi-note">
                Calculated using {plan.p80Months.toFixed(1)}-month conservative
                wait
              </span>
            </div>

            {plan.gracePeriodEndDate && (
              <div className="planner-date-card">
                <dt>
                  Automatic grace period end (<span lang="ja">特例期間</span>)
                </dt>
                <dd data-testid="planner-grace-end">
                  {formatDisplayDate(plan.gracePeriodEndDate)}
                </dd>
                <span className="kpi-note">
                  2 months past expiry if filed on or before{' '}
                  {formatDisplayDate(plan.targetDate)}
                </span>
              </div>
            )}

            <div className="planner-date-card">
              <dt>Projected P80 clearance if filed on window start</dt>
              <dd data-testid="planner-projected-clearance">
                {formatDisplayDate(plan.projectedDecisionIfFiledAtStart)}
              </dd>
              <span className="kpi-note">
                Cohort estimate — individual screening times vary
              </span>
            </div>
          </dl>

          {plan.seasonalWarning && (
            <p className="planner-seasonal-note">{plan.seasonalWarning}</p>
          )}

          <div className="planner-cta-row">
            <Link
              href={`/?location=${encodeURIComponent(location)}&application_type=${encodeURIComponent(applicationType)}`}
              className="forecast-submit planner-cta-link"
            >
              Inspect live {selectedOfficeLabel} burn-down chart →
            </Link>
            <Link href="/rankings" className="pwa-offline-home-link">
              Compare all 11 regional bureaus
            </Link>
          </div>
        </section>
      )}
    </div>
  )
}
