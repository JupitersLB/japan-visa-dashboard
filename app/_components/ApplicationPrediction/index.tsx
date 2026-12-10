'use client'

import React, { FC, useState } from 'react'
import { skipToken, useQueryClient } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import { PredictedData, PredictionFormData } from '@/utils/types'
import { useJBQuery } from '../queryWrappers'
import { BurnDownChart } from './BurnDownChart'
import { PredictionForm } from './PredictionForm'
import { PredictionDisplay } from './PredictionDate'
import { WaitForLoad } from '../WaitForLoad'
import { DateGraphSkeleton } from './DateGraphSkeleton'
import {
  BackendPredictionResponse,
  LatestMetadataResponse,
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
  location: string
  application_type: string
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

export const ApplicationPrediction: FC = () => {
  const queryClient = useQueryClient()
  const [submitted, setSubmitted] = useState<SubmittedFilters | null>(null)
  const metadata = useJBQuery<LatestMetadataResponse>({
    queryKey: ['immigration stats', 'latest'],
    queryFn: ({ signal }) =>
      fetchJson<LatestMetadataResponse>('/api/meta/latest', signal),
    ...refreshOptions,
  })
  const latest = metadata.data
  const latestMonth = latest ? DateTime.fromISO(latest.latest_month) : null

  const {
    data: prediction,
    error: predictionError,
    isLoading: isLoadingPrediction,
  } = useJBQuery<PredictedData>({
    queryKey: ['prediction', submitted, latest?.latest_date],
    queryFn:
      submitted && latest
        ? async ({ signal }) => {
            const params = new URLSearchParams({
              ...submitted,
              stats_to: latest.latest_date,
            })
            const data = await fetchJson<BackendPredictionResponse>(
              `/api/predictions?${params}`,
              signal
            )
            return mapPredictionResponse(data)
          }
        : skipToken,
    ...refreshOptions,
    retry: false,
  })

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

  const predictionErrorMessage =
    predictionError?.cause === 504
      ? 'The prediction request timed out. Please try again.'
      : 'The prediction request failed. Please try again.'

  return (
    <div className="flex w-full flex-col items-center justify-center h-full bg-background text-foreground md:p-8">
      <div className="w-full flex flex-col md:grid md:grid-cols-3 gap-4 md:gap-8">
        <div className="col-span-1 bg-neutral p-6 rounded-lg">
          <PredictionForm
            onFormSubmit={handleFormSubmit}
            latestMonth={latestMonth}
          />
          <p className="mt-4 text-sm" role="status">
            {latestMonth ? (
              <>
                Data through {latestMonth.toFormat('MMMM yyyy')} ·{' '}
                <a
                  className="underline"
                  href="https://www.e-stat.go.jp/dbview?sid=0003449073"
                >
                  e-Stat
                </a>
              </>
            ) : (
              !metadata.isError && 'Checking the latest published month…'
            )}
          </p>
          {metadata.isError && (
            <p role="alert" className="mt-2 text-sm">
              Couldn’t check the latest published month.{' '}
              <button
                className="underline"
                onClick={() => void metadata.refetch()}
              >
                Retry
              </button>
            </p>
          )}
          {predictionError && (
            <p
              role="alert"
              data-testid="prediction-error"
              className="mt-4 text-sm text-red-400"
            >
              {predictionErrorMessage}
            </p>
          )}
        </div>

        <WaitForLoad
          isLoading={isLoadingPrediction}
          loadingComponent={<DateGraphSkeleton />}
        >
          <div className="col-span-2 flex flex-col gap-4">
            <div className="bg-neutral p-6 rounded-lg">
              <PredictionDisplay
                averagePrediction={
                  prediction?.predictedZeroMonthAverage || null
                }
                weightedPrediction={
                  prediction?.predictedZeroMonthWeighted || null
                }
              />
            </div>
            <div className="bg-neutral p-6 rounded-lg h-96">
              <BurnDownChart burnDownData={prediction?.burnDownData || []} />
            </div>
          </div>
        </WaitForLoad>
      </div>
    </div>
  )
}
