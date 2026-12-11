import { expect, test, type Page } from '@playwright/test'
import type { BackendPredictionResponse } from '../../utils/backendApi'

test.use({ serviceWorkers: 'allow' })

const samplePredictionResponse: BackendPredictionResponse = {
  filters: {
    location: 'tokyo',
    application_type: 'permanent_residence',
    submitted_from: '2025-03-01T00:00:00+09:00',
    stats_from: '2024-01',
    stats_to: '2025-03',
  },
  burn_down_data: [
    {
      month: '2025-01',
      remaining_actual: 100,
      remaining_average_predicted_burn: 100,
      remaining_weighted_predicted_burn: 100,
    },
    {
      month: '2025-02',
      remaining_actual: 60,
      remaining_average_predicted_burn: 55,
      remaining_weighted_predicted_burn: 50,
    },
    {
      month: '2025-03',
      remaining_actual: 20,
      remaining_average_predicted_burn: 10,
      remaining_weighted_predicted_burn: 5,
    },
  ],
  predicted_zero_month_average: '2025-04',
  predicted_zero_month_weighted: '2025-05',
  monthly_average: 40,
  monthly_weighted: 45,
  latest: {
    latest_month: '2025-03',
    latest_date: '2025-03-01T00:00:00+09:00',
    row_count: 1234,
  },
}

async function waitForControllingServiceWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolve) => {
        navigator.serviceWorker.addEventListener(
          'controllerchange',
          () => resolve(),
          { once: true }
        )
      })
    }
  })
}

test('serves valid /manifest.webmanifest and PWA head metadata', async ({
  page,
  request,
}) => {
  const manifestRes = await request.get('/manifest.webmanifest')
  expect(manifestRes.status()).toBe(200)
  expect(manifestRes.headers()['content-type']).toContain(
    'application/manifest+json'
  )

  const manifest = await manifestRes.json()
  expect(manifest).toMatchObject({
    name: 'Japan Visa Predictions',
    short_name: 'JP Visa Predict',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#100f1c',
    theme_color: '#100f1c',
    categories: ['utilities', 'productivity', 'travel'],
  })

  expect(manifest.icons).toEqual([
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

  expect(manifest.shortcuts).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        url: '/?location=tokyo&application_type=permanent_residence',
      }),
      expect.objectContaining({
        url: '/?location=osaka&application_type=permanent_residence',
      }),
    ])
  )

  await page.route('**/api/predictions**', (route) =>
    route.fulfill({ json: samplePredictionResponse })
  )
  await page.goto('/')

  await expect(page.locator('head link[rel="manifest"]')).toHaveAttribute(
    'href',
    '/manifest.webmanifest'
  )
  await expect(page.locator('head meta[name="theme-color"]')).toHaveAttribute(
    'content',
    '#100f1c'
  )
  await expect(
    page.locator('head meta[name="apple-mobile-web-app-title"]')
  ).toHaveAttribute('content', 'JP Visa Predict')
  await expect(
    page.locator('head meta[name="apple-mobile-web-app-status-bar-style"]')
  ).toHaveAttribute('content', 'black-translucent')
})

test('serves /sw.js with no-cache headers and registers cleanly in the browser', async ({
  page,
  request,
}) => {
  const swRes = await request.get('/sw.js')
  expect(swRes.status()).toBe(200)
  expect(swRes.headers()['cache-control']).toContain('no-cache')
  expect(swRes.headers()['cache-control']).toContain('no-store')
  expect(swRes.headers()['content-type']).toContain('application/javascript')
  expect(swRes.headers()['service-worker-allowed']).toBe('/')

  const pageErrors: Error[] = []
  page.on('pageerror', (err) => pageErrors.push(err))

  await page.route('**/api/predictions**', (route) =>
    route.fulfill({ json: samplePredictionResponse })
  )
  await page.goto('/')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )

  await waitForControllingServiceWorker(page)

  const registrationInfo = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration('/')
    return {
      activeUrl: registration?.active?.scriptURL ?? null,
      controllerUrl: navigator.serviceWorker.controller?.scriptURL ?? null,
    }
  })

  expect(registrationInfo.activeUrl).toMatch(/\/sw\.js$/)
  expect(registrationInfo.controllerUrl).toMatch(/\/sw\.js$/)
  expect(pageErrors).toEqual([])
})

test('renders the branded /offline fallback page', async ({ page }) => {
  const response = await page.goto('/offline')
  expect(response?.status()).toBe(200)

  await expect(
    page.getByRole('heading', { name: /currently offline/i })
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Return to dashboard' })
  ).toHaveAttribute('href', '/')
})

test('shows the offline status banner and falls back to /offline for uncached offline navigation', async ({
  page,
  context,
}) => {
  await page.route('**/api/predictions**', (route) =>
    route.fulfill({ json: samplePredictionResponse })
  )
  await page.goto('/')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )

  await waitForControllingServiceWorker(page)
  await expect(page.getByTestId('pwa-offline-banner')).toHaveCount(0)

  await context.setOffline(true)
  await expect(page.getByTestId('pwa-offline-banner')).toBeVisible()
  await expect(page.getByTestId('pwa-offline-banner')).toHaveAttribute(
    'role',
    'status'
  )
  await expect(page.getByTestId('pwa-offline-banner')).toContainText(
    'You are offline. Cached forecasts remain viewable where available.'
  )

  await page.goto('/uncached-offline-route')
  await expect(
    page.getByRole('heading', { name: /currently offline/i })
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()

  await context.setOffline(false)
})

test('caches 200 API forecasts for offline reuse while never caching 400 or 500 API error responses', async ({
  page,
  context,
}) => {
  let simulateOffline = false
  await context.route('**/api/predictions**', async (route) => {
    const url = new URL(route.request().url())
    if (simulateOffline) {
      await route.abort('internetdisconnected')
      return
    }
    const location = url.searchParams.get('location')
    if (location === 'error500') {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal failure' }),
      })
      return
    }
    if (location === 'error400') {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Bad request' }),
      })
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(samplePredictionResponse),
    })
  })

  await page.goto('/')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  await waitForControllingServiceWorker(page)

  const okUrl =
    '/api/predictions?location=osaka&application_type=permanent_residence'
  const err500Url =
    '/api/predictions?location=error500&application_type=permanent_residence'
  const err400Url =
    '/api/predictions?location=error400&application_type=permanent_residence'

  const onlineResults = await page.evaluate(
    async ({ okUrl, err500Url, err400Url }) => {
      const [okRes, err500Res, err400Res] = await Promise.all([
        fetch(okUrl),
        fetch(err500Url),
        fetch(err400Url),
      ])
      const cache = await caches.open('jvp-data-v1')
      const keys = (await cache.keys()).map((req) => new URL(req.url).search)
      return {
        okStatus: okRes.status,
        err500Status: err500Res.status,
        err400Status: err400Res.status,
        cachedQueries: keys,
      }
    },
    { okUrl, err500Url, err400Url }
  )

  expect(onlineResults.okStatus).toBe(200)
  expect(onlineResults.err500Status).toBe(500)
  expect(onlineResults.err400Status).toBe(400)
  expect(onlineResults.cachedQueries).toContain(
    '?location=osaka&application_type=permanent_residence'
  )
  expect(onlineResults.cachedQueries).not.toContain(
    '?location=error500&application_type=permanent_residence'
  )
  expect(onlineResults.cachedQueries).not.toContain(
    '?location=error400&application_type=permanent_residence'
  )

  simulateOffline = true
  const offlineResults = await page.evaluate(
    async ({ okUrl, err500Url }) => {
      const okRes = await fetch(okUrl)
      const errRes = await fetch(err500Url)
      return {
        okStatus: okRes.status,
        okOfflineHeader: okRes.headers.get('X-Offline-Cache'),
        okBody: await okRes.json(),
        errStatus: errRes.status,
        errBody: await errRes.json(),
      }
    },
    { okUrl, err500Url }
  )

  expect(offlineResults.okStatus).toBe(200)
  expect(offlineResults.okOfflineHeader).toBe('true')
  expect(offlineResults.okBody.predicted_zero_month_average).toBe('2025-04')
  expect(offlineResults.errStatus).toBe(503)
  expect(offlineResults.errBody).toEqual({
    error: 'Offline and no cached forecast available.',
  })
})

test('shows the masthead install button only when beforeinstallprompt fires', async ({
  page,
}) => {
  await page.route('**/api/predictions**', (route) =>
    route.fulfill({ json: samplePredictionResponse })
  )
  await page.goto('/')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )

  await expect(page.getByTestId('pwa-install-button')).toHaveCount(0)

  await page.evaluate(() => {
    const win = window as Window & { __pwaPromptCalled?: boolean }
    win.__pwaPromptCalled = false
    const event = new Event('beforeinstallprompt', {
      cancelable: true,
    }) as Event & {
      platforms: string[]
      prompt: () => Promise<void>
      userChoice: Promise<{ outcome: 'accepted'; platform: string }>
    }
    event.platforms = ['web']
    event.prompt = async () => {
      win.__pwaPromptCalled = true
    }
    event.userChoice = Promise.resolve({
      outcome: 'accepted',
      platform: 'web',
    })
    window.dispatchEvent(event)
  })

  const installButton = page
    .locator('header.site-masthead')
    .getByTestId('pwa-install-button')
  await expect(installButton).toBeVisible()
  await expect(installButton).toHaveText('Install app')

  await installButton.click()
  await expect(page.getByTestId('pwa-install-button')).toHaveCount(0)
  const promptCalled = await page.evaluate(
    () => (window as Window & { __pwaPromptCalled?: boolean }).__pwaPromptCalled
  )
  expect(promptCalled).toBe(true)
})

test('preserves single preloaded /api/predictions arrival and live forecast updates while the service worker controls the page', async ({
  page,
  context,
}) => {
  const metadataRequests: URL[] = []
  const predictionRequests: URL[] = []

  await context.route('**/api/meta/latest', async (route) => {
    metadataRequests.push(new URL(route.request().url()))
    await route.fulfill({ json: samplePredictionResponse.latest })
  })

  await context.route('**/api/predictions**', async (route) => {
    const url = new URL(route.request().url())
    predictionRequests.push(url)
    const location = url.searchParams.get('location')
    await route.fulfill({
      json:
        location === 'osaka'
          ? {
              ...samplePredictionResponse,
              filters: {
                ...samplePredictionResponse.filters,
                location: 'osaka',
              },
              predicted_zero_month_average: '2025-07',
              predicted_zero_month_weighted: '2025-08',
            }
          : samplePredictionResponse,
    })
  })

  await page.goto('/')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  await waitForControllingServiceWorker(page)

  expect(predictionRequests).toHaveLength(1)
  expect(predictionRequests[0].searchParams.get('location')).toBe('tokyo')
  expect(predictionRequests[0].searchParams.get('application_type')).toBe(
    'permanent_residence'
  )
  expect(metadataRequests).toHaveLength(0)

  // Submit a second forecast while controlled by the active Service Worker
  await page.getByTestId('location-select').click()
  await page.getByTestId('location-option-osaka').click()
  await page.getByTestId('prediction-submit').click()
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'July 2025 - August 2025'
  )
  expect(predictionRequests).toHaveLength(2)
  expect(predictionRequests[1].searchParams.get('location')).toBe('osaka')
})

test('renders self-contained dark styling and recovers via Try again and home link on first-visit offline navigation', async ({
  page,
  context,
}) => {
  let networkOffline = false
  await context.route('**/api/predictions**', (route) =>
    route.fulfill({ json: samplePredictionResponse })
  )
  await context.route('**/uncached-offline-*', async (route) => {
    if (networkOffline) {
      await route.abort('internetdisconnected')
      return
    }
    await route.continue()
  })

  // Visit ONLY / online (never visit /offline online beforehand)
  await page.goto('/')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  await waitForControllingServiceWorker(page)

  // Go offline and navigate to an uncached route
  const failedOfflineAssets: string[] = []
  page.on('requestfailed', (req) => {
    if (req.url().includes('/_next/static/')) {
      failedOfflineAssets.push(req.url())
    }
  })

  networkOffline = true
  await context.setOffline(true)
  await page.goto('/uncached-offline-recovery-probe')

  const offlineHeading = page.getByRole('heading', {
    name: /currently offline/i,
  })
  await expect(offlineHeading).toBeVisible()
  expect(failedOfflineAssets).toEqual([])

  // Verify embedded critical CSS keeps branded midnight-plum styling even when static CSS chunks are uncached
  const styles = await page.evaluate(() => {
    const bodyBg = window.getComputedStyle(document.body).backgroundColor
    const panel = document.querySelector('.pwa-offline-panel')
    const panelBg = panel
      ? window.getComputedStyle(panel).backgroundColor
      : null
    return { bodyBg, panelBg }
  })
  expect(styles.bodyBg).toBe('rgb(16, 15, 28)')
  expect(styles.panelBg).toBe('rgb(26, 22, 40)')

  // Clicking "Try again" while still offline must trigger a real native navigation and land cleanly on offline UI
  const retryButton = page.getByRole('button', { name: 'Try again' })
  await Promise.all([page.waitForEvent('framenavigated'), retryButton.click()])
  await expect(offlineHeading).toBeVisible()
  expect(failedOfflineAssets).toEqual([])

  // Reconnect and click "Try again" -> must perform a real navigation to the server and leave the offline fallback
  networkOffline = false
  await context.setOffline(false)
  const [liveResponse] = await Promise.all([
    page.waitForResponse((res) =>
      res.url().includes('/uncached-offline-recovery-probe')
    ),
    retryButton.click(),
  ])
  expect(liveResponse.status()).toBe(404)
  await expect(offlineHeading).toHaveCount(0)

  // Also verify "Return to dashboard" recovers back to / cleanly from offline fallback
  networkOffline = true
  await context.setOffline(true)
  await page.goto('/uncached-offline-home-probe')
  await expect(offlineHeading).toBeVisible()
  networkOffline = false
  await context.setOffline(false)
  await page.getByRole('link', { name: 'Return to dashboard' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
})
