import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

import manifest from '@/app/manifest'
import nextConfig from '@/next.config'

const swSourcePath = join(process.cwd(), 'public', 'sw.js')

class MockCache {
  private readonly store = new Map<string, Response>()

  private keyFor(request: Request | string): string {
    return typeof request === 'string' ? request : request.url
  }

  async put(request: Request | string, response: Response): Promise<void> {
    this.store.set(this.keyFor(request), response.clone())
  }

  async match(request: Request | string): Promise<Response | undefined> {
    const direct = this.store.get(this.keyFor(request))
    if (direct) return direct.clone()
    if (typeof request !== 'string') {
      const url = new URL(request.url)
      const byPath = this.store.get(`${url.pathname}${url.search}`)
      if (byPath) return byPath.clone()
    }
    return undefined
  }

  keysList(): string[] {
    return Array.from(this.store.keys())
  }
}

class MockCacheStorage {
  readonly buckets = new Map<string, MockCache>()

  async open(name: string): Promise<MockCache> {
    let bucket = this.buckets.get(name)
    if (!bucket) {
      bucket = new MockCache()
      this.buckets.set(name, bucket)
    }
    return bucket
  }

  async keys(): Promise<string[]> {
    return Array.from(this.buckets.keys())
  }

  async delete(name: string): Promise<boolean> {
    return this.buckets.delete(name)
  }

  async match(request: Request | string): Promise<Response | undefined> {
    for (const bucket of this.buckets.values()) {
      const hit = await bucket.match(request)
      if (hit) return hit
    }
    return undefined
  }
}

function createSwHarness(
  fetchImpl: (input: Request | string, init?: RequestInit) => Promise<Response>
) {
  const listeners = new Map<string, Array<(event: unknown) => void>>()
  const caches = new MockCacheStorage()
  const skipWaiting = vi.fn(async () => {})
  const claim = vi.fn(async () => {})

  const selfObj = {
    location: new URL('https://japan-visa-predictions.example/sw.js'),
    addEventListener(type: string, listener: (event: unknown) => void) {
      const existing = listeners.get(type) ?? []
      existing.push(listener)
      listeners.set(type, existing)
    },
    skipWaiting,
    clients: {
      claim,
    },
  }

  const context = vm.createContext({
    self: selfObj,
    caches,
    fetch: fetchImpl,
    Response,
    Request,
    Headers,
    URL,
    Promise,
  })

  const swSource = readFileSync(swSourcePath, 'utf8')
  vm.runInContext(swSource, context, { filename: 'public/sw.js' })

  const dispatchLifecycle = async (type: 'install' | 'activate') => {
    const waiters: Promise<unknown>[] = []
    for (const listener of listeners.get(type) ?? []) {
      listener({
        waitUntil(promise: Promise<unknown>) {
          waiters.push(promise)
        },
      })
    }
    await Promise.all(waiters)
  }

  const dispatchFetch = async (request: {
    url: string
    method?: string
    mode?: string
  }) => {
    let handled = false
    let responsePromise: Promise<Response> | undefined
    const waiters: Promise<unknown>[] = []
    const reqObj = {
      url: request.url,
      method: request.method ?? 'GET',
      mode: request.mode ?? 'cors',
    }
    for (const listener of listeners.get('fetch') ?? []) {
      listener({
        request: reqObj,
        respondWith(promise: Promise<Response>) {
          handled = true
          responsePromise = Promise.resolve(promise)
        },
        waitUntil(promise: Promise<unknown>) {
          waiters.push(promise)
        },
      })
    }
    const response = responsePromise ? await responsePromise : undefined
    await Promise.all(waiters)
    return { handled, response }
  }

  return {
    caches,
    skipWaiting,
    claim,
    dispatchLifecycle,
    dispatchFetch,
  }
}

describe('PWA manifest contract', () => {
  it('returns required Japan Visa Predictions PWA metadata, icons, and shortcuts', () => {
    const data = manifest()

    expect(data.name).toBe('Japan Visa Predictions')
    expect(data.short_name).toBe('JP Visa Predict')
    expect(data.description).toContain('e-Stat')
    expect(data.id).toBe('/')
    expect(data.start_url).toBe('/')
    expect(data.scope).toBe('/')
    expect(data.display).toBe('standalone')
    expect(data.orientation).toBe('portrait-primary')
    expect(data.background_color).toBe('#100f1c')
    expect(data.theme_color).toBe('#100f1c')
    expect(data.categories).toEqual(['utilities', 'productivity', 'travel'])

    expect(data.icons).toEqual([
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ])

    expect(data.shortcuts).toEqual([
      expect.objectContaining({
        name: 'Tokyo Permanent Residence',
        url: '/?location=tokyo&application_type=permanent_residence',
      }),
      expect.objectContaining({
        name: 'Osaka Permanent Residence',
        url: '/?location=osaka&application_type=permanent_residence',
      }),
    ])
  })
})

describe('next.config.ts PWA headers', () => {
  it('serves /sw.js with strict no-cache and JS headers and /manifest.webmanifest cleanly', async () => {
    expect(typeof nextConfig.headers).toBe('function')
    const rules = await nextConfig.headers!()

    const swRule = rules.find((rule) => rule.source === '/sw.js')
    expect(swRule).toBeDefined()
    expect(swRule?.headers).toEqual(
      expect.arrayContaining([
        {
          key: 'Content-Type',
          value: 'application/javascript; charset=utf-8',
        },
        {
          key: 'Cache-Control',
          value: 'no-cache, no-store, must-revalidate',
        },
        {
          key: 'Service-Worker-Allowed',
          value: '/',
        },
      ])
    )

    const manifestRule = rules.find(
      (rule) => rule.source === '/manifest.webmanifest'
    )
    expect(manifestRule).toBeDefined()
    expect(manifestRule?.headers).toEqual(
      expect.arrayContaining([
        {
          key: 'Content-Type',
          value: 'application/manifest+json; charset=utf-8',
        },
      ])
    )
  })
})

describe('public/sw.js caching and lifecycle contract', () => {
  it('precaches /offline and /manifest.webmanifest on install and prunes old caches on activate', async () => {
    const fetchMock = vi.fn(async (input: Request | string) => {
      const target = typeof input === 'string' ? input : input.url
      if (target === '/offline') {
        return new Response('<html><body>Offline</body></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        })
      }
      return new Response('{"name":"Japan Visa Predictions"}', {
        status: 200,
        headers: { 'Content-Type': 'application/manifest+json' },
      })
    })

    const sw = createSwHarness(fetchMock)
    await sw.caches.open('jvp-shell-v0')
    await sw.caches.open('legacy-cache')

    await sw.dispatchLifecycle('install')
    expect(sw.skipWaiting).toHaveBeenCalledTimes(1)
    const shell = await sw.caches.open('jvp-shell-v1')
    expect(await shell.match('/offline')).toBeDefined()
    expect(await shell.match('/manifest.webmanifest')).toBeDefined()

    await sw.dispatchLifecycle('activate')
    expect(sw.claim).toHaveBeenCalledTimes(1)
    expect(await sw.caches.keys()).not.toContain('jvp-shell-v0')
    expect(await sw.caches.keys()).not.toContain('legacy-cache')
  })

  it('ignores non-GET, cross-origin, and /sw.js requests', async () => {
    const fetchMock = vi.fn(async () => new Response('ok', { status: 200 }))
    const sw = createSwHarness(fetchMock)

    const postResult = await sw.dispatchFetch({
      url: 'https://japan-visa-predictions.example/api/predictions',
      method: 'POST',
    })
    expect(postResult.handled).toBe(false)

    const crossOriginResult = await sw.dispatchFetch({
      url: 'https://other-origin.example/api/predictions',
      method: 'GET',
    })
    expect(crossOriginResult.handled).toBe(false)

    const swSelfResult = await sw.dispatchFetch({
      url: 'https://japan-visa-predictions.example/sw.js',
      method: 'GET',
    })
    expect(swSelfResult.handled).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('caches 200 API responses for offline fallback and never caches 4xx/5xx API errors', async () => {
    let mode: 'ok' | 'server-error' | 'bad-request' | 'offline' = 'ok'
    const fetchMock = vi.fn(async () => {
      if (mode === 'offline') {
        throw new TypeError('Failed to fetch')
      }
      if (mode === 'server-error') {
        return new Response(JSON.stringify({ detail: 'boom' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      if (mode === 'bad-request') {
        return new Response(JSON.stringify({ detail: 'invalid' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return new Response(
        JSON.stringify({ predicted_zero_month_average: '2026-06' }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    })

    const sw = createSwHarness(fetchMock)
    const okUrl =
      'https://japan-visa-predictions.example/api/predictions?location=tokyo'
    const error500Url =
      'https://japan-visa-predictions.example/api/predictions?location=osaka'
    const error400Url =
      'https://japan-visa-predictions.example/api/predictions?location=bad'

    // 1. Successful 200 response gets cached
    const okRes = await sw.dispatchFetch({ url: okUrl })
    expect(okRes.handled).toBe(true)
    expect(okRes.response?.status).toBe(200)

    // 2. 500 and 400 responses are returned directly and NEVER cached
    mode = 'server-error'
    const err500Res = await sw.dispatchFetch({ url: error500Url })
    expect(err500Res.response?.status).toBe(500)

    mode = 'bad-request'
    const err400Res = await sw.dispatchFetch({ url: error400Url })
    expect(err400Res.response?.status).toBe(400)

    const dataCache = await sw.caches.open('jvp-data-v1')
    expect(dataCache.keysList()).toEqual([okUrl])

    // 3. Offline: cached 200 serves with X-Offline-Cache: true; uncached/errored returns 503 JSON
    mode = 'offline'
    const offlineHit = await sw.dispatchFetch({ url: okUrl })
    expect(offlineHit.response?.status).toBe(200)
    expect(offlineHit.response?.headers.get('X-Offline-Cache')).toBe('true')
    expect(await offlineHit.response?.json()).toEqual({
      predicted_zero_month_average: '2026-06',
    })

    const offlineMiss = await sw.dispatchFetch({ url: error500Url })
    expect(offlineMiss.response?.status).toBe(503)
    expect(await offlineMiss.response?.json()).toEqual({
      error: 'Offline and no cached forecast available.',
    })
  })

  it('serves cached page then /offline fallback on offline HTML navigation', async () => {
    let offline = false
    const fetchMock = vi.fn(async (input: Request | string) => {
      const target = typeof input === 'string' ? input : input.url
      if (offline) throw new TypeError('Network unavailable')
      if (target === '/offline') {
        return new Response('<html><body>Branded Offline Page</body></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        })
      }
      if (target === '/manifest.webmanifest') {
        return new Response('{}', { status: 200 })
      }
      return new Response('<html><body>Home Dashboard</body></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      })
    })

    const sw = createSwHarness(fetchMock)
    await sw.dispatchLifecycle('install')

    const homeUrl = 'https://japan-visa-predictions.example/'
    const firstVisit = await sw.dispatchFetch({
      url: homeUrl,
      mode: 'navigate',
    })
    expect(await firstVisit.response?.text()).toContain('Home Dashboard')

    offline = true

    const cachedVisit = await sw.dispatchFetch({
      url: homeUrl,
      mode: 'navigate',
    })
    expect(await cachedVisit.response?.text()).toContain('Home Dashboard')

    const uncachedVisit = await sw.dispatchFetch({
      url: 'https://japan-visa-predictions.example/never-visited',
      mode: 'navigate',
    })
    expect(await uncachedVisit.response?.text()).toContain(
      'Branded Offline Page'
    )
  })

  it('strips external script and stylesheet tags when precaching /offline while preserving data-offline-keep inline retry script and precaching /', async () => {
    const fetchMock = vi.fn(async (input: Request | string) => {
      const target = typeof input === 'string' ? input : input.url
      if (target === '/offline') {
        return new Response(
          '<!doctype html><html><head><link rel="stylesheet" href="/_next/static/css/app.css"/><script src="/_next/static/chunks/main-app.js"></script></head><body><style>body{background:#100f1c}</style><main><form id="offline-retry-form" method="get"><button type="submit">Try again</button></form><script data-offline-keep="true">window.location.reload()</script></main><script>self.__next_f.push([1,"x"])</script></body></html>',
          {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          }
        )
      }
      if (target === '/') {
        return new Response('<html><body>Cached Home Shell</body></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        })
      }
      return new Response('{}', { status: 200 })
    })

    const sw = createSwHarness(fetchMock)
    await sw.dispatchLifecycle('install')

    const shell = await sw.caches.open('jvp-shell-v1')
    const cachedHome = await shell.match('/')
    expect(await cachedHome?.text()).toContain('Cached Home Shell')

    const cachedOffline = await shell.match('/offline')
    const html = await cachedOffline?.text()
    expect(html).toContain('<style>body{background:#100f1c}</style>')
    expect(html).toContain('Try again')
    expect(html).toContain('data-offline-keep="true"')
    expect(html).not.toContain('/_next/static/chunks/main-app.js')
    expect(html).not.toContain('self.__next_f')
    expect(html).not.toContain('rel="stylesheet"')
  })
})
