'use client'

import { useRef, useState } from 'react'
import { skipToken, useQueryClient } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import type { PredictionFormData } from '@/utils/types'
import { locationOptions, applicationTypeOptions } from '@/utils/options'
import { useJBQuery } from '../queryWrappers'
import { PredictionForm } from './PredictionForm'
import { ForecastPanel, type ForecastResult } from './ForecastPanel'
import { BurnDownChart } from './BurnDownChart'
import { OfficeTrendsPanel } from './OfficeTrendsPanel'
import { officeActivity } from './officeActivity'
import {
  type BackendPredictionResponse,
  type LatestMetadataResponse,
  mapPredictionResponse,
} from '@/utils/backendApi'

const exampleDetails = {
  location: { value: 'tokyo', label: 'Tokyo' },
  application_type: {
    value: 'permanent_residence',
    label: 'Permanent residence',
  },
} satisfies Omit<PredictionFormData, 'date'>

const refreshIntervalMs = 60 * 60 * 1000
const refreshOptions = {
  staleTime: refreshIntervalMs,
  refetchInterval: refreshIntervalMs,
  refetchOnWindowFocus: true,
  refetchOnReconnect: true,
}

type SubmittedFilters = {
  location: PredictionFormData['location']['value']
  application_type: PredictionFormData['application_type']['value']
  submitted_from: string
}

function toFilters({ location, application_type, date }: PredictionFormData) {
  const month = date
    ?.setZone('Asia/Tokyo', { keepLocalTime: true })
    .startOf('month')
    .toISO()
  return month
    ? {
        location: location.value,
        application_type: application_type.value,
        submitted_from: month,
      }
    : null
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`, {
      cause: response.status,
    })
  }
  return response.json()
}

export function ApplicationPrediction() {
  const queryClient = useQueryClient()
  const applicationHeading = useRef<HTMLHeadingElement>(null)
  const forecastHeading = useRef<HTMLHeadingElement>(null)
  const [example, setExample] = useState<{
    date: DateTime
    filters: SubmittedFilters
  } | null>(null)
  const [selection, setSelection] = useState<SubmittedFilters | null>(null)
  const [lastForecast, setLastForecast] = useState<{
    filters: SubmittedFilters
    result: ForecastResult
  } | null>(null)
  const metadata = useJBQuery<LatestMetadataResponse>({
    queryKey: ['immigration stats', 'latest'],
    queryFn: ({ signal }) =>
      fetchJson<LatestMetadataResponse>('/api/meta/latest', signal),
    ...refreshOptions,
  })
  const latest = metadata.data
  const publicationDate = latest && DateTime.fromISO(latest.latest_month)
  const latestMonth = publicationDate?.isValid ? publicationDate : null
  const reportingMonth = latestMonth?.toFormat('MMMM yyyy')

  // Fix the example to the first published cutoff. The form can already hold
  // draft edits and refreshes should advance only the forecast's reporting cutoff.
  if (!example && latestMonth) {
    const date = DateTime.min(latestMonth, DateTime.now().startOf('year'))
    const filters = toFilters({ ...exampleDetails, date })
    if (filters) setExample({ date, filters })
  }
  const submitted = selection ?? example?.filters

  const prediction = useJBQuery<ForecastResult>({
    queryKey: ['prediction', submitted, latest?.latest_date],
    queryFn:
      submitted && latest && latestMonth && reportingMonth
        ? async ({ signal }) => {
            const params = new URLSearchParams({
              ...submitted,
              stats_to: latest.latest_date,
            })
            const data = await fetchJson<BackendPredictionResponse>(
              `/api/predictions?${params}`,
              signal
            )
            return {
              ...mapPredictionResponse(data),
              reportingMonth,
              reportingDate: latestMonth,
            }
          }
        : skipToken,
    ...refreshOptions,
    retry: false,
  })

  // A new reporting month changes the query key. Keep the last result only for
  // this submission, including when the new request fails.
  if (
    submitted &&
    prediction.data &&
    (lastForecast?.filters !== submitted ||
      lastForecast.result !== prediction.data)
  ) {
    setLastForecast({ filters: submitted, result: prediction.data })
  }
  const result =
    prediction.data ??
    (lastForecast?.filters === submitted ? lastForecast?.result : undefined)

  const trends = result?.officeTrends
  const activity = trends && officeActivity(trends)
  const hasChart =
    result?.burnDownData.some(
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
    ) ?? false

  const handleFormSubmit = (formData: PredictionFormData) => {
    const filters = toFilters(formData)
    if (!filters || !latest) return
    void queryClient.invalidateQueries({
      queryKey: ['prediction', filters, latest.latest_date],
    })
    setSelection(filters)
    forecastHeading.current?.focus()
  }

  const applicationType = applicationTypeOptions.find(
    ({ value }) => value === submitted?.application_type
  )?.label
  const submittedSelection =
    submitted &&
    [
      locationOptions.find(({ value }) => value === submitted.location)?.label,
      applicationType,
    ]
      .filter(Boolean)
      .join(' · ')
  const submittedLabel =
    submitted &&
    `${submittedSelection} · Submitted ${DateTime.fromISO(submitted.submitted_from, { setZone: true }).toFormat('MMMM yyyy')}`

  return (
    <div className="forecast-workspace">
      <ForecastPanel
        headingRef={forecastHeading}
        onChangeDetails={() => applicationHeading.current?.focus()}
        isExample={!selection}
        hasChart={hasChart}
        activity={activity}
        applicationType={applicationType}
        submittedLabel={submittedLabel || undefined}
        reportingMonth={reportingMonth}
        publicationStatus={
          reportingMonth
            ? 'ready'
            : metadata.isFetching
              ? 'checking'
              : metadata.isPaused
                ? 'paused'
                : 'unavailable'
        }
        result={result}
        isFetching={prediction.isFetching}
        isPaused={prediction.isPaused}
        error={prediction.error}
        onRetry={() => void prediction.refetch()}
      />
      <section
        className="workspace-panel application-panel"
        id="application-details"
        aria-labelledby="application-title"
      >
        <div className="panel-heading">
          <h2 id="application-title" ref={applicationHeading} tabIndex={-1}>
            Application details
          </h2>
        </div>
        <PredictionForm
          onFormSubmit={handleFormSubmit}
          latestMonth={latestMonth}
          initialValues={exampleDetails}
          exampleDate={example?.date ?? null}
        />
        <div className="source-status">
          <div className="flex items-start gap-3">
            <span className="source-status-icon" aria-hidden="true" />
            <div className="min-w-0">
              <p className="source-status-label">Publication status</p>
              <p role="status" data-testid="publication-status">
                {metadata.isFetching
                  ? reportingMonth
                    ? `Data through ${reportingMonth} · Checking for updates…`
                    : 'Checking the latest published month…'
                  : reportingMonth
                    ? `Data through ${reportingMonth}`
                    : metadata.isPaused
                      ? 'Waiting for a connection…'
                      : 'Reporting month unavailable'}
              </p>
              {metadata.isError && !metadata.isFetching && (
                <div className="source-warning">
                  <p role="alert">Couldn’t check the latest published month.</p>
                  <button
                    type="button"
                    className="text-action"
                    onClick={() => {
                      applicationHeading.current?.focus()
                      void metadata.refetch()
                    }}
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      {hasChart && result && (
        <section
          className="workspace-panel backlog-panel"
          aria-labelledby="backlog-title"
        >
          <h2 id="backlog-title">Backlog for this filing group</h2>
          <p className="backlog-description">
            Actual and estimated applications pending by month
          </p>
          <BurnDownChart burnDownData={result.burnDownData} />
        </section>
      )}
      {trends && activity && submittedSelection && (
        <OfficeTrendsPanel
          trends={trends}
          activity={activity}
          selection={submittedSelection}
        />
      )}
    </div>
  )
}
