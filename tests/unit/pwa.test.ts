import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'
import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import manifest from '@/app/manifest'
import nextConfig from '@/next.config'
import {
  acknowledgeWatchlistSnapshot,
  buildWatchlistHref,
  clearAppBadge,
  computeWatchlistDelta,
  isIosNonStandalone,
  isPushSupported,
  readWatchlist,
  removeWatchlistItem,
  setAppBadge,
  shareForecast,
  supportsAppBadge,
  upsertWatchlistItem,
  urlBase64ToUint8Array,
  WATCHLIST_STORAGE_KEY,
} from '@/app/_components/pwa'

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
  fetchImpl: (input: Request | string, init?: RequestInit) => Promise<Response>,
  options?: {
    windowClients?: Array<{
      url: string
      focus: ReturnType<typeof vi.fn>
      navigate: ReturnType<typeof vi.fn>
    }>
    withBadgeApi?: boolean
  }
) {
  const listeners = new Map<string, Array<(event: unknown) => void>>()
  const caches = new MockCacheStorage()
  const skipWaiting = vi.fn(async () => {})
  const claim = vi.fn(async () => {})
  const showNotification = vi.fn(async () => {})
  const openWindow = vi.fn(async () => null)
  const matchAll = vi.fn(async () => options?.windowClients ?? [])
  const setAppBadgeMock = vi.fn(async () => {})
  const clearAppBadgeMock = vi.fn(async () => {})

  const selfObj = {
    location: new URL('https://japan-visa-predictions.example/sw.js'),
    addEventListener(type: string, listener: (event: unknown) => void) {
      const existing = listeners.get(type) ?? []
      existing.push(listener)
      listeners.set(type, existing)
    },
    skipWaiting,
    registration: {
      showNotification,
    },
    navigator:
      options?.withBadgeApi === false
        ? {}
        : {
            setAppBadge: setAppBadgeMock,
            clearAppBadge: clearAppBadgeMock,
          },
    clients: {
      claim,
      matchAll,
      openWindow,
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

  const dispatchPush = async (data?: {
    json?: () => unknown
    text?: () => string
  }) => {
    const waiters: Promise<unknown>[] = []
    for (const listener of listeners.get('push') ?? []) {
      listener({
        data,
        waitUntil(promise: Promise<unknown>) {
          waiters.push(promise)
        },
      })
    }
    await Promise.all(waiters)
  }

  const dispatchNotificationClick = async (notification: {
    data?: { url?: string }
    close?: () => void
  }) => {
    const close = notification.close ?? vi.fn()
    const waiters: Promise<unknown>[] = []
    for (const listener of listeners.get('notificationclick') ?? []) {
      listener({
        notification: {
          ...notification,
          close,
        },
        waitUntil(promise: Promise<unknown>) {
          waiters.push(promise)
        },
      })
    }
    await Promise.all(waiters)
    return { close }
  }

  return {
    caches,
    skipWaiting,
    claim,
    showNotification,
    openWindow,
    matchAll,
    setAppBadgeMock,
    clearAppBadgeMock,
    dispatchLifecycle,
    dispatchFetch,
    dispatchPush,
    dispatchNotificationClick,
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

    expect(data.launch_handler).toEqual({
      client_mode: 'focus-existing',
    })

    expect(data.shortcuts).toHaveLength(5)
    expect(data.shortcuts).toEqual([
      expect.objectContaining({
        name: 'Tokyo Permanent Residence',
        url: '/?location=tokyo&application_type=permanent_residence',
      }),
      expect.objectContaining({
        name: 'Osaka Permanent Residence',
        url: '/?location=osaka&application_type=permanent_residence',
      }),
      expect.objectContaining({
        name: 'Tokyo Visa Extension',
        url: '/?location=tokyo&application_type=extension',
      }),
      expect.objectContaining({
        name: 'HSP Points Calculator',
        url: '/calculators/hsp-points',
      }),
      expect.objectContaining({
        name: 'Regional Office Rankings',
        url: '/rankings',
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
    await sw.caches.open('jvp-shell-v1')
    await sw.caches.open('legacy-cache')

    await sw.dispatchLifecycle('install')
    expect(sw.skipWaiting).toHaveBeenCalledTimes(1)
    const shell = await sw.caches.open('jvp-shell-v2')
    expect(await shell.match('/offline')).toBeDefined()
    expect(await shell.match('/manifest.webmanifest')).toBeDefined()

    await sw.dispatchLifecycle('activate')
    expect(sw.claim).toHaveBeenCalledTimes(1)
    expect(await sw.caches.keys()).not.toContain('jvp-shell-v1')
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

    const dataCache = await sw.caches.open('jvp-data-v2')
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

    const shell = await sw.caches.open('jvp-shell-v2')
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

  it('handles push events by showing notification and setting app badge', async () => {
    const sw = createSwHarness(vi.fn(async () => new Response('ok')))

    await sw.dispatchPush({
      json: () => ({
        title: 'April 2026 e-Stat Released',
        body: 'Tokyo PR estimate moved 1 month earlier.',
        url: '/?location=tokyo&application_type=permanent_residence',
        reporting_month: '2026-04',
      }),
    })

    expect(sw.showNotification).toHaveBeenCalledWith(
      'April 2026 e-Stat Released',
      expect.objectContaining({
        body: 'Tokyo PR estimate moved 1 month earlier.',
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        tag: 'jvp-release-2026-04',
        data: {
          url: '/?location=tokyo&application_type=permanent_residence',
          reporting_month: '2026-04',
        },
      })
    )
    expect(sw.setAppBadgeMock).toHaveBeenCalledWith(1)
  })

  it('sanitizes untrusted push URLs and falls back cleanly on malformed push payloads', async () => {
    const sw = createSwHarness(
      vi.fn(async () => new Response('ok')),
      {
        withBadgeApi: false,
      }
    )

    await sw.dispatchPush({
      json: () => ({
        title: 'Update',
        body: 'Check latest stats',
        url: 'https://evil.example/phish',
      }),
    })

    expect(sw.showNotification).toHaveBeenCalledWith(
      'Update',
      expect.objectContaining({
        data: {
          url: '/',
          reporting_month: null,
        },
      })
    )
  })

  it('closes notification, clears badge, and focuses existing window or opens a new window on notificationclick', async () => {
    const focus = vi.fn(async () => {})
    const navigate = vi.fn(async () => {})
    const swWithWindow = createSwHarness(
      vi.fn(async () => new Response('ok')),
      {
        windowClients: [
          {
            url: 'https://japan-visa-predictions.example/',
            focus,
            navigate,
          },
        ],
      }
    )

    const { close } = await swWithWindow.dispatchNotificationClick({
      data: { url: '/?location=osaka&application_type=permanent_residence' },
    })

    expect(close).toHaveBeenCalledTimes(1)
    expect(swWithWindow.clearAppBadgeMock).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledWith(
      'https://japan-visa-predictions.example/?location=osaka&application_type=permanent_residence'
    )
    expect(focus).toHaveBeenCalledTimes(1)
    expect(swWithWindow.openWindow).not.toHaveBeenCalled()

    const swWithoutWindow = createSwHarness(
      vi.fn(async () => new Response('ok')),
      { windowClients: [] }
    )
    await swWithoutWindow.dispatchNotificationClick({
      data: { url: '/rankings' },
    })
    expect(swWithoutWindow.clearAppBadgeMock).toHaveBeenCalledTimes(1)
    expect(swWithoutWindow.openWindow).toHaveBeenCalledWith(
      'https://japan-visa-predictions.example/rankings'
    )
  })
})

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial))
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null
    },
    setItem(key: string, value: string) {
      map.set(key, value)
    },
  }
}

describe('PWA P1 watchlist persistence and delta computation', () => {
  it('supports saving, deduplicating, acknowledging, removing, and calling storage.persist best-effort', () => {
    const storage = createMemoryStorage()
    const persist = vi.fn(async () => true)

    const saved = upsertWatchlistItem(
      {
        location: 'osaka',
        application_type: 'permanent_residence',
        submitted_from: '2025-02-01T00:00:00+09:00',
        lastSeenReportingMonth: 'March 2025',
        lastSeenEstimate: 'June 2025 - July 2025',
        savedAt: '2025-03-28T00:00:00.000Z',
      },
      storage,
      { storage: { persist } }
    )

    expect(saved).toHaveLength(1)
    expect(saved[0]).toMatchObject({
      id: 'osaka::permanent_residence::2025-02',
      location: 'osaka',
      locationLabel: 'Osaka',
      application_type: 'permanent_residence',
      applicationLabel: 'Permanent residence',
      submitted_from: '2025-02',
      lastSeenReportingMonth: 'March 2025',
      lastSeenEstimate: 'June 2025 - July 2025',
    })
    expect(buildWatchlistHref(saved[0])).toBe(
      '/?location=osaka&application_type=permanent_residence&submitted_from=2025-02'
    )
    expect(persist).toHaveBeenCalledTimes(1)

    const updated = acknowledgeWatchlistSnapshot(
      saved[0].id,
      {
        reportingMonth: 'April 2025',
        estimate: 'July 2025 - August 2025',
      },
      storage
    )
    expect(updated[0].lastSeenReportingMonth).toBe('April 2025')
    expect(updated[0].lastSeenEstimate).toBe('July 2025 - August 2025')

    const afterRemove = removeWatchlistItem(saved[0].id, storage)
    expect(afterRemove).toEqual([])
    expect(readWatchlist(storage)).toEqual([])
  })

  it('recovers defensively from corrupted JSON and invalid entries without throwing', () => {
    expect(
      readWatchlist(createMemoryStorage({ [WATCHLIST_STORAGE_KEY]: '{bad' }))
    ).toEqual([])
    expect(
      readWatchlist(createMemoryStorage({ [WATCHLIST_STORAGE_KEY]: '{"a":1}' }))
    ).toEqual([])

    const mixedStorage = createMemoryStorage({
      [WATCHLIST_STORAGE_KEY]: JSON.stringify([
        { location: 'not_an_office', application_type: 'extension' },
        {
          location: 'tokyo',
          application_type: 'extension',
          submitted_from: '2025-01',
          lastSeenReportingMonth: 'March 2025',
          lastSeenEstimate: 'April 2025',
        },
      ]),
    })
    const recovered = readWatchlist(mixedStorage)
    expect(recovered).toHaveLength(1)
    expect(recovered[0].id).toBe('tokyo::extension::2025-01')

    const throwingStorage = {
      getItem() {
        throw new Error('SecurityError')
      },
      setItem() {
        throw new Error('QuotaExceededError')
      },
    }
    expect(readWatchlist(throwingStorage)).toEqual([])
  })

  it('computes Since your last visit deltas accurately across reporting month and estimate shifts', () => {
    const baseline = {
      lastSeenReportingMonth: 'March 2025',
      lastSeenEstimate: 'April 2025 - May 2025',
    }

    expect(
      computeWatchlistDelta(baseline, {
        reportingMonth: 'March 2025',
        estimate: 'April 2025 - May 2025',
      }).hasChanges
    ).toBe(false)

    const bothChanged = computeWatchlistDelta(baseline, {
      reportingMonth: 'April 2025',
      estimate: 'June 2025 - July 2025',
    })
    expect(bothChanged.hasChanges).toBe(true)
    expect(bothChanged.reportingMonthChanged).toBe(true)
    expect(bothChanged.estimateChanged).toBe(true)
    expect(bothChanged.summary).toBe(
      'Estimate moved from April 2025 - May 2025 to June 2025 - July 2025 (April 2025 data)'
    )

    const monthOnly = computeWatchlistDelta(baseline, {
      reportingMonth: 'April 2025',
      estimate: 'April 2025 - May 2025',
    })
    expect(monthOnly.hasChanges).toBe(true)
    expect(monthOnly.summary).toBe(
      'New e-Stat release: April 2025 (was March 2025)'
    )
  })
})

describe('PWA P1 shareForecast helper', () => {
  it('uses navigator.share when supported and ignores AbortError cancellations', async () => {
    const share = vi.fn(async () => {})
    const writeText = vi.fn(async () => {})
    const payload = {
      title: 'Tokyo Permanent residence',
      text: 'Estimated clearance April 2025 - May 2025',
      url: 'https://www.jpvisapredict.com/?location=tokyo&application_type=permanent_residence&submitted_from=2025-03',
    }

    const okResult = await shareForecast(payload, {
      navigator: { share, clipboard: { writeText } },
      document: null,
    })
    expect(okResult).toEqual({ ok: true, method: 'native' })
    expect(share).toHaveBeenCalledWith(payload)
    expect(writeText).not.toHaveBeenCalled()

    const abortErr = Object.assign(new Error('Cancelled'), {
      name: 'AbortError',
    })
    const abortShare = vi.fn(async () => {
      throw abortErr
    })
    const cancelledResult = await shareForecast(payload, {
      navigator: { share: abortShare, clipboard: { writeText } },
      document: null,
    })
    expect(cancelledResult).toEqual({
      ok: false,
      method: 'native',
      cancelled: true,
    })
    expect(writeText).not.toHaveBeenCalled()
  })

  it('falls back to clipboard writeText when navigator.share is unavailable', async () => {
    const writeText = vi.fn(async () => {})
    const payload = {
      title: 'Osaka PR',
      text: 'Forecast',
      url: 'https://www.jpvisapredict.com/?location=osaka&application_type=permanent_residence&submitted_from=2025-02',
    }

    const result = await shareForecast(payload, {
      navigator: { clipboard: { writeText } },
      document: null,
    })
    expect(result).toEqual({ ok: true, method: 'clipboard' })
    expect(writeText).toHaveBeenCalledWith(payload.url)
  })
})

describe('PWA P2 appBadge and push capability helpers', () => {
  it('feature-detects and safely invokes setAppBadge and clearAppBadge', async () => {
    expect(supportsAppBadge({})).toBe(false)
    expect(await setAppBadge(1, {})).toBe(false)
    expect(await clearAppBadge({})).toBe(false)

    const setMock = vi.fn(async () => {})
    const clearMock = vi.fn(async () => {})
    const nav = { setAppBadge: setMock, clearAppBadge: clearMock }

    expect(supportsAppBadge(nav)).toBe(true)
    expect(await setAppBadge(2, nav)).toBe(true)
    expect(setMock).toHaveBeenCalledWith(2)
    expect(await clearAppBadge(nav)).toBe(true)
    expect(clearMock).toHaveBeenCalledTimes(1)

    const failingNav = {
      clearAppBadge: vi.fn(async () => {
        throw new Error('Not supported')
      }),
    }
    expect(await clearAppBadge(failingNav)).toBe(false)
  })

  it('detects push support, iOS non-standalone mode, and decodes base64url VAPID keys', () => {
    expect(
      isPushSupported(
        {
          Notification: {} as typeof Notification,
          PushManager: {},
        },
        { serviceWorker: {} }
      )
    ).toBe(true)
    expect(isPushSupported({}, {})).toBe(false)

    expect(
      isIosNonStandalone(
        { matchMedia: () => ({ matches: false }) },
        {
          userAgent:
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15',
          standalone: false,
        }
      )
    ).toBe(true)

    expect(
      isIosNonStandalone(
        { matchMedia: () => ({ matches: true }) },
        {
          userAgent:
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15',
          standalone: true,
        }
      )
    ).toBe(false)

    expect(
      isIosNonStandalone(
        { matchMedia: () => ({ matches: false }) },
        { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/125.0.0.0' }
      )
    ).toBe(false)

    const bytes = urlBase64ToUint8Array('AQIDBA')
    expect(Array.from(bytes)).toEqual([1, 2, 3, 4])
  })
})

describe('PWA P2 /api/push proxy routes', () => {
  const originalEnv = process.env
  const originalFetch = global.fetch

  afterEach(() => {
    process.env = originalEnv
    global.fetch = originalFetch
    vi.resetModules()
  })

  it('GET /api/push/status proxies status and degrades gracefully on 404/502 with no-store', async () => {
    process.env = {
      ...originalEnv,
      FRONTEND_PROXY_RATE_LIMIT: '0',
      BACKEND_BASE_URL: 'http://backend.test',
    }
    global.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            enabled: true,
            vapid_public_key: 'BEl62iUYgUivxIkv69yViEuiBIa',
            subscription_count: 14,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: 'Not found' }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        })
      )
      .mockRejectedValueOnce(new Error('ECONNREFUSED'))

    const { GET } = await import('@/app/api/push/status/route')

    const enabledRes = await GET(
      new NextRequest('http://localhost/api/push/status')
    )
    expect(enabledRes.status).toBe(200)
    expect(enabledRes.headers.get('Cache-Control')).toBe('no-store')
    await expect(enabledRes.json()).resolves.toEqual({
      enabled: true,
      vapid_public_key: 'BEl62iUYgUivxIkv69yViEuiBIa',
      subscription_count: 14,
    })

    const notFoundFallback = await GET(
      new NextRequest('http://localhost/api/push/status')
    )
    expect(notFoundFallback.status).toBe(200)
    expect(notFoundFallback.headers.get('Cache-Control')).toBe('no-store')
    await expect(notFoundFallback.json()).resolves.toEqual({
      enabled: false,
      vapid_public_key: null,
      subscription_count: 0,
    })

    const offlineFallback = await GET(
      new NextRequest('http://localhost/api/push/status')
    )
    expect(offlineFallback.status).toBe(200)
    await expect(offlineFallback.json()).resolves.toEqual({
      enabled: false,
      vapid_public_key: null,
      subscription_count: 0,
    })
  })

  it('POST and DELETE /api/push/subscribe validate payloads and proxy to backend with no-store', async () => {
    process.env = {
      ...originalEnv,
      FRONTEND_PROXY_RATE_LIMIT: '0',
      BACKEND_BASE_URL: 'http://backend.test',
    }
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ status: 'subscribed', subscription_count: 1 }),
          {
            status: 201,
            headers: { 'content-type': 'application/json' },
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ detail: 'Push notifications disabled' }),
          {
            status: 503,
            headers: { 'content-type': 'application/json' },
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ status: 'unsubscribed', removed: true }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }
        )
      )
    global.fetch = fetchMock

    const { POST, DELETE } = await import('@/app/api/push/subscribe/route')

    const badPost = await POST(
      new NextRequest('http://localhost/api/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({ endpoint: 'http://insecure.example' }),
      })
    )
    expect(badPost.status).toBe(400)
    expect(badPost.headers.get('Cache-Control')).toBe('no-store')

    const validPost = await POST(
      new NextRequest('http://localhost/api/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({
          endpoint: 'https://push.example/sub/123',
          keys: { p256dh: 'key-p256dh', auth: 'key-auth' },
          location: 'tokyo',
          application_type: 'permanent_residence',
        }),
      })
    )
    expect(validPost.status).toBe(201)
    expect(validPost.headers.get('Cache-Control')).toBe('no-store')
    await expect(validPost.json()).resolves.toEqual({
      status: 'subscribed',
      subscription_count: 1,
    })

    const disabledPost = await POST(
      new NextRequest('http://localhost/api/push/subscribe', {
        method: 'POST',
        body: JSON.stringify({
          endpoint: 'https://push.example/sub/123',
          keys: { p256dh: 'key-p256dh', auth: 'key-auth' },
        }),
      })
    )
    expect(disabledPost.status).toBe(503)
    expect(disabledPost.headers.get('Cache-Control')).toBe('no-store')

    const validDelete = await DELETE(
      new NextRequest('http://localhost/api/push/subscribe', {
        method: 'DELETE',
        body: JSON.stringify({ endpoint: 'https://push.example/sub/123' }),
      })
    )
    expect(validDelete.status).toBe(200)
    expect(validDelete.headers.get('Cache-Control')).toBe('no-store')
    await expect(validDelete.json()).resolves.toEqual({
      status: 'unsubscribed',
      removed: true,
    })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })
})
