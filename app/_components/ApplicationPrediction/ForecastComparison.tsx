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
  if (months === 0) return 'Unchanged'
  const count = Math.abs(months)
  return `${count} ${count === 1 ? 'month' : 'months'} ${months > 0 ? 'later' : 'earlier'}`
}

export function ForecastComparison({
  current,
  previous,
}: {
  current: ForecastDates
  previous: PreviousForecast | null
}) {
  if (!previous) return null

  const priorEstimate = formatEstimate(
    previous.predictedZeroMonthAverage,
    previous.predictedZeroMonthWeighted
  )
  const priorCutoff = DateTime.fromISO(previous.reportingMonth).toFormat(
    'MMMM yyyy'
  )
  const currentAverage = current.predictedZeroMonthAverage
  const currentWeighted = current.predictedZeroMonthWeighted
  const priorAverage = previous.predictedZeroMonthAverage
  const priorWeighted = previous.predictedZeroMonthWeighted
  const averageChange =
    currentAverage && priorAverage
      ? monthIndex(currentAverage) - monthIndex(priorAverage)
      : null
  const weightedChange =
    currentWeighted && priorWeighted
      ? monthIndex(currentWeighted) - monthIndex(priorWeighted)
      : null
  const comparableChange = averageChange ?? weightedChange

  return (
    <section
      className="forecast-comparison"
      aria-labelledby="forecast-comparison-title"
      data-testid="forecast-comparison"
    >
      <div className="forecast-comparison-heading">
        <h3 id="forecast-comparison-title">Previous forecast</h3>
        <p>{priorEstimate || 'Estimate unavailable'}</p>
      </div>
      <p>
        Using rates through {priorCutoff}. Reconstructed from available
        publication data.
      </p>
      {currentAverage && currentWeighted && priorAverage && priorWeighted ? (
        <dl className="forecast-comparison-changes">
          <div>
            <dt>Earliest estimate</dt>
            <dd>
              {monthChange(
                Math.min(
                  monthIndex(currentAverage),
                  monthIndex(currentWeighted)
                ) -
                  Math.min(monthIndex(priorAverage), monthIndex(priorWeighted))
              )}
            </dd>
          </div>
          <div>
            <dt>Latest estimate</dt>
            <dd>
              {monthChange(
                Math.max(
                  monthIndex(currentAverage),
                  monthIndex(currentWeighted)
                ) -
                  Math.max(monthIndex(priorAverage), monthIndex(priorWeighted))
              )}
            </dd>
          </div>
        </dl>
      ) : comparableChange !== null ? (
        <p className="forecast-comparison-single">
          {averageChange !== null ? 'Average' : 'Weighted'} estimate{' '}
          {monthChange(comparableChange).toLowerCase()}. Only this method can be
          compared across both cutoffs.
        </p>
      ) : (
        <p className="forecast-comparison-single">
          No estimate can be compared across both cutoffs.
        </p>
      )}
    </section>
  )
}
