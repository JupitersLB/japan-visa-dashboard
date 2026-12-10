'use client'

import { useRef, useState } from 'react'
import { skipToken, useQueryClient } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import type { PredictionFormData } from '@/utils/types'
import { locationOptions, applicationTypeOptions } from '@/utils/options'
import { useJBQuery } from '../queryWrappers'
import { PredictionForm } from './PredictionForm'
import { ForecastPanel, type ForecastResult } from './ForecastPanel'
import { OfficeTrendsPanel } from './OfficeTrendsPanel'
import {
  type BackendPredictionResponse,
  type LatestMetadataResponse,
  mapPredictionResponse,
} from '@/utils/backendApi'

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
  const [submitted, setSubmitted] = useState<SubmittedFilters | null>(null)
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
  const latestMonth = latest ? DateTime.fromISO(latest.latest_month) : null
  const reportingMonth = latestMonth?.toFormat('MMMM yyyy')

  const prediction = useJBQuery<ForecastResult>({
    queryKey: ['prediction', submitted, latest?.latest_date],
    queryFn:
      submitted && latest && reportingMonth
        ? async ({ signal }) => {
            const params = new URLSearchParams({
              ...submitted,
              stats_to: latest.latest_date,
            })
            const data = await fetchJson<BackendPredictionResponse>(
              `/api/predictions?${params}`,
              signal
            )
            return { ...mapPredictionResponse(data), reportingMonth }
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

  const mobileForecastStatus = prediction.isPaused
    ? 'Waiting for a connection…'
    : prediction.isFetching
      ? result
        ? 'Refreshing forecast…'
        : 'Requesting forecast…'
      : prediction.isError
        ? 'Forecast request failed'
        : 'Forecast received'

  const handleFormSubmit = (formData: PredictionFormData) => {
    const date = formData.date
      ?.setZone('Asia/Tokyo', { keepLocalTime: true })
      .startOf('month')
      .toISO()
    if (!date || !latest) return
    const filters = {
      location: formData.location.value,
      application_type: formData.application_type.value,
      submitted_from: date,
    }
    void queryClient.invalidateQueries({
      queryKey: ['prediction', filters, latest.latest_date],
    })
    setSubmitted(filters)
  }

  const submittedSelection =
    submitted &&
    [
      locationOptions.find(({ value }) => value === submitted.location)?.label,
      applicationTypeOptions.find(
        ({ value }) => value === submitted.application_type
      )?.label,
    ]
      .filter(Boolean)
      .join(' · ')
  const submittedLabel =
    submitted &&
    `${submittedSelection} · Submitted ${DateTime.fromISO(submitted.submitted_from, { setZone: true }).toFormat('MMMM yyyy')}`

  return (
    <div className="forecast-workspace">
      <section
        className="workspace-panel application-panel"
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
        />
        {submitted && (
          <div className="mobile-forecast-status">
            <span aria-hidden="true">{mobileForecastStatus}</span>
            <a href="#forecast-title">
              View forecast <span aria-hidden="true">↓</span>
            </a>
          </div>
        )}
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
      <ForecastPanel
        submittedLabel={submittedLabel}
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
      {result?.officeTrends && submittedSelection && (
        <OfficeTrendsPanel
          trends={result.officeTrends}
          selection={submittedSelection}
        />
      )}
    </div>
  )
}
