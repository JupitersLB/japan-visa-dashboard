'use client'

import { useEffect, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { skipToken, useQueryClient } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import type { PredictionFormData, SubmissionTiming } from '@/utils/types'
import { locationOptions, applicationTypeOptions } from '@/utils/options'
import {
  buildForecastShareQuery,
  parseForecastSearchParams,
} from '../seo/seoConfig'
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
} satisfies Omit<PredictionFormData, 'date' | 'submission_timing'>

const defaultInitialPredictionUrl = `/api/predictions?${new URLSearchParams({
  location: initialDetails.location.value,
  application_type: initialDetails.application_type.value,
})}`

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
  submission_timing?: SubmissionTiming
}

type InitialSelection = {
  date: DateTime
  filters: SubmittedFilters
}

type InitialPredictionBootstrap =
  | {
      kind: 'seeded'
      initialSelection: InitialSelection
    }
  | {
      kind: 'fallback'
      location: PredictionFormData['location']
      application_type: PredictionFormData['application_type']
      submittedMonth?: DateTime
      submissionTiming?: SubmissionTiming
    }

function parseTimingSearchParam(search: string): SubmissionTiming | undefined {
  const value = new URLSearchParams(search).get('submission_timing')?.trim()
  if (value === 'early' || value === 'mid' || value === 'late') {
    return value
  }
  return undefined
}

function resolveBootstrapTarget() {
  const search = typeof window !== 'undefined' ? window.location.search : ''
  const parsed = parseForecastSearchParams(search)
  const submissionTiming = parseTimingSearchParam(search)
  const location = parsed.location ?? initialDetails.location
  const application_type =
    parsed.applicationType ?? initialDetails.application_type
  const submittedMonth = parsed.submittedMonth

  if (!parsed.hasCustomParams && !submissionTiming) {
    return {
      location: initialDetails.location,
      application_type: initialDetails.application_type,
      submittedMonth: undefined,
      submissionTiming: undefined,
      url: defaultInitialPredictionUrl,
    }
  }

  const params = new URLSearchParams({
    location: location.value,
    application_type: application_type.value,
  })
  if (submittedMonth) {
    const submittedIso = submittedMonth
      .setZone('Asia/Tokyo', { keepLocalTime: true })
      .startOf('month')
      .toISO()
    if (submittedIso) {
      params.set('submitted_from', submittedIso)
    }
  }
  if (submissionTiming) {
    params.set('submission_timing', submissionTiming)
  }

  return {
    location,
    application_type,
    submittedMonth,
    submissionTiming,
    url: `/api/predictions?${params.toString()}`,
  }
}

function isValidLatestMetadata(
  value: LatestMetadataResponse | null | undefined
): value is LatestMetadataResponse {
  return Boolean(
    value &&
      typeof value.latest_month === 'string' &&
      typeof value.latest_date === 'string' &&
      typeof value.row_count === 'number' &&
      DateTime.fromISO(value.latest_month).isValid
  )
}

function parseSubmittedMonth(
  submittedFrom: string | undefined,
  latestMonth: DateTime
): DateTime {
  if (submittedFrom) {
    const parsed = DateTime.fromISO(submittedFrom, { zone: 'Asia/Tokyo' })
    if (parsed.isValid) {
      return DateTime.fromObject({
        year: parsed.year,
        month: parsed.month,
        day: 1,
      })
    }
  }
  return DateTime.min(latestMonth, DateTime.now().startOf('year'))
}

function toFilters({
  location,
  application_type,
  date,
  submission_timing,
}: PredictionFormData): SubmittedFilters | null {
  const month = date
    ?.setZone('Asia/Tokyo', { keepLocalTime: true })
    .startOf('month')
    .toISO()
  if (!month) return null
  return {
    location: location.value,
    application_type: application_type.value,
    submitted_from: month,
    ...(submission_timing ? { submission_timing } : {}),
  }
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
  const [initialSelection, setInitialSelection] =
    useState<InitialSelection | null>(null)
  const [selection, setSelection] = useState<SubmittedFilters | null>(null)
  const [lastForecast, setLastForecast] = useState<{
    filters: SubmittedFilters
    result: ForecastResult
  } | null>(null)
  const form = useForm<PredictionFormData>({ defaultValues: initialDetails })
  const didSyncUrlRef = useRef(false)
  useEffect(() => {
    if (didSyncUrlRef.current) return
    didSyncUrlRef.current = true
    const parsed = parseForecastSearchParams(window.location.search)
    const timing = parseTimingSearchParam(window.location.search)
    if (parsed.location) {
      form.setValue('location', parsed.location)
    }
    if (parsed.applicationType) {
      form.setValue('application_type', parsed.applicationType)
    }
    if (timing) {
      form.setValue('submission_timing', timing)
    }
  }, [form])
  const [draftLocation, draftApplicationType, draftDate, draftTiming] =
    useWatch({
      control: form.control,
      name: ['location', 'application_type', 'date', 'submission_timing'],
    })
  const initialPrediction = useJBQuery<InitialPredictionBootstrap>({
    queryKey: ['prediction', 'initial-bootstrap'],
    queryFn: async ({ signal }) => {
      const target = resolveBootstrapTarget()
      try {
        const data = await fetchJson<BackendPredictionResponse>(
          target.url,
          signal
        )
        if (!isValidLatestMetadata(data.latest)) {
          return {
            kind: 'fallback',
            location: target.location,
            application_type: target.application_type,
            submittedMonth: target.submittedMonth,
            submissionTiming: target.submissionTiming,
          }
        }
        const seededLatestMonth = DateTime.fromISO(data.latest.latest_month)
        const seededReportingMonth = seededLatestMonth.toFormat('MMMM yyyy')
        const date = target.submittedMonth
          ? DateTime.min(seededLatestMonth, target.submittedMonth)
          : parseSubmittedMonth(data.filters?.submitted_from, seededLatestMonth)
        const filters = toFilters({
          location: target.location,
          application_type: target.application_type,
          date,
          submission_timing: target.submissionTiming,
        })
        if (!filters) {
          return {
            kind: 'fallback',
            location: target.location,
            application_type: target.application_type,
            submittedMonth: target.submittedMonth,
            submissionTiming: target.submissionTiming,
          }
        }
        const forecastResult: ForecastResult = {
          ...mapPredictionResponse(data),
          reportingMonth: seededReportingMonth,
          reportingDate: seededLatestMonth,
        }
        queryClient.setQueryData(
          ['prediction', filters, data.latest.latest_date],
          forecastResult
        )
        queryClient.setQueryData(['immigration stats', 'latest'], data.latest)
        return {
          kind: 'seeded',
          initialSelection: { date, filters },
        }
      } catch (error) {
        if (signal.aborted) throw error
        return {
          kind: 'fallback',
          location: target.location,
          application_type: target.application_type,
          submittedMonth: target.submittedMonth,
          submissionTiming: target.submissionTiming,
        }
      }
    },
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const bootstrapFallback =
    initialPrediction.data?.kind === 'fallback' || initialPrediction.isError
  const bootstrapSettled =
    initialPrediction.data?.kind === 'seeded' || bootstrapFallback
  const bootstrapPending = !bootstrapSettled && !initialPrediction.isPaused

  const metadata = useJBQuery<LatestMetadataResponse>({
    queryKey: ['immigration stats', 'latest'],
    queryFn: ({ signal }) =>
      fetchJson<LatestMetadataResponse>('/api/meta/latest', signal),
    enabled: bootstrapSettled,
    ...refreshOptions,
  })
  const latest = metadata.data
  const publicationDate = latest && DateTime.fromISO(latest.latest_month)
  const latestMonth = publicationDate?.isValid ? publicationDate : null
  const reportingMonth = latestMonth?.toFormat('MMMM yyyy')

  // Keep the initial selection tied to the first published cutoff. The form can already hold
  // draft edits and refreshes should advance only the forecast's reporting cutoff.
  if (!initialSelection) {
    if (initialPrediction.data?.kind === 'seeded') {
      setInitialSelection(initialPrediction.data.initialSelection)
    } else if (bootstrapFallback && latestMonth) {
      const fallbackLocation =
        initialPrediction.data?.kind === 'fallback'
          ? initialPrediction.data.location
          : initialDetails.location
      const fallbackApplicationType =
        initialPrediction.data?.kind === 'fallback'
          ? initialPrediction.data.application_type
          : initialDetails.application_type
      const fallbackSubmittedMonth =
        initialPrediction.data?.kind === 'fallback'
          ? initialPrediction.data.submittedMonth
          : undefined
      const fallbackTiming =
        initialPrediction.data?.kind === 'fallback'
          ? initialPrediction.data.submissionTiming
          : undefined
      const date = fallbackSubmittedMonth
        ? DateTime.min(latestMonth, fallbackSubmittedMonth)
        : DateTime.min(latestMonth, DateTime.now().startOf('year'))
      const filters = toFilters({
        location: fallbackLocation,
        application_type: fallbackApplicationType,
        date,
        submission_timing: fallbackTiming,
      })
      if (filters) setInitialSelection({ date, filters })
    }
  }
  const submitted = selection ?? initialSelection?.filters
  const draft = toFilters({
    location: draftLocation,
    application_type: draftApplicationType,
    date:
      draftDate === undefined ? (initialSelection?.date ?? null) : draftDate,
    submission_timing: draftTiming,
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
              location: submitted.location,
              application_type: submitted.application_type,
              submitted_from: submitted.submitted_from,
              stats_to: latest.latest_date,
            })
            if (submitted.submission_timing) {
              params.set('submission_timing', submitted.submission_timing)
            }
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
  const hasV2Chart =
    result?.forecastV2?.burnDownBands.some(
      ({ remainingActual, remainingP20, remainingP50, remainingP80 }) =>
        [remainingActual, remainingP20, remainingP50, remainingP80].some(
          Number.isFinite
        )
    ) ?? false
  const hasLegacyChart =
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
  const hasChart = hasV2Chart || hasLegacyChart

  const handleFormSubmit = (formData: PredictionFormData) => {
    const filters = toFilters(formData)
    if (!filters || !latest) return
    if (typeof window !== 'undefined') {
      const shareQuery = buildForecastShareQuery(filters)
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}?${shareQuery}`
      )
    }
    void queryClient.invalidateQueries({
      queryKey: ['prediction', filters, latest.latest_date],
    })
    setSelection(filters)
    forecastHeading.current?.focus()
  }

  const handleSubmissionTimingChange = (nextTiming: SubmissionTiming) => {
    if (!submitted || !latest) return
    const nextFilters: SubmittedFilters = {
      ...submitted,
      submission_timing: nextTiming,
    }
    setSelection(nextFilters)
  }

  const shareQuery = submitted ? buildForecastShareQuery(submitted) : undefined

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

  const activeTiming: SubmissionTiming =
    draftTiming ??
    submitted?.submission_timing ??
    result?.forecastV2?.submissionTiming ??
    'mid'

  return (
    <div className="forecast-workspace">
      <ForecastPanel
        headingRef={forecastHeading}
        hasChart={hasChart}
        activity={activity}
        applicationType={applicationType}
        applicationTypeValue={submitted?.application_type}
        submittedLabel={draftDiffers ? submittedLabel : undefined}
        shareQuery={shareQuery}
        reportingMonth={reportingMonth}
        publicationStatus={
          reportingMonth
            ? 'ready'
            : metadata.isFetching
              ? 'checking'
              : initialPrediction.isPaused || metadata.isPaused
                ? 'paused'
                : bootstrapPending
                  ? 'loading'
                  : 'unavailable'
        }
        result={result}
        isFetching={prediction.isFetching || bootstrapPending}
        isPaused={prediction.isPaused || initialPrediction.isPaused}
        error={prediction.error}
        onRetry={() => void prediction.refetch()}
        form={
          <PredictionForm
            form={form}
            onFormSubmit={handleFormSubmit}
            latestMonth={latestMonth}
            initialDate={initialSelection?.date ?? null}
            showSubmissionTiming={Boolean(
              result?.forecastV2 || submitted?.submission_timing
            )}
            submissionTiming={activeTiming}
            onSubmissionTimingChange={handleSubmissionTimingChange}
          />
        }
        publicationNotice={
          <div className={showPublicationNotice ? 'source-status' : 'sr-only'}>
            <p role="status" data-testid="publication-status">
              {metadata.isFetching || bootstrapPending
                ? reportingMonth
                  ? `Data through ${reportingMonth} · Checking for updates…`
                  : 'Checking the latest published month…'
                : reportingMonth
                  ? `Data through ${reportingMonth}`
                  : initialPrediction.isPaused || metadata.isPaused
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
              <BurnDownChart
                burnDownData={result.burnDownData}
                burnDownBands={result.forecastV2?.burnDownBands}
              />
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
