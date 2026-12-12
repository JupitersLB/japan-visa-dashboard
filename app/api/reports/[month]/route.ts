import { NextRequest, NextResponse } from 'next/server'
import { isValidReportMonth } from '@/app/_components/reports/reportContent'
import { BackendProxyError, fetchBackendJson } from '@/utils/backendProxy'
import { rateLimitProxyRequest } from '@/utils/proxyRateLimit'

export const runtime = 'nodejs'
const fiveMinutesInSeconds = 5 * 60
const cacheTtlMs =
  Number(process.env.REPORTS_PROXY_CACHE_SECONDS || fiveMinutesInSeconds) * 1000
const successCacheControl =
  'public, max-age=60, s-maxage=300, stale-while-revalidate=300'
const errorCacheControl = 'no-store'

type RouteContext = {
  params: Promise<{
    month: string
  }>
}

export async function GET(request: NextRequest, context: RouteContext) {
  const rateLimitResponse = rateLimitProxyRequest(request, 'report-detail')
  if (rateLimitResponse) {
    rateLimitResponse.headers.set('Cache-Control', errorCacheControl)
    return rateLimitResponse
  }

  const unknownParameters = Array.from(request.nextUrl.searchParams.keys())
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

  const { month } = await context.params
  if (!isValidReportMonth(month)) {
    return NextResponse.json(
      {
        detail: {
          code: 'invalid_report_month',
          month,
        },
      },
      { status: 400, headers: { 'Cache-Control': errorCacheControl } }
    )
  }

  try {
    const data = await fetchBackendJson<unknown>(
      `/reports/${encodeURIComponent(month)}`,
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
