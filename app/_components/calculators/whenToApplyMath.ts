import { DateTime } from 'luxon'

export type ReversePlannerApplicationType =
  | 'extension'
  | 'status_change'
  | 'permanent_residence'

export type FilingRiskLevel = 'safe' | 'tight' | 'high_risk'

export type ReversePlanInput = {
  applicationType: ReversePlannerApplicationType
  targetDateIso: string // YYYY-MM-DD (Residence Card expiry or target decision date)
  p80Months: number
  p50Months?: number | null
  referenceDateIso?: string // YYYY-MM-DD (defaults to today in Asia/Tokyo)
}

export type ReversePlanResult = {
  valid: true
  applicationType: ReversePlannerApplicationType
  targetDate: string
  p80Months: number
  p50Months: number | null
  earliestAllowedFilingDate: string | null
  gracePeriodEndDate: string | null
  recommendedFilingStartDate: string
  recommendedFilingEndDate: string
  projectedDecisionIfFiledAtStart: string
  hasGracePeriod: boolean
  prNoExtensionWarning: boolean
  renewalLikelyNeededDuringPrWait: boolean
  riskLevel: FilingRiskLevel
  headline: string
  summary: string
  seasonalWarning: string | null
}

const DAYS_PER_MONTH = 30.4375

function addFractionalMonths(date: DateTime, months: number): DateTime {
  const days = Math.round(months * DAYS_PER_MONTH)
  return date.plus({ days })
}

function subtractFractionalMonths(date: DateTime, months: number): DateTime {
  const days = Math.round(months * DAYS_PER_MONTH)
  return date.minus({ days })
}

function getSeasonalWarning(
  applicationType: ReversePlannerApplicationType,
  start: DateTime,
  end: DateTime
): string | null {
  const monthsInWindow = new Set<number>()
  let cursor = start.startOf('month')
  const limit = end.startOf('month')
  let guard = 0
  while (cursor <= limit && guard < 12) {
    monthsInWindow.add(cursor.month)
    cursor = cursor.plus({ months: 1 })
    guard += 1
  }

  if (applicationType === 'status_change' && monthsInWindow.has(3)) {
    return 'Your window overlaps March, when graduation and hiring drive a ~1.40× seasonal peak in Change of Status processing.'
  }
  if (
    applicationType === 'extension' &&
    (monthsInWindow.has(5) || monthsInWindow.has(6))
  ) {
    return 'Your window overlaps May–June, when Extension filings hit their ~1.22× seasonal peak. Filing right when the 3-month window opens helps absorb delays.'
  }
  if (
    applicationType === 'permanent_residence' &&
    (monthsInWindow.has(4) || monthsInWindow.has(5))
  ) {
    return 'Permanent Residence review throughput historically dips (~0.77×) in April–May while examiners prioritize student and work extensions.'
  }
  return null
}

export function calculateFilingPlan(
  input: ReversePlanInput
): ReversePlanResult | null {
  const target = DateTime.fromISO(input.targetDateIso, { zone: 'Asia/Tokyo' })
  if (!target.isValid) return null

  const p80Months = Number.isFinite(input.p80Months)
    ? Math.max(0.5, Math.min(60, input.p80Months))
    : 2
  const p50Months =
    typeof input.p50Months === 'number' && Number.isFinite(input.p50Months)
      ? Math.max(0.5, Math.min(60, input.p50Months))
      : null

  const reference = input.referenceDateIso
    ? DateTime.fromISO(input.referenceDateIso, { zone: 'Asia/Tokyo' })
    : DateTime.now().setZone('Asia/Tokyo').startOf('day')
  const today = reference.isValid
    ? reference.startOf('day')
    : DateTime.now().setZone('Asia/Tokyo').startOf('day')

  if (input.applicationType === 'permanent_residence') {
    const idealFiling = subtractFractionalMonths(target, p80Months)
    const bufferStart = idealFiling.minus({ months: 1 })
    const projectedFromToday = addFractionalMonths(today, p80Months)
    const renewalLikelyNeeded = projectedFromToday > target
    const alreadyPastIdeal = idealFiling < today

    const riskLevel: FilingRiskLevel = renewalLikelyNeeded
      ? 'high_risk'
      : alreadyPastIdeal
        ? 'tight'
        : 'safe'

    const headline = renewalLikelyNeeded
      ? 'Plan to renew your current visa while waiting for PR'
      : `Target filing by ${idealFiling.toFormat('MMMM d, yyyy')}`

    const summary = renewalLikelyNeeded
      ? `A conservative P80 wait of ${p80Months.toFixed(1)} months extends past ${target.toFormat('MMMM d, yyyy')}. Because a pending PR application does NOT extend your current visa, schedule a separate Extension of Period of Stay up to 3 months before your card expires.`
      : `Working backward ${p80Months.toFixed(1)} months (P80 conservative estimate) from ${target.toFormat('MMMM d, yyyy')}, aim to submit between ${bufferStart.toFormat('MMMM d, yyyy')} and ${idealFiling.toFormat('MMMM d, yyyy')}.`

    return {
      valid: true,
      applicationType: 'permanent_residence',
      targetDate: target.toISODate()!,
      p80Months,
      p50Months,
      earliestAllowedFilingDate: null,
      gracePeriodEndDate: null,
      recommendedFilingStartDate: bufferStart.toISODate()!,
      recommendedFilingEndDate: idealFiling.toISODate()!,
      projectedDecisionIfFiledAtStart: addFractionalMonths(
        today > bufferStart ? today : bufferStart,
        p80Months
      ).toISODate()!,
      hasGracePeriod: false,
      prNoExtensionWarning: true,
      renewalLikelyNeededDuringPrWait: renewalLikelyNeeded,
      riskLevel,
      headline,
      summary,
      seasonalWarning: getSeasonalWarning(
        'permanent_residence',
        today,
        projectedFromToday
      ),
    }
  }

  // Extension & Status Change follow Japan's 3-month early filing window + 2-month automatic grace period (特例期間).
  const earliestAllowed = target.minus({ months: 3 })
  const gracePeriodEnd = target.plus({ months: 2 })
  const idealPreExpiryFiling = subtractFractionalMonths(target, p80Months)
  const latestSafeWithBuffer = target.minus({ days: 14 })

  const recommendedStart = earliestAllowed
  const recommendedEnd =
    idealPreExpiryFiling < earliestAllowed
      ? earliestAllowed.plus({ days: 14 })
      : idealPreExpiryFiling > latestSafeWithBuffer
        ? latestSafeWithBuffer
        : idealPreExpiryFiling

  const projectedFromStart = addFractionalMonths(recommendedStart, p80Months)

  let riskLevel: FilingRiskLevel = 'safe'
  let headline = `File between ${recommendedStart.toFormat('MMM d, yyyy')} and ${recommendedEnd.toFormat('MMM d, yyyy')}`
  let summary = `Filing inside Japan’s 3-month early window gives your conservative P80 wait (${p80Months.toFixed(1)} months) room to clear before your card expires on ${target.toFormat('MMMM d, yyyy')}.`

  if (p80Months > 5) {
    riskLevel = 'high_risk'
    headline = `File on day one (${earliestAllowed.toFormat('MMM d, yyyy')}) — exceeds 2-month grace period`
    summary = `Your conservative P80 estimate (${p80Months.toFixed(1)} months) exceeds the combined 3-month early window and 2-month automatic grace period (特例期間 through ${gracePeriodEnd.toFormat('MMMM d, yyyy')}). File immediately when eligible and double-check all documents to avoid supplemental requests.`
  } else if (p80Months > 3) {
    riskLevel = 'tight'
    headline = `File as soon as ${earliestAllowed.toFormat('MMM d, yyyy')} — grace period likely used`
    summary = `At ${p80Months.toFixed(1)} months (P80), your result may arrive after ${target.toFormat('MMMM d, yyyy')} during the statutory 2-month automatic grace period (特例期間, ending ${gracePeriodEnd.toFormat('MMMM d, yyyy')}). Filing right when the 3-month window opens maximizes your buffer.`
  }

  return {
    valid: true,
    applicationType: input.applicationType,
    targetDate: target.toISODate()!,
    p80Months,
    p50Months,
    earliestAllowedFilingDate: earliestAllowed.toISODate()!,
    gracePeriodEndDate: gracePeriodEnd.toISODate()!,
    recommendedFilingStartDate: recommendedStart.toISODate()!,
    recommendedFilingEndDate: recommendedEnd.toISODate()!,
    projectedDecisionIfFiledAtStart: projectedFromStart.toISODate()!,
    hasGracePeriod: true,
    prNoExtensionWarning: false,
    renewalLikelyNeededDuringPrWait: false,
    riskLevel,
    headline,
    summary,
    seasonalWarning: getSeasonalWarning(
      input.applicationType,
      recommendedStart,
      target
    ),
  }
}
