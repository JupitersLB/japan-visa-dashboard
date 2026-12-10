import type { DateTime } from 'luxon'
import type { OfficeTrends } from '@/utils/types'
import { OfficeActivityChart } from './OfficeActivityChart'
import {
  activityChange,
  activityNumber,
  formatActivityCount,
  officeActivity,
} from './officeActivity'

function periodLabel(start: DateTime, end: DateTime) {
  return start.year === end.year
    ? `${start.toFormat('MMM')}–${end.toFormat('MMM yyyy')}`
    : `${start.toFormat('MMM yyyy')}–${end.toFormat('MMM yyyy')}`
}

export function OfficeTrendsPanel({
  trends,
  selection,
}: {
  trends: OfficeTrends
  selection: string
}) {
  const {
    reportingMonth,
    headline,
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
  } = officeActivity(trends)
  const monthName = reportingMonth.toFormat('MMMM')
  const previousMonth = reportingMonth.minus({ months: 1 }).toFormat('MMMM')
  const latestPeriod = periodLabel(
    reportingMonth.minus({ months: 2 }),
    reportingMonth
  )
  const priorPeriod = periodLabel(
    reportingMonth.minus({ months: 5 }),
    reportingMonth.minus({ months: 3 })
  )

  return (
    <section
      className="workspace-panel office-panel"
      aria-labelledby="office-trends-title"
    >
      <div className="office-panel-heading panel-heading">
        <h2 id="office-trends-title">What changed at this office?</h2>
        <p className="office-selection">
          {selection} ·{' '}
          <span data-testid="office-reporting-month">
            {reportingMonth.toFormat('MMMM yyyy')}
          </span>
        </p>
      </div>
      <div className="office-panel-content">
        <div className="office-narrative">
          <p className="office-headline">{headline}</p>
          {summary && <p className="office-summary">{summary}</p>}
          <dl className="office-metrics">
            <div>
              <dt>Received</dt>
              <dd
                className={
                  received === null ? 'office-metric-unavailable' : undefined
                }
              >
                {formatActivityCount(received)}
              </dd>
              <dd className="office-metric-note">
                {received !== null && previousReceived !== null
                  ? `${activityChange(received, previousReceived)} vs ${previousMonth}`
                  : `${previousMonth} comparison unavailable`}
              </dd>
            </div>
            <div>
              <dt>Processed</dt>
              <dd
                className={
                  processed === null ? 'office-metric-unavailable' : undefined
                }
              >
                {formatActivityCount(processed)}
              </dd>
            </div>
            <div>
              <dt>Net intake</dt>
              <dd
                className={
                  net === null ? 'office-metric-unavailable' : undefined
                }
              >
                {net === null
                  ? 'Unavailable'
                  : `${net > 0 ? '+' : ''}${activityNumber.format(net)}`}
              </dd>
              <dd className="office-metric-note">Received minus processed</dd>
            </div>
          </dl>
          {(priorHigh !== null || seasonal || surgeBaseline !== null) && (
            <p className="office-receipt-context">
              {surgeBaseline !== null && (
                <>
                  {periodLabel(
                    reportingMonth.minus({ months: 3 }),
                    reportingMonth.minus({ months: 1 })
                  )}{' '}
                  averaged <strong>{formatActivityCount(surgeBaseline)}</strong>{' '}
                  receipts per month.{' '}
                </>
              )}
              {priorHigh !== null && (
                <>
                  The previous high was{' '}
                  <strong>{activityNumber.format(priorHigh)}</strong> across{' '}
                  {trends.priorReceivedMonths} earlier months.{' '}
                </>
              )}
              {seasonal && (
                <>
                  Across {seasonal.count} previous {monthName}s, receipts{' '}
                  {seasonal.min === seasonal.max ? (
                    <>
                      were{' '}
                      <strong>{activityNumber.format(seasonal.min)}</strong>{' '}
                      each month.
                    </>
                  ) : (
                    <>
                      ranged from{' '}
                      <strong>{activityNumber.format(seasonal.min)}</strong> to{' '}
                      <strong>{activityNumber.format(seasonal.max)}</strong>.
                    </>
                  )}
                </>
              )}
            </p>
          )}
          <div className="office-pace">
            <div>
              <h3>Monthly processing</h3>
              <p className="office-pace-change">
                {processed !== null && previous !== null
                  ? activityChange(processed, previous)
                  : 'Comparison unavailable'}
              </p>
              <p>
                {monthName} {formatActivityCount(processed)} · {previousMonth}{' '}
                {formatActivityCount(previous)}
              </p>
            </div>
            <div>
              <h3>Three-month processing pace</h3>
              <p className="office-pace-change">
                {latestAverage !== null && priorAverage !== null
                  ? activityChange(latestAverage, priorAverage)
                  : 'Comparison unavailable'}
              </p>
              <p>
                {latestPeriod}{' '}
                {latestAverage === null
                  ? 'unavailable'
                  : `${formatActivityCount(latestAverage)}/month`}
                {' · '}
                {priorPeriod}{' '}
                {priorAverage === null
                  ? 'unavailable'
                  : `${formatActivityCount(priorAverage)}/month`}
              </p>
            </div>
          </div>
        </div>
        <OfficeActivityChart months={trends.months} />
      </div>
    </section>
  )
}
