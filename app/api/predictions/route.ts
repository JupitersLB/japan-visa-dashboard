import { NextRequest, NextResponse } from 'next/server'
import { fetchBackendJson, BackendProxyError } from '@/utils/backendProxy'
import { BackendPredictionResponse } from '@/utils/backendApi'
import { rateLimitProxyRequest } from '@/utils/proxyRateLimit'

export const runtime = 'nodejs'
const fiveMinutesInSeconds = 5 * 60
const cacheTtlMs =
  Number(process.env.PREDICTIONS_PROXY_CACHE_SECONDS || fiveMinutesInSeconds) *
  1000
const successCacheControl =
  'public, max-age=60, s-maxage=300, stale-while-revalidate=300'
const errorCacheControl = 'no-store'

const allowedQueryParameters = new Set([
  'location',
  'application_type',
  'submitted_from',
  'stats_from',
  'stats_to',
  'submission_timing',
])

const allowedSubmissionTimings = new Set(['early', 'mid', 'late'])

export async function GET(request: NextRequest) {
  const rateLimitResponse = rateLimitProxyRequest(request, 'predictions')
  if (rateLimitResponse) {
    rateLimitResponse.headers.set('Cache-Control', errorCacheControl)
    return rateLimitResponse
  }

  const unknownParameters = Array.from(
    request.nextUrl.searchParams.keys()
  ).filter((parameter) => !allowedQueryParameters.has(parameter))

  if (unknownParameters.length > 0) {
    return NextResponse.json(
      {
        detail: {
          code: 'unknown_query_parameters',
          parameters: unknownParameters,
        },
      },
      { status: 400, headers: { 'Cache-Control': errorCacheControl } }
    )
  }

  const submissionTiming = request.nextUrl.searchParams.get('submission_timing')
  if (
    submissionTiming !== null &&
    !allowedSubmissionTimings.has(submissionTiming)
  ) {
    return NextResponse.json(
      {
        detail: {
          code: 'invalid_submission_timing',
          allowed: ['early', 'mid', 'late'],
        },
      },
      { status: 400, headers: { 'Cache-Control': errorCacheControl } }
    )
  }

  const queryString = request.nextUrl.searchParams.toString()
  const backendPath = queryString
    ? `/predictions?${queryString}`
    : '/predictions'

  try {
    const data = await fetchBackendJson<BackendPredictionResponse>(
      backendPath,
      {},
      {
        cacheTtlMs,
      }
    )
    return NextResponse.json(data, {
      headers: { 'Cache-Control': successCacheControl },
    })
  } catch (error) {
    if (error instanceof BackendProxyError) {
      return NextResponse.json(error.body, {
        status: error.status,
        headers: { 'Cache-Control': errorCacheControl },
      })
    }

    return NextResponse.json(
      {
        detail: {
          code: 'backend_proxy_error',
        },
      },
      { status: 502, headers: { 'Cache-Control': errorCacheControl } }
    )
  }
}
