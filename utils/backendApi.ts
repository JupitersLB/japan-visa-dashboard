import { DateTime } from 'luxon'
import type { OfficeActivityMonth, PredictedData } from './types'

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

export type BackendPredictionResponse = {
  filters: {
    location: string
    application_type: string
    submitted_from: string
    stats_from: string
    stats_to: string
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
}

const toDateTime = (month: string | null): DateTime | null => {
  if (!month) return null
  const projected = DateTime.fromFormat(month, 'yyyy-MM')
  if (projected.isValid) return projected

  // The API uses an English chart label when the backlog reached zero in observed data.
  const observed = DateTime.fromFormat(month, 'MMM yyyy', { locale: 'en' })
  return observed.isValid ? observed : null
}

export const mapPredictionResponse = (
  response: BackendPredictionResponse
): PredictedData => {
  const trends = response.office_trends
  const previous = trends?.previous_forecast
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
  }
}
