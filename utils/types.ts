import { DateTime } from 'luxon'

export type ApplicationLocation =
  | 'chubu_airport'
  | 'fukuoka'
  | 'haneda_airport'
  | 'hiroshima'
  | 'kansai_airport'
  | 'kobe'
  | 'nagoya'
  | 'narita_airport'
  | 'naha'
  | 'osaka'
  | 'sapporo'
  | 'sendai'
  | 'takamatsu'
  | 'tokyo'
  | 'total'
  | 'yokohama'

export type ApplicationType =
  | 'activities_outside_scope'
  | 'extension'
  | 'permanent_residence'
  | 're_entry'
  | 'residence_status_acquisition'
  | 'status_change'

export type SubmissionTiming = 'early' | 'mid' | 'late'

export type SelectOption<T> = { value: T; label: string }

export type PredictionFormData = {
  location: SelectOption<ApplicationLocation>
  application_type: SelectOption<ApplicationType>
  date: DateTime | null
  submission_timing?: SubmissionTiming
}

export interface IBurnDownHash {
  month: string
  remainingActual: number | null
  remainingAveragePredictedBurn: number | null
  remainingWeightedPredictedBurn: number | null
  [key: string]: string | number | null // Arbitrary for echarts
}

export type RegimeVolatilityAlert = {
  active: boolean
  severity?: string
  code?: string
  title?: string
  message?: string
  surgeRatio?: number | null
  latestMonth?: string | null
}

export type BurnDownBandPoint = {
  month: string
  remainingActual: number | null
  remainingP20: number | null
  remainingP50: number | null
  remainingP80: number | null
}

export type ForecastV2 = {
  model: string
  submissionTiming: SubmissionTiming
  p20Month: DateTime | null
  p50Month: DateTime | null
  p80Month: DateTime | null
  p20MonthsFromSubmission: number | null
  p50MonthsFromSubmission: number | null
  p80MonthsFromSubmission: number | null
  monthlyRateP20: number | null
  monthlyRateP50: number | null
  monthlyRateP80: number | null
  elasticity: number | null
  regimeVolatilityAlert: RegimeVolatilityAlert | null
  burnDownBands: BurnDownBandPoint[]
}

export type ApprovalStats = {
  windowMonths: number
  approved: number
  notApproved: number
  otherProcessed: number
  approvalRate: number | null
  latestMonth: string | null
  latestMonthApprovalRate: number | null
}

export interface PredictedData {
  burnDownData: IBurnDownHash[]
  predictedZeroMonthAverage: DateTime | null
  predictedZeroMonthWeighted: DateTime | null
  monthlyAverage: number
  monthlyWeighted: number
  officeTrends?: OfficeTrends
  forecastV2?: ForecastV2
  approvalStats?: ApprovalStats
}

export type OfficeActivityMonth = {
  month: string
  received: number | null
  processed: number | null
}

export type OfficeTrends = {
  reportingMonth: string
  months: OfficeActivityMonth[]
  priorReceivedRecord: number | null
  priorReceivedMonths: number
  seasonalReceived: { min: number; max: number; count: number } | null
  previousForecast: {
    reportingMonth: string
    predictedZeroMonthAverage: DateTime | null
    predictedZeroMonthWeighted: DateTime | null
  } | null
}
