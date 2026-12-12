import { NextRequest, NextResponse } from 'next/server'
import { BackendProxyError, fetchBackendJson } from '@/utils/backendProxy'
import { rateLimitProxyRequest } from '@/utils/proxyRateLimit'

export const runtime = 'nodejs'

const noStoreHeaders = { 'Cache-Control': 'no-store' }

type PushSubscriptionPayload = {
  endpoint: string
  keys: {
    p256dh: string
    auth: string
  }
  location?: string
  application_type?: string
}

function isValidEndpoint(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return trimmed.startsWith('https://') && trimmed.length <= 2048
}

function parseSubscribePayload(body: unknown): PushSubscriptionPayload | null {
  if (!body || typeof body !== 'object') return null
  const record = body as Record<string, unknown>
  if (!isValidEndpoint(record.endpoint)) return null

  const keys = record.keys
  if (!keys || typeof keys !== 'object') return null
  const keyRecord = keys as Record<string, unknown>
  if (
    typeof keyRecord.p256dh !== 'string' ||
    !keyRecord.p256dh.trim() ||
    typeof keyRecord.auth !== 'string' ||
    !keyRecord.auth.trim()
  ) {
    return null
  }

  const payload: PushSubscriptionPayload = {
    endpoint: record.endpoint.trim(),
    keys: {
      p256dh: keyRecord.p256dh.trim(),
      auth: keyRecord.auth.trim(),
    },
  }

  if (typeof record.location === 'string' && record.location.trim()) {
    payload.location = record.location.trim()
  }
  if (
    typeof record.application_type === 'string' &&
    record.application_type.trim()
  ) {
    payload.application_type = record.application_type.trim()
  }

  return payload
}

export async function POST(request: NextRequest) {
  const rateLimitResponse = rateLimitProxyRequest(request, 'push-subscribe')
  if (rateLimitResponse) {
    rateLimitResponse.headers.set('Cache-Control', 'no-store')
    return rateLimitResponse
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { detail: { code: 'invalid_json' } },
      { status: 400, headers: noStoreHeaders }
    )
  }

  const payload = parseSubscribePayload(body)
  if (!payload) {
    return NextResponse.json(
      { detail: { code: 'invalid_push_subscription' } },
      { status: 400, headers: noStoreHeaders }
    )
  }

  try {
    const data = await fetchBackendJson<Record<string, unknown>>(
      '/push/subscribe',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    )
    return NextResponse.json(data, { status: 201, headers: noStoreHeaders })
  } catch (error) {
    if (error instanceof BackendProxyError) {
      return NextResponse.json(error.body, {
        status: error.status,
        headers: noStoreHeaders,
      })
    }

    return NextResponse.json(
      { detail: { code: 'backend_proxy_error' } },
      { status: 502, headers: noStoreHeaders }
    )
  }
}

export async function DELETE(request: NextRequest) {
  const rateLimitResponse = rateLimitProxyRequest(request, 'push-subscribe')
  if (rateLimitResponse) {
    rateLimitResponse.headers.set('Cache-Control', 'no-store')
    return rateLimitResponse
  }

  let endpoint: string | null = request.nextUrl.searchParams.get('endpoint')
  if (!endpoint) {
    try {
      const body = (await request.json()) as Record<string, unknown> | null
      if (body && typeof body.endpoint === 'string') {
        endpoint = body.endpoint
      }
    } catch {
      endpoint = null
    }
  }

  if (!isValidEndpoint(endpoint)) {
    return NextResponse.json(
      { detail: { code: 'invalid_push_subscription' } },
      { status: 400, headers: noStoreHeaders }
    )
  }

  try {
    const data = await fetchBackendJson<Record<string, unknown>>(
      '/push/subscribe',
      {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: endpoint.trim() }),
      }
    )
    return NextResponse.json(data, { status: 200, headers: noStoreHeaders })
  } catch (error) {
    if (error instanceof BackendProxyError) {
      return NextResponse.json(error.body, {
        status: error.status,
        headers: noStoreHeaders,
      })
    }

    return NextResponse.json(
      { detail: { code: 'backend_proxy_error' } },
      { status: 502, headers: noStoreHeaders }
    )
  }
}
