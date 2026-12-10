import { DateTime } from 'luxon'
import type { OfficeActivityMonth, OfficeTrends } from '@/utils/types'

export const activityNumber = new Intl.NumberFormat('en', {
  maximumFractionDigits: 2,
})

export function formatActivityCount(value: number | null) {
  return value === null ? 'Unavailable' : activityNumber.format(value)
}

export function activityChange(current: number, previous: number) {
  const difference = current - previous
  if (difference === 0) return 'No change'

  const direction = difference > 0 ? 'more' : 'fewer'
  // A small denominator can make a modest count change look dramatic.
  const percent = Math.round(Math.abs((difference / previous) * 100))
  return previous >= 10 && percent > 0
    ? `About ${percent}% ${direction}`
    : `${activityNumber.format(Math.abs(difference))} ${direction}`
}

function monthlyAverage(
  months: OfficeActivityMonth[],
  key: 'received' | 'processed'
) {
  if (months.length !== 3) return null
  let total = 0
  for (const month of months) {
    const value = month[key]
    if (value === null) return null
    total += value
  }
  return total / 3
}

export function officeActivity(trends: OfficeTrends) {
  const reportingMonth = DateTime.fromISO(trends.reportingMonth)
  const monthName = reportingMonth.toFormat('MMMM')
  const current = trends.months.at(-1)
  const received = current?.received ?? null
  const processed = current?.processed ?? null
  const priorMonth = trends.months.at(-2)
  const previous = priorMonth?.processed ?? null
  const previousReceived = priorMonth?.received ?? null
  const latestAverage = monthlyAverage(trends.months.slice(-3), 'processed')
  const priorAverage = monthlyAverage(trends.months.slice(-6, -3), 'processed')
  const recentIntake = monthlyAverage(trends.months.slice(-4, -1), 'received')
  const intakeSurge =
    recentIntake !== null &&
    recentIntake >= 10 &&
    received !== null &&
    received >= recentIntake * 2
  const priorHigh =
    trends.priorReceivedMonths >= 3 ? trends.priorReceivedRecord : null
  const seasonal =
    trends.seasonalReceived && trends.seasonalReceived.count >= 2
      ? trends.seasonalReceived
      : null
  const net =
    received !== null && processed !== null ? received - processed : null

  let intakeHeadline: string | undefined
  let surgeBaseline: number | null = null
  if (
    received !== null &&
    priorHigh !== null &&
    priorHigh > 0 &&
    received > priorHigh
  ) {
    intakeHeadline = `${monthName} intake hit a new high`
  } else if (
    received !== null &&
    priorHigh !== null &&
    priorHigh > 0 &&
    received === priorHigh
  ) {
    intakeHeadline = `${monthName} intake matched the previous high`
  } else if (intakeSurge) {
    intakeHeadline = `${monthName} intake was at least double the recent average`
    surgeBaseline = recentIntake
  } else if (received !== null && seasonal && received > seasonal.max) {
    intakeHeadline = `More applications arrived than in previous ${monthName}s`
  }

  const monthlyChange =
    processed !== null && previous !== null ? processed - previous : 0
  const paceChange =
    latestAverage !== null && priorAverage !== null
      ? latestAverage - priorAverage
      : 0
  const paceDiverged = monthlyChange * paceChange < 0
  const processingHeadline = monthlyChange
    ? `${monthlyChange > 0 ? 'More' : 'Fewer'} applications were processed in ${monthName}`
    : undefined

  const flowHeadline = net
    ? `More applications ${net > 0 ? 'arrived than were processed' : 'were processed than arrived'} in ${monthName}`
    : `${monthName} application activity`
  let summary: string | undefined
  if (processingHeadline && intakeHeadline) {
    summary = paceDiverged
      ? `${processingHeadline}, though the three-month pace ${paceChange > 0 ? 'rose' : 'fell'}.`
      : `${processingHeadline}.`
  } else if (paceDiverged || (intakeHeadline && paceChange)) {
    summary = `The three-month processing pace ${paceChange > 0 ? 'rose' : 'fell'}.`
  }

  return {
    reportingMonth,
    headline: intakeHeadline ?? processingHeadline ?? flowHeadline,
    summary,
    received,
    previousReceived,
    processed,
    previous,
    latestAverage,
    priorAverage,
    priorHigh,
    seasonal,
    net,
    surgeBaseline,
  }
}
