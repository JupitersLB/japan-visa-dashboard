import { DateTime } from 'luxon'
import type {
  ApprovalStats,
  BurnDownBandPoint,
  ForecastV2,
  OfficeActivityMonth,
  PredictedData,
  RegimeVolatilityAlert,
  SubmissionTiming,
} from './types'

export type LatestMetadataResponse = {
  latest_month: string
  latest_date: string
  row_count: number
}

type BackendBurnDownRow = {
  month: string
  remaining_actual: number | null
  remaining_average_predicted_burn: number | null
  remaining_weighted_predicted_burn: number | null
}

export type BackendRegimeVolatilityAlert = {
  active?: boolean
  severity?: string
  code?: string
  title?: string
  message?: string
  reason?: string
  surge_ratio?: number | null
  latest_month?: string | null
}

export type BackendBurnDownBandRow = {
  month: string
  remaining_actual?: number | null
  remaining_p20?: number | null
  remaining_p50?: number | null
  remaining_p80?: number | null
  p20?: number | null
  p50?: number | null
  p80?: number | null
}

export type BackendForecastV2 = {
  model: string
  submission_timing?: SubmissionTiming | string | null
  p20_month: string | null
  p50_month: string | null
  p80_month: string | null
  p20_months_from_submission?: number | null
  p50_months_from_submission?: number | null
  p80_months_from_submission?: number | null
  monthly_rate_p20?: number | null
  monthly_rate_p50?: number | null
  monthly_rate_p80?: number | null
  elasticity?: number | null
  regime_volatility_alert?: BackendRegimeVolatilityAlert | null
  burn_down_bands?: BackendBurnDownBandRow[] | null
}

export type BackendApprovalStats = {
  window_months?: number
  approved?: number
  not_approved?: number
  other_processed?: number
  approval_rate?: number | null
  latest_month?: string | null
  latest_month_approval_rate?: number | null
}

export type BackendPredictionResponse = {
  filters: {
    location: string
    application_type: string
    submitted_from: string
    stats_from: string
    stats_to: string
    submission_timing?: SubmissionTiming
  }
  burn_down_data: BackendBurnDownRow[]
  predicted_zero_month_average: string | null
  predicted_zero_month_weighted: string | null
  monthly_average: number
  monthly_weighted: number
  latest?: LatestMetadataResponse | null
  office_trends?: {
    reporting_month: string
    months: OfficeActivityMonth[]
    prior_received_record: number | null
    prior_received_months: number
    seasonal_received: { min: number; max: number; count: number } | null
    previous_forecast: {
      reporting_month: string
      predicted_zero_month_average: string | null
      predicted_zero_month_weighted: string | null
    } | null
  }
  forecast_v2?: BackendForecastV2 | null
  approval_stats?: BackendApprovalStats | null
}

export type BackendRankingRow = {
  rank?: number
  rank_fastest?: number | null
  location: string
  label?: string
  backlog_months?: number | null
  backlog_ratio_months?: number | null
  current_backlog?: number | null
  backlog?: number | null
  monthly_throughput_12m?: number | null
  mom_backlog_delta?: number | null
  backlog_delta_mom?: number | null
  mom_backlog_delta_pct?: number | null
  newly_accepted_latest?: number | null
  latest_filings?: number | null
  latest_received?: number | null
  latest_processed?: number | null
  monthly_average_processed?: number | null
  approval_rate_12m?: number | null
  approval_rate?: number | null
}

export type BackendRankingsResponse = {
  application_type?: string
  latest_month?: string | null
  reporting_month?: string | null
  window_months?: number
  national?: BackendRankingRow | null
  fastest?: BackendRankingRow | null
  slowest?: BackendRankingRow | null
  rankings?: BackendRankingRow[]
  bureaus?: BackendRankingRow[]
  offices?: BackendRankingRow[]
  items?: BackendRankingRow[]
}

export type BackendApprovalTrendPoint = {
  month: string
  approved?: number
  not_approved?: number
  other_processed?: number
  approval_rate?: number | null
}

export type BackendApprovalRateRow = {
  location: string
  label?: string
  approved?: number
  approved_12m?: number
  not_approved?: number
  not_approved_12m?: number
  other_processed?: number
  other_processed_12m?: number
  total_decided?: number
  approval_rate?: number | null
  approval_rate_12m?: number | null
  latest_month?: string | null
  latest_month_approval_rate?: number | null
  monthly?: BackendApprovalTrendPoint[]
}

export type BackendApprovalRatesResponse = {
  application_type?: string
  latest_month?: string | null
  reporting_month?: string | null
  window_months?: number
  national_rate_12m?: number | null
  national_approved_12m?: number
  national_not_approved_12m?: number
  national_other_processed_12m?: number
  national?: BackendApprovalRateRow | null
  total?: BackendApprovalRateRow | null
  bureaus?: BackendApprovalRateRow[]
  offices?: BackendApprovalRateRow[]
  items?: BackendApprovalRateRow[]
  monthly?: BackendApprovalTrendPoint[]
  monthly_trend?: BackendApprovalTrendPoint[]
  trend?: BackendApprovalTrendPoint[]
}

export type BackendCoeRow = {
  location: string
  label?: string
  latest_month?: string | null
  total_accepted?: number | null
  newly_accepted?: number | null
  total_processed?: number | null
  granted?: number | null
  approved?: number | null
  denied?: number | null
  not_approved?: number | null
  other_processed?: number | null
  pending_backlog?: number | null
  monthly_throughput?: number | null
  backlog_months?: number | null
  grant_rate?: number | null
  approval_rate?: number | null
  months_covered?: number | null
}

export type BackendCoeResponse = {
  available?: boolean
  status?: string
  message?: string
  note?: string
  source?:
    | string
    | {
        name?: string
        stats_data_id?: string | null
        updated_at?: string | null
      }
  latest_month?: string | null
  updated_at?: string | null
  bureaus?: BackendCoeRow[]
  offices?: BackendCoeRow[]
  items?: BackendCoeRow[]
  rows?: BackendCoeRow[]
}

export type BackendProcessingDayRow = {
  category?: string
  application_type?: string
  status_of_residence?: string
  status_label_en?: string
  status_label_ja?: string
  residence_status?: string
  visa_status?: string
  label?: string
  average_days?: number | null
  mean_days?: number | null
  days?: number | null
  sample_count?: number | null
  month?: string | null
}

export type BackendProcessingDaysPdfLink = {
  label: string
  url: string
  reporting_period?: string | null
}

export type BackendProcessingDaysResponse = {
  available?: boolean
  status?: string
  message?: string
  note?: string
  source?: string
  source_url?: string
  reporting_period?: string | null
  reporting_month?: string | null
  latest_month?: string | null
  updated_at?: string | null
  categories?: BackendProcessingDayRow[]
  pdf_links?: BackendProcessingDaysPdfLink[]
  items?: BackendProcessingDayRow[]
  records?: BackendProcessingDayRow[]
  rows?: BackendProcessingDayRow[]
}

export const toDateTime = (
  month: string | null | undefined
): DateTime | null => {
  if (!month) return null
  const projected = DateTime.fromFormat(month, 'yyyy-MM')
  if (projected.isValid) return projected

  // The API uses an English chart label when the backlog reached zero in observed data.
  const observed = DateTime.fromFormat(month, 'MMM yyyy', { locale: 'en' })
  return observed.isValid ? observed : null
}

export const normalizeSubmissionTiming = (
  value: string | null | undefined
): SubmissionTiming => {
  if (value === 'early' || value === 'late' || value === 'mid') {
    return value
  }
  return 'mid'
}

export const normalizeRatePercent = (
  value: number | null | undefined
): number | null => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return null
  }
  return value <= 1 ? value * 100 : value
}

const toFiniteNumberOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

const mapVolatilityAlert = (
  alert: BackendRegimeVolatilityAlert | null | undefined
): RegimeVolatilityAlert | null => {
  if (!alert || typeof alert !== 'object') return null
  return {
    active: Boolean(alert.active),
    severity: alert.severity,
    code: alert.code,
    title: alert.title,
    message: alert.message ?? alert.reason,
    surgeRatio: toFiniteNumberOrNull(alert.surge_ratio),
    latestMonth: alert.latest_month ?? null,
  }
}

const mapBurnDownBands = (
  rows: BackendBurnDownBandRow[] | null | undefined
): BurnDownBandPoint[] => {
  if (!Array.isArray(rows)) return []
  return rows
    .filter((row) => row && typeof row.month === 'string')
    .map((row) => ({
      month: row.month,
      remainingActual: toFiniteNumberOrNull(row.remaining_actual),
      remainingP20: toFiniteNumberOrNull(row.remaining_p20 ?? row.p20),
      remainingP50: toFiniteNumberOrNull(row.remaining_p50 ?? row.p50),
      remainingP80: toFiniteNumberOrNull(row.remaining_p80 ?? row.p80),
    }))
}

const mapForecastV2 = (
  v2: BackendForecastV2 | null | undefined
): ForecastV2 | undefined => {
  if (!v2 || typeof v2 !== 'object') return undefined
  return {
    model: v2.model || 'M7',
    submissionTiming: normalizeSubmissionTiming(v2.submission_timing),
    p20Month: toDateTime(v2.p20_month),
    p50Month: toDateTime(v2.p50_month),
    p80Month: toDateTime(v2.p80_month),
    p20MonthsFromSubmission: toFiniteNumberOrNull(
      v2.p20_months_from_submission
    ),
    p50MonthsFromSubmission: toFiniteNumberOrNull(
      v2.p50_months_from_submission
    ),
    p80MonthsFromSubmission: toFiniteNumberOrNull(
      v2.p80_months_from_submission
    ),
    monthlyRateP20: toFiniteNumberOrNull(v2.monthly_rate_p20),
    monthlyRateP50: toFiniteNumberOrNull(v2.monthly_rate_p50),
    monthlyRateP80: toFiniteNumberOrNull(v2.monthly_rate_p80),
    elasticity: toFiniteNumberOrNull(v2.elasticity),
    regimeVolatilityAlert: mapVolatilityAlert(v2.regime_volatility_alert),
    burnDownBands: mapBurnDownBands(v2.burn_down_bands),
  }
}

const mapApprovalStats = (
  stats: BackendApprovalStats | null | undefined
): ApprovalStats | undefined => {
  if (!stats || typeof stats !== 'object') return undefined
  return {
    windowMonths:
      typeof stats.window_months === 'number' &&
      Number.isFinite(stats.window_months)
        ? stats.window_months
        : 12,
    approved:
      typeof stats.approved === 'number' && Number.isFinite(stats.approved)
        ? stats.approved
        : 0,
    notApproved:
      typeof stats.not_approved === 'number' &&
      Number.isFinite(stats.not_approved)
        ? stats.not_approved
        : 0,
    otherProcessed:
      typeof stats.other_processed === 'number' &&
      Number.isFinite(stats.other_processed)
        ? stats.other_processed
        : 0,
    approvalRate: normalizeRatePercent(stats.approval_rate),
    latestMonth: stats.latest_month ?? null,
    latestMonthApprovalRate: normalizeRatePercent(
      stats.latest_month_approval_rate
    ),
  }
}

export const mapPredictionResponse = (
  response: BackendPredictionResponse
): PredictedData => {
  const trends = response.office_trends
  const previous = trends?.previous_forecast
  const forecastV2 = mapForecastV2(response.forecast_v2)
  const approvalStats = mapApprovalStats(response.approval_stats)
  return {
    burnDownData: response.burn_down_data.map((row) => ({
      month: row.month,
      remainingActual: row.remaining_actual,
      remainingAveragePredictedBurn: row.remaining_average_predicted_burn,
      remainingWeightedPredictedBurn: row.remaining_weighted_predicted_burn,
    })),
    predictedZeroMonthAverage: toDateTime(
      response.predicted_zero_month_average
    ),
    predictedZeroMonthWeighted: toDateTime(
      response.predicted_zero_month_weighted
    ),
    monthlyAverage: response.monthly_average,
    monthlyWeighted: response.monthly_weighted,
    ...(trends && {
      officeTrends: {
        reportingMonth: trends.reporting_month,
        months: trends.months,
        priorReceivedRecord: trends.prior_received_record,
        priorReceivedMonths: trends.prior_received_months,
        seasonalReceived: trends.seasonal_received,
        previousForecast: previous
          ? {
              reportingMonth: previous.reporting_month,
              predictedZeroMonthAverage: toDateTime(
                previous.predicted_zero_month_average
              ),
              predictedZeroMonthWeighted: toDateTime(
                previous.predicted_zero_month_weighted
              ),
            }
          : null,
      },
    }),
    ...(forecastV2 && { forecastV2 }),
    ...(approvalStats && { approvalStats }),
  }
}
