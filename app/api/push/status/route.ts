import { NextRequest, NextResponse } from 'next/server'
import { BackendProxyError, fetchBackendJson } from '@/utils/backendProxy'
import { rateLimitProxyRequest } from '@/utils/proxyRateLimit'

export const runtime = 'nodejs'

const noStoreHeaders = { 'Cache-Control': 'no-store' }

export type PushStatusResponse = {
  enabled: boolean
  vapid_public_key: string | null
  subscription_count: number
}

const disabledPushStatus: PushStatusResponse = {
  enabled: false,
  vapid_public_key: null,
  subscription_count: 0,
}

export async function GET(request: NextRequest) {
  const rateLimitResponse = rateLimitProxyRequest(request, 'push-status')
  if (rateLimitResponse) {
    rateLimitResponse.headers.set('Cache-Control', 'no-store')
    return rateLimitResponse
  }

  try {
    const data = await fetchBackendJson<PushStatusResponse>(
      '/push/status',
      {},
      { cacheTtlMs: 0 }
    )
    return NextResponse.json(
      {
        enabled: Boolean(data?.enabled),
        vapid_public_key:
          typeof data?.vapid_public_key === 'string' && data.vapid_public_key
            ? data.vapid_public_key
            : null,
        subscription_count:
          typeof data?.subscription_count === 'number'
            ? data.subscription_count
            : 0,
      },
      { headers: noStoreHeaders }
    )
  } catch (error) {
    if (
      error instanceof BackendProxyError &&
      error.status !== 404 &&
      error.status !== 502 &&
      error.status !== 503 &&
      error.status !== 504
    ) {
      return NextResponse.json(error.body, {
        status: error.status,
        headers: noStoreHeaders,
      })
    }

    return NextResponse.json(disabledPushStatus, {
      status: 200,
      headers: noStoreHeaders,
    })
  }
}
