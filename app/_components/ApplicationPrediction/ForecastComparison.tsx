import { DateTime } from 'luxon'
import type { OfficeTrends, PredictedData } from '@/utils/types'
import { formatEstimate } from './PredictionDate'

type ForecastDates = Pick<
  PredictedData,
  'predictedZeroMonthAverage' | 'predictedZeroMonthWeighted'
>

type PreviousForecast = NonNullable<OfficeTrends['previousForecast']>

const monthIndex = (month: DateTime) => month.year * 12 + month.month

function monthChange(months: number) {
  const count = Math.abs(months)
  return `${count} ${count === 1 ? 'month' : 'months'} ${months > 0 ? 'later' : 'earlier'}`
}

export function ForecastComparison({
  current,
  previous,
  reportingDate,
}: {
  current: ForecastDates & Pick<PredictedData, 'burnDownData'>
  previous?: PreviousForecast | null
  reportingDate: DateTime
}) {
  const date = (month: DateTime) => month.toFormat('MMMM yyyy')
  const months = [
    current.predictedZeroMonthAverage,
    current.predictedZeroMonthWeighted,
  ]
    .filter((month): month is DateTime => month?.isValid === true)
    .sort((a, b) => monthIndex(a) - monthIndex(b))
  const earliest = months[0]
  const latest = months.at(-1)
  const priorEstimate =
    previous &&
    formatEstimate(
      previous.predictedZeroMonthAverage,
      previous.predictedZeroMonthWeighted
    )
  const priorCutoff =
    previous && DateTime.fromISO(previous.reportingMonth).toFormat('MMMM yyyy')
  const priorAverage = previous?.predictedZeroMonthAverage
  const priorWeighted = previous?.predictedZeroMonthWeighted
  const average = current.predictedZeroMonthAverage
  const weighted = current.predictedZeroMonthWeighted
  const singleComparison =
    average && priorAverage
      ? {
          method: 'Average',
          change: monthIndex(average) - monthIndex(priorAverage),
        }
      : weighted && priorWeighted
        ? {
            method: 'Weighted',
            change: monthIndex(weighted) - monthIndex(priorWeighted),
          }
        : null

  let heading = 'Forecast change unavailable'
  let tone = 'neutral'
  let methodContext = ''
  let implication = latest
    ? months.length === 1
      ? `Only one method gives a date. Use ${date(latest)} as a rough guide for this filing group.`
      : `Leave room in your plans through ${date(latest)}.`
    : 'There’s no clearance date to plan around for this filing group.'

  if (
    earliest &&
    latest &&
    months.length === 2 &&
    priorAverage &&
    priorWeighted
  ) {
    const priorStart = Math.min(
      monthIndex(priorAverage),
      monthIndex(priorWeighted)
    )
    const priorEnd = Math.max(
      monthIndex(priorAverage),
      monthIndex(priorWeighted)
    )
    const startChange = monthIndex(earliest) - priorStart
    const endChange = monthIndex(latest) - priorEnd
    if (startChange * endChange < 0) {
      heading =
        startChange > 0
          ? 'The forecast range narrowed'
          : 'The forecast range widened'
      implication = `The earliest estimate moved ${monthChange(startChange)} and the latest moved ${monthChange(endChange)}. ${implication}`
    } else if (endChange !== 0) {
      heading = `Latest estimate moved ${monthChange(endChange)}`
      tone = endChange > 0 ? 'unfavorable' : 'favorable'
      if (monthIndex(earliest) === monthIndex(latest)) {
        implication = `Both methods now agree. ${implication}`
      } else if (startChange === 0) {
        implication = `${date(earliest)} is still the earliest estimate. ${implication}`
      }
    } else if (startChange !== 0) {
      heading = `Earliest estimate moved ${monthChange(startChange)}`
      tone = startChange > 0 ? 'unfavorable' : 'favorable'
      implication = `The latest estimate is still ${date(latest)}. ${implication}`
    } else {
      heading = 'Clearance estimate unchanged'
    }
  } else if (singleComparison) {
    const { method, change } = singleComparison
    heading =
      change === 0
        ? `${method} estimate unchanged`
        : `${method} estimate moved ${monthChange(change)}`
    tone = change === 0 ? 'neutral' : change > 0 ? 'unfavorable' : 'favorable'
    methodContext = ` Only the ${method.toLowerCase()} method can be compared across both releases.`
  }

  const observedBacklog = current.burnDownData.findLast(({ remainingActual }) =>
    Number.isFinite(remainingActual)
  )?.remainingActual
  if (
    latest &&
    observedBacklog === 0 &&
    monthIndex(latest) <= monthIndex(reportingDate)
  ) {
    implication = `Using published processing counts, the model puts this group’s clearance in ${date(latest)}. Check your application status if you’re still waiting.`
  } else if (
    latest &&
    monthIndex(latest) < monthIndex(DateTime.now().setZone('Asia/Tokyo'))
  ) {
    implication =
      'This forecast window has passed. It does not confirm clearance for the filing group.'
  }

  return (
    <section
      className="forecast-comparison"
      aria-labelledby="forecast-comparison-title"
      data-testid="forecast-comparison"
    >
      <h2 id="forecast-comparison-title" data-tone={tone}>
        {heading}
      </h2>
      <p className="forecast-implication">{implication}</p>
      <p className="forecast-prior">
        {priorEstimate
          ? `Previous estimate: ${priorEstimate}, reconstructed using rates through ${priorCutoff}.`
          : priorCutoff
            ? `No estimate could be reconstructed using rates through ${priorCutoff}.`
            : 'This release includes no previous estimate to compare.'}
        {methodContext}
      </p>
    </section>
  )
}
