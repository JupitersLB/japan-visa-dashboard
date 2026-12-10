import { useRef } from 'react'
import { BurnDownChart } from './BurnDownChart'
import type { PredictedData } from '@/utils/types'
import { formatEstimate, PredictionDisplay } from './PredictionDate'
import { ForecastComparison } from './ForecastComparison'

export type ForecastResult = PredictedData & { reportingMonth: string }

type ForecastPanelProps = {
  submittedLabel: string | null
  reportingMonth?: string
  publicationStatus: 'ready' | 'checking' | 'paused' | 'unavailable'
  result?: ForecastResult
  isFetching: boolean
  isPaused: boolean
  error: Error | null
  onRetry: () => void
}

function ForecastActivity({ active }: { active: boolean }) {
  return (
    <div
      className={`forecast-activity${active ? ' forecast-activity-running' : ''}`}
      aria-hidden="true"
    >
      <span />
      <span />
      <span />
    </div>
  )
}

export function ForecastPanel({
  submittedLabel,
  reportingMonth,
  publicationStatus,
  result,
  isFetching,
  isPaused,
  error,
  onRetry,
}: ForecastPanelProps) {
  const forecastHeading = useRef<HTMLHeadingElement>(null)
  const estimate = formatEstimate(
    result?.predictedZeroMonthAverage,
    result?.predictedZeroMonthWeighted
  )
  const hasChart = result?.burnDownData.some(
    ({
      remainingActual,
      remainingAveragePredictedBurn,
      remainingWeightedPredictedBurn,
    }) =>
      [
        remainingActual,
        remainingAveragePredictedBurn,
        remainingWeightedPredictedBurn,
      ].some(Number.isFinite)
  )
  const hasUsableForecast = Boolean(estimate || hasChart)
  const previousEmptyMessage =
    'The previous request returned no estimate or backlog data.'
  const errorMessage =
    error?.cause === 504
      ? 'The prediction request timed out. Please try again.'
      : 'The prediction request failed. Please try again.'
  const showingError = error && !isFetching && !isPaused
  const showChartNotice = isFetching || isPaused || showingError

  let status = 'Your forecast will appear here'
  let description =
    'Run a forecast to see the estimated clearance month and how the backlog may change.'
  if (publicationStatus === 'checking') {
    status = 'Checking the latest published month…'
    description =
      'The reporting month sets which published statistics the forecast can use.'
  } else if (publicationStatus === 'paused' || isPaused) {
    status = 'Waiting for a connection…'
    description = 'The request will resume when your connection returns.'
    if (result) {
      description = hasUsableForecast
        ? `Showing the last forecast using processing rates through ${result.reportingMonth}. ${description}`
        : `${previousEmptyMessage} ${description}`
    }
  } else if (publicationStatus === 'unavailable') {
    status = 'Waiting for publication data'
    description = 'Retry the publication check before running a forecast.'
  } else if (isFetching) {
    status = result ? 'Refreshing forecast…' : 'Requesting forecast…'
    description = `Waiting for the average and weighted backlog projections using processing rates through ${reportingMonth}.`
    if (result) {
      description = hasUsableForecast
        ? `Showing the forecast based on rates through ${result.reportingMonth} while we request an update using rates through ${reportingMonth}.`
        : `${previousEmptyMessage} ${description}`
    }
  } else if (showingError) {
    status = result ? 'Forecast refresh failed' : 'Forecast unavailable'
    if (result) {
      description = hasUsableForecast
        ? `Showing the last forecast using processing rates through ${result.reportingMonth}.`
        : previousEmptyMessage
    } else {
      description = ''
    }
  } else if (result) {
    status = hasChart ? 'Forecast loaded' : 'No backlog data for this selection'
    description = hasChart
      ? ''
      : 'Try a different submission month or application type.'
  }

  const displayedResult =
    !showChartNotice || hasUsableForecast ? result : undefined

  return (
    <section
      className="workspace-panel forecast-panel"
      aria-labelledby="forecast-title"
    >
      <div className="forecast-panel-top">
        <div className="panel-heading">
          <h2 id="forecast-title" ref={forecastHeading} tabIndex={-1}>
            Processing outlook
          </h2>
          {submittedLabel && (
            <p className="submitted-label" data-testid="submitted-filters">
              {submittedLabel}
            </p>
          )}
        </div>
        <PredictionDisplay
          estimate={estimate}
          fallback={
            displayedResult || showingError
              ? 'Unavailable'
              : isFetching || isPaused
                ? 'In progress'
                : 'Awaiting forecast'
          }
          reportingMonth={displayedResult?.reportingMonth}
        />
      </div>
      {result?.officeTrends && (
        <ForecastComparison
          current={result}
          previous={result.officeTrends.previousForecast}
        />
      )}
      <div className="backlog-panel">
        <h3>Application backlog</h3>
        <p className="backlog-description">
          Estimated applications pending by month
        </p>
        <div
          className={
            hasChart
              ? showChartNotice
                ? 'chart-notice'
                : undefined
              : 'chart-state'
          }
          data-testid={hasChart ? undefined : 'prediction-chart-placeholder'}
        >
          {!hasChart && (
            <ForecastActivity
              active={isFetching || publicationStatus === 'checking'}
            />
          )}
          <div
            role="status"
            data-testid="forecast-status"
            className={hasChart && !showChartNotice ? 'sr-only' : undefined}
          >
            <p className="chart-state-title">{status}</p>
            {description && (
              <p className="chart-state-description">{description}</p>
            )}
            {!showChartNotice && result && (
              <p className="sr-only">
                {estimate
                  ? `Estimated clearance ${estimate}.`
                  : 'No clearance month could be estimated.'}{' '}
                Processing rates through {result.reportingMonth}.
              </p>
            )}
          </div>
          {showingError && (
            <div className="forecast-warning">
              <p role="alert" data-testid="prediction-error">
                {errorMessage}
              </p>
              <button
                type="button"
                className="text-action"
                onClick={() => {
                  forecastHeading.current?.focus()
                  onRetry()
                }}
              >
                Retry forecast
              </button>
            </div>
          )}
        </div>
        {hasChart && result && (
          <BurnDownChart burnDownData={result.burnDownData} />
        )}
      </div>
    </section>
  )
}
