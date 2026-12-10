'use client'

import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { skipToken, useQueryClient } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import type { PredictionFormData } from '@/utils/types'
import { locationOptions, applicationTypeOptions } from '@/utils/options'
import { useJBQuery } from '../queryWrappers'
import { PredictionForm } from './PredictionForm'
import { ForecastPanel, type ForecastResult } from './ForecastPanel'
import { ChartPanel } from './ChartPanel'
import { OfficeActivityChart } from './OfficeActivityChart'
import { BurnDownChart } from './BurnDownChart'
import { OfficeTrendsPanel } from './OfficeTrendsPanel'
import { officeActivity } from './officeActivity'
import {
  type BackendPredictionResponse,
  type LatestMetadataResponse,
  mapPredictionResponse,
} from '@/utils/backendApi'

const initialDetails = {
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
  const forecastHeading = useRef<HTMLHeadingElement>(null)
  const [initialSelection, setInitialSelection] = useState<{
    date: DateTime
    filters: SubmittedFilters
  } | null>(null)
  const [selection, setSelection] = useState<SubmittedFilters | null>(null)
  const [lastForecast, setLastForecast] = useState<{
    filters: SubmittedFilters
    result: ForecastResult
  } | null>(null)
  const form = useForm<PredictionFormData>({ defaultValues: initialDetails })
  const [draftLocation, draftApplicationType, draftDate] = useWatch({
    control: form.control,
    name: ['location', 'application_type', 'date'],
  })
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

  // Keep the initial selection tied to the first published cutoff. The form can already hold
  // draft edits and refreshes should advance only the forecast's reporting cutoff.
  if (!initialSelection && latestMonth) {
    const date = DateTime.min(latestMonth, DateTime.now().startOf('year'))
    const filters = toFilters({ ...initialDetails, date })
    if (filters) setInitialSelection({ date, filters })
  }
  const submitted = selection ?? initialSelection?.filters
  const draft = toFilters({
    location: draftLocation,
    application_type: draftApplicationType,
    date:
      draftDate === undefined ? (initialSelection?.date ?? null) : draftDate,
  })
  const draftDiffers =
    submitted &&
    (draft?.location !== submitted.location ||
      draft.application_type !== submitted.application_type ||
      draft.submitted_from !== submitted.submitted_from)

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

  const showPublicationNotice =
    (metadata.isError && !metadata.isFetching) ||
    (reportingMonth &&
      (metadata.isFetching ||
        (result && result.reportingMonth !== reportingMonth)))

  const trends = result?.officeTrends
  const activity = trends && officeActivity(trends)
  const hasOfficeHistory = trends?.months.some(
    ({ received, processed }) => received !== null || processed !== null
  )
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
  const submittedLabel = submitted
    ? `${submittedSelection} · Submitted ${DateTime.fromISO(submitted.submitted_from, { setZone: true }).toFormat('MMMM yyyy')}`
    : undefined

  return (
    <div className="forecast-workspace">
      <ForecastPanel
        headingRef={forecastHeading}
        hasChart={hasChart}
        activity={activity}
        applicationType={applicationType}
        submittedLabel={draftDiffers ? submittedLabel : undefined}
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
        form={
          <PredictionForm
            form={form}
            onFormSubmit={handleFormSubmit}
            latestMonth={latestMonth}
            initialDate={initialSelection?.date ?? null}
          />
        }
        publicationNotice={
          <div className={showPublicationNotice ? 'source-status' : 'sr-only'}>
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
                    forecastHeading.current?.focus()
                    void metadata.refetch()
                  }}
                >
                  Retry publication check
                </button>
              </div>
            )}
          </div>
        }
      />
      {(hasChart || hasOfficeHistory) && (
        <div className="chart-grid">
          {hasChart && result && submittedLabel && (
            <ChartPanel
              headingId="backlog-title"
              title="Backlog for this filing group"
              description={submittedLabel}
            >
              <BurnDownChart burnDownData={result.burnDownData} />
            </ChartPanel>
          )}
          {hasOfficeHistory && trends && submittedSelection && (
            <OfficeActivityChart
              months={trends.months}
              selection={submittedSelection}
            />
          )}
        </div>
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
