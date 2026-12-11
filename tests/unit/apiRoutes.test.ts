import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

const originalEnv = process.env
const originalFetch = global.fetch

const expectedSuccessCacheControl =
  'public, max-age=60, s-maxage=300, stale-while-revalidate=300'
const expectedErrorCacheControl = 'no-store'

const makeRequest = (url: string, headers: Record<string, string> = {}) =>
  new NextRequest(url, { headers })

afterEach(() => {
  process.env = originalEnv
  global.fetch = originalFetch
  vi.resetModules()
})

describe('frontend proxy route handlers', () => {
  it('sets public Cache-Control on successful metadata responses', async () => {
    process.env = {
      ...originalEnv,
      FRONTEND_PROXY_RATE_LIMIT: '0',
      BACKEND_BASE_URL: 'http://backend.test',
    }
    const payload = {
      latest_month: '2026-09',
      latest_date: '2026-09-01T00:00:00+09:00',
      row_count: 672,
    }
    global.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    )

    const { GET } = await import('@/app/api/meta/latest/route')
    const response = await GET(makeRequest('http://localhost/api/meta/latest'))

    expect(response.status).toBe(200)
    expect(response.headers.get('Cache-Control')).toBe(
      expectedSuccessCacheControl
    )
    await expect(response.json()).resolves.toEqual(payload)
  })

  it('sets public Cache-Control on successful prediction responses including default query without submitted_from', async () => {
    process.env = {
      ...originalEnv,
      FRONTEND_PROXY_RATE_LIMIT: '0',
      BACKEND_BASE_URL: 'http://backend.test',
    }
    const payload = {
      filters: {
        location: 'tokyo',
        application_type: 'permanent_residence',
        submitted_from: '2026-01-01T00:00:00+09:00',
        stats_from: '2025-09-01T00:00:00+09:00',
        stats_to: '2026-09-01T00:00:00+09:00',
      },
      burn_down_data: [],
      predicted_zero_month_average: '2027-05',
      predicted_zero_month_weighted: '2027-04',
      monthly_average: 3502,
      monthly_weighted: 3655,
      latest: {
        latest_month: '2026-09',
        latest_date: '2026-09-01T00:00:00+09:00',
        row_count: 672,
      },
    }
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    )
    global.fetch = fetchMock

    const { GET } = await import('@/app/api/predictions/route')
    const response = await GET(
      makeRequest(
        'http://localhost/api/predictions?location=tokyo&application_type=permanent_residence'
      )
    )

    expect(response.status).toBe(200)
    expect(response.headers.get('Cache-Control')).toBe(
      expectedSuccessCacheControl
    )
    await expect(response.json()).resolves.toEqual(payload)
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      'http://backend.test/predictions?location=tokyo&application_type=permanent_residence'
    )
  })

  it('rejects unknown metadata query parameters before proxying with no-store Cache-Control', async () => {
    process.env = {
      ...originalEnv,
      FRONTEND_PROXY_RATE_LIMIT: '0',
    }

    const { GET } = await import('@/app/api/meta/latest/route')
    const response = await GET(
      makeRequest('http://localhost/api/meta/latest?unexpected=true')
    )

    expect(response.status).toBe(400)
    expect(response.headers.get('Cache-Control')).toBe(
      expectedErrorCacheControl
    )
    await expect(response.json()).resolves.toEqual({
      detail: {
        code: 'unknown_query_parameters',
        parameters: ['unexpected'],
      },
    })
  })

  it('rejects unknown prediction query parameters before proxying with no-store Cache-Control', async () => {
    process.env = {
      ...originalEnv,
      FRONTEND_PROXY_RATE_LIMIT: '0',
    }

    const { GET } = await import('@/app/api/predictions/route')
    const response = await GET(
      makeRequest(
        'http://localhost/api/predictions?location=Tokyo&unexpected=true'
      )
    )

    expect(response.status).toBe(400)
    expect(response.headers.get('Cache-Control')).toBe(
      expectedErrorCacheControl
    )
    await expect(response.json()).resolves.toEqual({
      detail: {
        code: 'unknown_query_parameters',
        parameters: ['unexpected'],
      },
    })
  })

  it('sets no-store Cache-Control on rate-limited responses for both routes', async () => {
    process.env = {
      ...originalEnv,
      FRONTEND_PROXY_RATE_LIMIT: '1',
      FRONTEND_PROXY_RATE_LIMIT_WINDOW_SECONDS: '60',
      BACKEND_BASE_URL: 'http://backend.test',
    }
    global.fetch = vi.fn().mockImplementation(
      async () =>
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
    )

    const metaRoute = await import('@/app/api/meta/latest/route')
    const predictionsRoute = await import('@/app/api/predictions/route')

    await metaRoute.GET(
      makeRequest('http://localhost/api/meta/latest', {
        'x-real-ip': '203.0.113.1',
      })
    )
    const limitedMeta = await metaRoute.GET(
      makeRequest('http://localhost/api/meta/latest', {
        'x-real-ip': '203.0.113.1',
      })
    )
    expect(limitedMeta.status).toBe(429)
    expect(limitedMeta.headers.get('Cache-Control')).toBe(
      expectedErrorCacheControl
    )
    expect(limitedMeta.headers.get('Retry-After')).toBeTruthy()

    await predictionsRoute.GET(
      makeRequest(
        'http://localhost/api/predictions?location=tokyo&application_type=permanent_residence',
        { 'x-real-ip': '203.0.113.2' }
      )
    )
    const limitedPredictions = await predictionsRoute.GET(
      makeRequest(
        'http://localhost/api/predictions?location=tokyo&application_type=permanent_residence',
        { 'x-real-ip': '203.0.113.2' }
      )
    )
    expect(limitedPredictions.status).toBe(429)
    expect(limitedPredictions.headers.get('Cache-Control')).toBe(
      expectedErrorCacheControl
    )
    expect(limitedPredictions.headers.get('Retry-After')).toBeTruthy()
  })

  it('sets no-store Cache-Control on backend proxy errors and unexpected failures', async () => {
    process.env = {
      ...originalEnv,
      FRONTEND_PROXY_RATE_LIMIT: '0',
      BACKEND_BASE_URL: 'http://backend.test',
    }
    global.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: { code: 'upstream_503' } }), {
          status: 503,
          headers: { 'content-type': 'application/json' },
        })
      )
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: { code: 'invalid_filter' } }), {
          status: 422,
          headers: { 'content-type': 'application/json' },
        })
      )
      .mockRejectedValueOnce(new Error('network down'))

    const metaRoute = await import('@/app/api/meta/latest/route')
    const predictionsRoute = await import('@/app/api/predictions/route')

    const metaProxyErr = await metaRoute.GET(
      makeRequest('http://localhost/api/meta/latest')
    )
    expect(metaProxyErr.status).toBe(503)
    expect(metaProxyErr.headers.get('Cache-Control')).toBe(
      expectedErrorCacheControl
    )

    const metaUnexpectedErr = await metaRoute.GET(
      makeRequest('http://localhost/api/meta/latest')
    )
    expect(metaUnexpectedErr.status).toBe(502)
    expect(metaUnexpectedErr.headers.get('Cache-Control')).toBe(
      expectedErrorCacheControl
    )

    const predProxyErr = await predictionsRoute.GET(
      makeRequest(
        'http://localhost/api/predictions?location=tokyo&application_type=permanent_residence'
      )
    )
    expect(predProxyErr.status).toBe(422)
    expect(predProxyErr.headers.get('Cache-Control')).toBe(
      expectedErrorCacheControl
    )

    const predUnexpectedErr = await predictionsRoute.GET(
      makeRequest(
        'http://localhost/api/predictions?location=tokyo&application_type=permanent_residence'
      )
    )
    expect(predUnexpectedErr.status).toBe(502)
    expect(predUnexpectedErr.headers.get('Cache-Control')).toBe(
      expectedErrorCacheControl
    )
  })
})
