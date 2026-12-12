import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import type { DateTime } from 'luxon'
import type { ApplicationType, PredictedData } from '@/utils/types'
import {
  formatEstimate,
  formatV2Estimate,
  PredictionDisplay,
} from './PredictionDate'
import { ForecastComparison } from './ForecastComparison'
import { type officeActivity, paceComparison } from './officeActivity'

export type ForecastResult = PredictedData & {
  reportingMonth: string
  reportingDate: DateTime
}

type ForecastPanelProps = {
  headingRef: RefObject<HTMLHeadingElement | null>
  form: ReactNode
  publicationNotice: ReactNode
  hasChart: boolean
  activity?: ReturnType<typeof officeActivity>
  applicationType?: string
  applicationTypeValue?: ApplicationType
  submittedLabel?: string
  shareQuery?: string
  reportingMonth?: string
  publicationStatus: 'ready' | 'checking' | 'loading' | 'paused' | 'unavailable'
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
  headingRef,
  form,
  publicationNotice,
  hasChart,
  activity,
  applicationType,
  applicationTypeValue,
  submittedLabel,
  shareQuery,
  reportingMonth,
  publicationStatus,
  result,
  isFetching,
  isPaused,
  error,
  onRetry,
}: ForecastPanelProps) {
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const handleCopyShareLink = async () => {
    if (!shareQuery || typeof window === 'undefined') return
    const shareUrl = `${window.location.origin}${window.location.pathname}?${shareQuery}`
    let didCopy = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl)
        didCopy = true
      }
    } catch {
      didCopy = false
    }

    if (!didCopy) {
      const textarea = document.createElement('textarea')
      textarea.value = shareUrl
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        didCopy = document.execCommand('copy')
      } finally {
        document.body.removeChild(textarea)
      }
    }

    if (didCopy) {
      setCopied(true)
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false)
      }, 2200)
    }
  }
  const v2Estimate = formatV2Estimate(result?.forecastV2)
  const legacyEstimate = formatEstimate(
    result?.predictedZeroMonthAverage,
    result?.predictedZeroMonthWeighted
  )
  const estimate = v2Estimate || legacyEstimate
  const pace = activity && paceComparison(activity.processed, activity.previous)
  const hasUsableForecast = Boolean(estimate || hasChart)
  const previousEmptyMessage =
    'The previous request returned no estimate or backlog data.'
  const errorMessage =
    error?.cause === 504
      ? 'The prediction request timed out. Please try again.'
      : 'The prediction request failed. Please try again.'
  const showingError = error && !isFetching && !isPaused
  const showRequestNotice = isFetching || isPaused || showingError

  let status = 'Preparing the forecast…'
  let description = ''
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
  } else if (isFetching || publicationStatus === 'loading') {
    status = result ? 'Refreshing forecast…' : 'Requesting forecast…'
    description = reportingMonth
      ? `Waiting for the average and weighted backlog projections using processing rates through ${reportingMonth}.`
      : 'Checking the latest published month and requesting the default forecast.'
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
    status = hasUsableForecast
      ? 'Forecast loaded'
      : 'No backlog data for this selection'
    description = hasChart
      ? ''
      : estimate
        ? 'Monthly backlog data is unavailable for this selection.'
        : 'Try a different submission month or application type.'
  }

  const displayedResult =
    !showRequestNotice || hasUsableForecast ? result : undefined
  const volatilityAlert = displayedResult?.forecastV2?.regimeVolatilityAlert

  return (
    <section
      className="workspace-panel forecast-hero"
      aria-labelledby="forecast-title"
    >
      <div className="panel-heading forecast-panel-top">
        <h1 id="forecast-title" ref={headingRef} tabIndex={-1}>
          Processing outlook
        </h1>
      </div>
      {form}
      {publicationNotice}
      <div className="forecast-results">
        {submittedLabel && (
          <p className="forecast-selection">
            <strong>
              {displayedResult ? 'Results for' : 'Forecast requested for'}
            </strong>{' '}
            <span data-testid="submitted-filters">{submittedLabel}</span>
          </p>
        )}
        <div className="forecast-overview">
          <PredictionDisplay
            estimate={estimate}
            fallback={
              displayedResult || showingError
                ? 'Unavailable'
                : isFetching || isPaused || publicationStatus === 'loading'
                  ? 'In progress'
                  : 'Awaiting forecast'
            }
            reportingMonth={displayedResult?.reportingMonth}
            forecastV2={displayedResult?.forecastV2}
            approvalStats={displayedResult?.approvalStats}
            applicationTypeValue={applicationTypeValue}
          />
          {displayedResult && (
            <ForecastComparison
              current={displayedResult}
              previous={displayedResult.officeTrends?.previousForecast}
              reportingDate={displayedResult.reportingDate}
            />
          )}
        </div>
        {volatilityAlert?.active && (
          <aside
            className="volatility-callout"
            role="note"
            aria-label="Filing volatility notice"
            data-testid="regime-volatility-alert"
          >
            <strong className="volatility-callout-title">
              {volatilityAlert.title ||
                'High filing surge & regime volatility notice'}
            </strong>
            <p className="volatility-callout-body">
              {volatilityAlert.message ||
                'Recent filings or processing throughput shifted sharply compared with historical norms. Plan around the Conservative (P80) band and choose Early, Mid, or Late submission timing above.'}
            </p>
          </aside>
        )}
      </div>
      {(activity && pace?.countChange && applicationType) ||
      (shareQuery && displayedResult) ? (
        <div className="forecast-meta-bar">
          {activity && pace?.countChange && applicationType && (
            <p className="forecast-office-pace">
              <span data-tone={pace.tone}>
                In {activity.reportingMonth.toFormat('MMMM')},{' '}
                {pace.tone === 'neutral'
                  ? 'the same number of'
                  : pace.countChange.toLowerCase()}{' '}
                {applicationType.toLowerCase()} applications were processed{' '}
                {pace.tone === 'neutral' ? 'as' : 'than'} in{' '}
                {activity.reportingMonth.minus({ months: 1 }).toFormat('MMMM')}.
              </span>{' '}
              <a href="#office-trends-title">See office activity</a>
            </p>
          )}
          {shareQuery && displayedResult && (
            <div className="forecast-share-controls">
              <button
                type="button"
                className="forecast-share-button"
                data-testid="copy-forecast-link"
                data-copied={copied ? 'true' : 'false'}
                onClick={() => void handleCopyShareLink()}
              >
                {copied ? 'Copied' : 'Copy link'}
              </button>
              <span className="sr-only" aria-live="polite">
                {copied ? 'Forecast link copied to clipboard.' : ''}
              </span>
            </div>
          )}
        </div>
      ) : null}
      <div
        className={
          showRequestNotice || !hasUsableForecast
            ? 'forecast-notice'
            : 'sr-only'
        }
        data-testid={hasChart ? undefined : 'prediction-chart-placeholder'}
      >
        {!hasUsableForecast && !showingError && !result && (
          <ForecastActivity
            active={
              isFetching ||
              publicationStatus === 'checking' ||
              publicationStatus === 'loading'
            }
          />
        )}
        <div role="status" data-testid="forecast-status">
          <p className="chart-state-title">{status}</p>
          {description && (
            <p className="chart-state-description">{description}</p>
          )}
          {!showRequestNotice && result && (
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
                headingRef.current?.focus()
                onRetry()
              }}
            >
              Retry forecast
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
