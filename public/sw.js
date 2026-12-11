const SHELL_CACHE = 'jvp-shell-v1'
const DATA_CACHE = 'jvp-data-v1'
const STATIC_CACHE = 'jvp-static-v1'
const CACHE_ALLOWLIST = [SHELL_CACHE, DATA_CACHE, STATIC_CACHE]

const PRECACHE_URLS = ['/', '/offline', '/manifest.webmanifest']
const API_PATHS = ['/api/predictions', '/api/meta/latest']
const STATIC_PREFIXES = ['/_next/static/', '/assets/', '/icons/']

function isCacheableResponse(response) {
  return Boolean(
    response &&
      response.ok &&
      response.status === 200 &&
      response.type !== 'opaque' &&
      response.type !== 'error'
  )
}

function withOfflineCacheHeader(response) {
  const headers = new Headers(response.headers)
  headers.set('X-Offline-Cache', 'true')
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

function createOfflineApiResponse() {
  return new Response(
    JSON.stringify({ error: 'Offline and no cached forecast available.' }),
    {
      status: 503,
      statusText: 'Service Unavailable',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  )
}

function createOfflineFallbackHtml() {
  return new Response(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#100f1c;color:#f4eef9;font-family:system-ui,sans-serif;padding:24px}main{max-width:460px;padding:24px;border:1px solid #3a304a;border-radius:16px;background:#1a1628}h1{margin:0 0 12px;font-size:1.5rem}p{margin:0 0 16px;color:#b9afc9;line-height:1.5}a{color:#f4b099}</style></head><body><main><h1>You are offline</h1><p>Japan Visa Predictions could not reach the network. Reconnect and try again.</p><a href="/">Return to dashboard</a></main></body></html>',
    {
      status: 503,
      statusText: 'Service Unavailable',
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  )
}

async function buildStandaloneOfflineResponse(response) {
  const html = await response.text()
  const standaloneHtml = html
    .replace(
      /<script\b(?![^>]*\bdata-offline-keep=["']true["'])[^>]*>[\s\S]*?<\/script>/gi,
      ''
    )
    .replace(/<link\b[^>]*rel=["'](?:stylesheet|preload)["'][^>]*>/gi, '')
  const headers = new Headers(response.headers)
  headers.set('Content-Type', 'text/html; charset=utf-8')
  headers.delete('Content-Length')
  headers.delete('Content-Encoding')
  return new Response(standaloneHtml, {
    status: 200,
    statusText: 'OK',
    headers,
  })
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE)
      await Promise.allSettled(
        PRECACHE_URLS.map(async (url) => {
          try {
            const response = await fetch(url, { cache: 'reload' })
            if (isCacheableResponse(response)) {
              const cachedResponse =
                url === '/offline'
                  ? await buildStandaloneOfflineResponse(response)
                  : response
              await cache.put(url, cachedResponse)
            }
          } catch {
            // Optional precache entries must not block SW installation.
          }
        })
      )
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => !CACHE_ALLOWLIST.includes(key))
          .map((key) => caches.delete(key))
      )
      await self.clients.claim()
    })()
  )
})

async function handleNavigation(request) {
  try {
    const response = await fetch(request)
    if (isCacheableResponse(response)) {
      const cache = await caches.open(SHELL_CACHE)
      const url = new URL(request.url)
      const cachedResponse =
        url.pathname === '/offline'
          ? await buildStandaloneOfflineResponse(response.clone())
          : response.clone()
      await cache.put(request, cachedResponse).catch(() => {})
    }
    return response
  } catch {
    const shellCache = await caches.open(SHELL_CACHE)
    const cachedPage = await shellCache.match(request)
    if (cachedPage) {
      return cachedPage
    }
    const offlinePage = await shellCache.match('/offline')
    if (offlinePage) {
      return offlinePage
    }
    return createOfflineFallbackHtml()
  }
}

async function handleApiRequest(request) {
  try {
    const response = await fetch(request)
    if (isCacheableResponse(response)) {
      const cache = await caches.open(DATA_CACHE)
      await cache.put(request, response.clone()).catch(() => {})
    }
    return response
  } catch {
    const cache = await caches.open(DATA_CACHE)
    const cached = await cache.match(request)
    if (cached) {
      return withOfflineCacheHeader(cached)
    }
    return createOfflineApiResponse()
  }
}

async function handleStaticAsset(request, event) {
  const cache = await caches.open(STATIC_CACHE)
  const cached = await cache.match(request)

  const networkUpdate = fetch(request)
    .then(async (response) => {
      if (isCacheableResponse(response)) {
        await cache.put(request, response.clone()).catch(() => {})
      }
      return response
    })
    .catch(() => null)

  if (cached) {
    event.waitUntil(networkUpdate)
    return cached
  }

  const networkResponse = await networkUpdate
  if (networkResponse) {
    return networkResponse
  }

  return new Response('', { status: 503, statusText: 'Service Unavailable' })
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname === '/sw.js') return

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request))
    return
  }

  if (API_PATHS.includes(url.pathname)) {
    event.respondWith(handleApiRequest(request))
    return
  }

  if (STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(handleStaticAsset(request, event))
  }
})
