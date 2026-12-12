import Link from 'next/link'
import type { DateTime } from 'luxon'
import type {
  ApplicationType,
  ApprovalStats,
  ForecastV2,
  SubmissionTiming,
} from '@/utils/types'

export function formatEstimate(
  averagePrediction?: DateTime | null,
  weightedPrediction?: DateTime | null
) {
  const validDates = [averagePrediction, weightedPrediction]
    .filter((date): date is DateTime => Boolean(date?.isValid))
    .sort((a, b) => a.toMillis() - b.toMillis())
  const months = new Set(validDates.map((date) => date.toFormat('MMMM yyyy')))
  return [...months].join(' - ')
}

export function formatV2Estimate(forecastV2?: ForecastV2 | null) {
  if (!forecastV2) return ''
  const endpoints = [forecastV2.p20Month, forecastV2.p80Month]
    .filter((date): date is DateTime => Boolean(date?.isValid))
    .sort((a, b) => a.toMillis() - b.toMillis())
  if (endpoints.length > 0) {
    const months = new Set(endpoints.map((date) => date.toFormat('MMMM yyyy')))
    return [...months].join(' - ')
  }
  if (forecastV2.p50Month?.isValid) {
    return forecastV2.p50Month.toFormat('MMMM yyyy')
  }
  return ''
}

const timingLabelMap: Record<SubmissionTiming, string> = {
  early: 'Early-month submission',
  mid: 'Mid-month submission',
  late: 'Late-month submission',
}

function formatMonthsDuration(months: number | null) {
  if (months === null || !Number.isFinite(months)) return null
  const rounded = Math.round(months * 10) / 10
  return `~${rounded} mo`
}

export function PredictionDisplay({
  estimate,
  fallback,
  reportingMonth,
  forecastV2,
  approvalStats,
  applicationTypeValue,
}: {
  estimate: string
  fallback: string
  reportingMonth?: string
  forecastV2?: ForecastV2
  approvalStats?: ApprovalStats
  applicationTypeValue?: ApplicationType
}) {
  const hasBands = Boolean(
    forecastV2 &&
      (forecastV2.p20Month || forecastV2.p50Month || forecastV2.p80Month)
  )
  const approvalRate = approvalStats?.approvalRate

  return (
    <div data-testid="prediction-estimation" className="estimate-card">
      <h2>
        {hasBands ? 'Estimated clearance (P20–P80)' : 'Estimated clearance'}
      </h2>
      <p
        data-testid="prediction-estimation-value"
        className={estimate ? 'estimate-value' : 'estimate-unavailable'}
      >
        {estimate || fallback}
      </p>
      {hasBands && forecastV2 && (
        <dl className="forecast-v2-bands" data-testid="forecast-v2-bands">
          <div className="forecast-v2-band" data-band="p20">
            <dt>Optimistic (P20)</dt>
            <dd>
              <span>
                {forecastV2.p20Month?.isValid
                  ? forecastV2.p20Month.toFormat('MMM yyyy')
                  : '—'}
              </span>
              {formatMonthsDuration(forecastV2.p20MonthsFromSubmission) && (
                <small>
                  {formatMonthsDuration(forecastV2.p20MonthsFromSubmission)}
                </small>
              )}
            </dd>
          </div>
          <div className="forecast-v2-band" data-band="p50">
            <dt>Expected (P50)</dt>
            <dd>
              <span>
                {forecastV2.p50Month?.isValid
                  ? forecastV2.p50Month.toFormat('MMM yyyy')
                  : '—'}
              </span>
              {formatMonthsDuration(forecastV2.p50MonthsFromSubmission) && (
                <small>
                  {formatMonthsDuration(forecastV2.p50MonthsFromSubmission)}
                </small>
              )}
            </dd>
          </div>
          <div className="forecast-v2-band" data-band="p80">
            <dt>Conservative (P80)</dt>
            <dd>
              <span>
                {forecastV2.p80Month?.isValid
                  ? forecastV2.p80Month.toFormat('MMM yyyy')
                  : '—'}
              </span>
              {formatMonthsDuration(forecastV2.p80MonthsFromSubmission) && (
                <small>
                  {formatMonthsDuration(forecastV2.p80MonthsFromSubmission)}
                </small>
              )}
            </dd>
          </div>
        </dl>
      )}
      {reportingMonth && (
        <p className="estimate-cutoff">
          Processing rates through {reportingMonth}
          {hasBands && forecastV2
            ? ` · ${timingLabelMap[forecastV2.submissionTiming]}`
            : ''}
        </p>
      )}
      {typeof approvalRate === 'number' && Number.isFinite(approvalRate) && (
        <div className="approval-rate-inline">
          <Link
            href={`/approval-rates?application_type=${encodeURIComponent(applicationTypeValue ?? 'permanent_residence')}`}
            className="approval-rate-pill"
            data-testid="approval-rate-pill"
          >
            <span className="approval-rate-pill-label">
              {approvalStats?.windowMonths ?? 12}m approval rate
            </span>
            <strong className="approval-rate-pill-value">
              {approvalRate.toFixed(1)}%
            </strong>
            <span className="approval-rate-pill-cta" aria-hidden="true">
              Compare bureaus →
            </span>
          </Link>
        </div>
      )}
    </div>
  )
}
