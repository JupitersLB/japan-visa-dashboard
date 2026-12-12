import { NextRequest, NextResponse } from 'next/server'
import { fetchBackendJson, BackendProxyError } from '@/utils/backendProxy'
import type { BackendApprovalRatesResponse } from '@/utils/backendApi'
import { rateLimitProxyRequest } from '@/utils/proxyRateLimit'

export const runtime = 'nodejs'
const fiveMinutesInSeconds = 5 * 60
const cacheTtlMs =
  Number(
    process.env.APPROVAL_RATES_PROXY_CACHE_SECONDS || fiveMinutesInSeconds
  ) * 1000
const successCacheControl =
  'public, max-age=60, s-maxage=300, stale-while-revalidate=300'
const errorCacheControl = 'no-store'

const allowedQueryParameters = new Set([
  'application_type',
  'location',
  'window_months',
])

export async function GET(request: NextRequest) {
  const rateLimitResponse = rateLimitProxyRequest(request, 'approval-rates')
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

  const queryString = request.nextUrl.searchParams.toString()
  const backendPath = queryString
    ? `/approval-rates?${queryString}`
    : '/approval-rates'

  try {
    const data = await fetchBackendJson<BackendApprovalRatesResponse>(
      backendPath,
      {},
      { cacheTtlMs }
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
