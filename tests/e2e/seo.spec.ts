import { expect, test, type Page } from '@playwright/test'
import type { BackendPredictionResponse } from '../../utils/backendApi'

const latestMetadataResponse = {
  latest_month: '2025-03',
  latest_date: '2025-03-01T00:00:00+09:00',
  row_count: 1234,
}

const makePredictionResponse = (
  overrides?: Partial<BackendPredictionResponse>
): BackendPredictionResponse => ({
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
  latest: latestMetadataResponse,
  ...overrides,
})

function readPngDimensions(buffer: Buffer) {
  expect(buffer.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  }
}

async function mockForecastApis(page: Page) {
  const metadataRequests: URL[] = []
  const predictionRequests: URL[] = []

  await page.route('**/api/meta/latest', async (route) => {
    metadataRequests.push(new URL(route.request().url()))
    await route.fulfill({ json: latestMetadataResponse })
  })

  await page.route('**/api/predictions**', async (route) => {
    const reqUrl = new URL(route.request().url())
    predictionRequests.push(reqUrl)
    const loc = reqUrl.searchParams.get('location') || 'tokyo'
    const appType =
      reqUrl.searchParams.get('application_type') || 'permanent_residence'
    const submittedFrom =
      reqUrl.searchParams.get('submitted_from') || '2025-03-01T00:00:00+09:00'

    await route.fulfill({
      json: makePredictionResponse({
        filters: {
          location: loc,
          application_type: appType,
          submitted_from: submittedFrom,
          stats_from: '2024-01',
          stats_to: '2025-03',
        },
        predicted_zero_month_average: loc === 'osaka' ? '2025-06' : '2025-04',
        predicted_zero_month_weighted: loc === 'osaka' ? '2025-07' : '2025-05',
      }),
    })
  })

  return { metadataRequests, predictionRequests }
}

test('serves valid /robots.txt, /sitemap.xml, and exact-dimension brand assets', async ({
  page,
  request,
}) => {
  const robotsResponse = await request.get('/robots.txt')
  expect(robotsResponse.status()).toBe(200)
  const robotsBody = await robotsResponse.text()
  expect(robotsBody).toContain('User-Agent: *')
  expect(robotsBody).toContain('Allow: /')
  expect(robotsBody).toContain('Disallow: /api/')
  expect(robotsBody).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/)

  const sitemapResponse = await request.get('/sitemap.xml')
  expect(sitemapResponse.status()).toBe(200)
  const sitemapXml = await sitemapResponse.text()
  expect(sitemapXml).toContain('<urlset')
  expect(sitemapXml).toContain('<loc>')
  // Query-parameter ampersands inside XML must be escaped as &amp;
  expect(sitemapXml).toContain(
    '?location=osaka&amp;application_type=permanent_residence'
  )
  expect(sitemapXml).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;)/)
  const xmlParseErrors = await page.evaluate((xml) => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml')
    return doc.querySelectorAll('parsererror').length
  }, sitemapXml)
  expect(xmlParseErrors).toBe(0)

  const pngAssets = [
    { path: '/apple-touch-icon.png', width: 180, height: 180 },
    { path: '/icons/icon-192.png', width: 192, height: 192 },
    { path: '/icons/icon-512.png', width: 512, height: 512 },
    { path: '/icons/icon-maskable-512.png', width: 512, height: 512 },
    { path: '/opengraph-image.png', width: 1200, height: 630 },
    { path: '/twitter-image.png', width: 1200, height: 630 },
  ]

  for (const asset of pngAssets) {
    const res = await request.get(asset.path)
    expect(res.status(), `Expected 200 for ${asset.path}`).toBe(200)
    expect(res.headers()['content-type']).toContain('image/png')
    expect(readPngDimensions(await res.body())).toEqual({
      width: asset.width,
      height: asset.height,
    })
  }

  const svgRes = await request.get('/icon.svg')
  expect(svgRes.status()).toBe(200)
  expect(svgRes.headers()['content-type']).toContain('image/svg+xml')
  expect(await svgRes.text()).toContain('<svg')

  const icoRes = await request.get('/favicon.ico')
  expect(icoRes.status()).toBe(200)
  const icoBody = await icoRes.body()
  expect(icoBody.readUInt16LE(2)).toBe(1)
})

test('renders SEO head metadata, JSON-LD, below-the-fold FAQ, and preserves default single-request arrival', async ({
  page,
  request,
}) => {
  const { metadataRequests, predictionRequests } = await mockForecastApis(page)

  await page.goto('/')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )

  // Default arrival still makes strictly 1 /api/predictions call and 0 /api/meta/latest calls
  expect(predictionRequests).toHaveLength(1)
  expect(predictionRequests[0].searchParams.get('location')).toBe('tokyo')
  expect(predictionRequests[0].searchParams.get('application_type')).toBe(
    'permanent_residence'
  )
  expect(metadataRequests).toHaveLength(0)

  // Exactly one H1 on the page
  await expect(page.locator('h1')).toHaveCount(1)

  // Head SEO metadata
  await expect(page).toHaveTitle(
    'Japan Visa Predictions — Immigration Processing Time Forecasts'
  )
  const description = await page
    .locator('meta[name="description"]')
    .getAttribute('content')
  expect(description).toContain('Permanent Residence')
  expect(description).toContain('e-Stat')

  const canonical = await page
    .locator('link[rel="canonical"]')
    .getAttribute('href')
  expect(canonical).toBeTruthy()

  const ogImage = await page
    .locator('meta[property="og:image"]')
    .getAttribute('content')
  const ogImageAlt = await page
    .locator('meta[property="og:image:alt"]')
    .getAttribute('content')
  const twitterCard = await page
    .locator('meta[name="twitter:card"]')
    .getAttribute('content')
  const twitterImage = await page
    .locator('meta[name="twitter:image"]')
    .getAttribute('content')

  expect(ogImage).toContain('/opengraph-image')
  expect(ogImageAlt).toContain('Japan Visa Predictions')
  expect(twitterCard).toBe('summary_large_image')
  expect(twitterImage).toContain('/twitter-image')

  // Verify the exact og:image and twitter:image paths referenced in <head> return HTTP 200
  for (const imageUrl of [ogImage!, twitterImage!]) {
    const pathname = new URL(imageUrl).pathname
    const imgRes = await request.get(pathname)
    expect(imgRes.status(), `Expected 200 for ${pathname}`).toBe(200)
    expect(readPngDimensions(await imgRes.body())).toEqual({
      width: 1200,
      height: 630,
    })
  }

  // Valid JSON-LD graph matching visible FAQ content
  const jsonLdRaw = await page.getByTestId('seo-structured-data').textContent()
  expect(jsonLdRaw).toBeTruthy()
  const parsed = JSON.parse(jsonLdRaw!)
  expect(parsed['@context']).toBe('https://schema.org')
  const types = parsed['@graph'].map(
    (node: { '@type': string }) => node['@type']
  )
  expect(types).toEqual(
    expect.arrayContaining(['WebApplication', 'Dataset', 'FAQPage'])
  )

  const faqNode = parsed['@graph'].find(
    (node: { '@type': string }) => node['@type'] === 'FAQPage'
  )
  const editorialGuide = page.getByTestId('seo-editorial-guide')
  await expect(editorialGuide).toBeVisible()
  for (const question of faqNode.mainEntity) {
    await expect(editorialGuide).toContainText(question.name)
  }
})

test('supports valid deep-link query params, graceful invalid fallback, URL sync, and copy-link action', async ({
  page,
}) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (err) => pageErrors.push(err))

  const { metadataRequests, predictionRequests } = await mockForecastApis(page)

  // 1. Valid deep link loads Osaka directly without /api/meta/latest
  await page.goto(
    '/?location=osaka&application_type=permanent_residence&submitted_from=2025-02'
  )
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'June 2025 - July 2025'
  )
  await expect(page.getByTestId('location-select')).toContainText('Osaka')
  await expect(
    page.getByRole('textbox', { name: 'Submission month' })
  ).toHaveValue('February 2025')
  const osakaRequests = predictionRequests.filter(
    (req) => req.searchParams.get('location') === 'osaka'
  )
  expect(osakaRequests).toHaveLength(1)
  expect(osakaRequests[0].searchParams.get('application_type')).toBe(
    'permanent_residence'
  )
  expect(osakaRequests[0].searchParams.get('submitted_from')).toBe(
    '2025-02-01T00:00:00.000+09:00'
  )
  expect(metadataRequests).toHaveLength(0)

  // 2. Submitting updated filters updates URL via replaceState and copies shareable link
  await page.addInitScript(() => {
    ;(window as unknown as { __copiedText?: string }).__copiedText = ''
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          ;(window as unknown as { __copiedText?: string }).__copiedText = text
        },
      },
    })
  })
  await page.goto(
    '/?location=osaka&application_type=permanent_residence&submitted_from=2025-02'
  )
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'June 2025 - July 2025'
  )

  await page.getByTestId('location-select').click()
  await page.getByTestId('location-option-nagoya').click()
  await page.getByTestId('application-type-select').click()
  await page.getByTestId('application_type-option-extension').click()
  await page.getByTestId('prediction-submit').click()

  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  await expect
    .poll(() => new URL(page.url()).search)
    .toBe('?location=nagoya&application_type=extension&submitted_from=2025-02')

  const copyButton = page.getByTestId('copy-forecast-link')
  await expect(copyButton).toHaveText('Copy link')
  await copyButton.click()
  await expect(copyButton).toHaveText('Copied')
  const copiedText = await page.evaluate(
    () => (window as unknown as { __copiedText?: string }).__copiedText
  )
  expect(copiedText).toContain(
    '/?location=nagoya&application_type=extension&submitted_from=2025-02'
  )

  // 3. Invalid query params fall back cleanly to default Tokyo Permanent Residence without errors
  await page.goto(
    '/?location=invalid_office&application_type=invalid_visa&submitted_from=not-a-date'
  )
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  await expect(page.getByTestId('location-select')).toContainText('Tokyo')
  await expect(page.getByTestId('application-type-select')).toContainText(
    'Permanent residence'
  )
  expect(pageErrors).toEqual([])
})
