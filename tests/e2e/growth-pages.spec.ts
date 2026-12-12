import { expect, test, type Page } from '@playwright/test'

function trackErrors(page: Page) {
  const pageErrors: Error[] = []
  const consoleErrors: string[] = []
  page.on('pageerror', (err) => pageErrors.push(err))
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text())
    }
  })
  return { pageErrors, consoleErrors }
}

async function mockGrowthApis(page: Page) {
  await page.route('**/api/predictions**', async (route) => {
    const reqUrl = new URL(route.request().url())
    const location = reqUrl.searchParams.get('location') || 'tokyo'
    const appType =
      reqUrl.searchParams.get('application_type') || 'permanent_residence'

    await route.fulfill({
      json: {
        filters: {
          location,
          application_type: appType,
          submitted_from: '2026-09-01T00:00:00+09:00',
          stats_from: '2025-10-01',
          stats_to: '2026-09-01',
        },
        burn_down_data: [],
        predicted_zero_month_average: '2028-10',
        predicted_zero_month_weighted: '2028-08',
        monthly_average: 3250,
        monthly_weighted: 3400,
        latest: {
          latest_month: '2026-09',
          latest_date: '2026-09-01T00:00:00+09:00',
          row_count: 40656,
        },
        forecast_v2: {
          p20_month: '2028-06',
          p50_month: '2028-09',
          p80_month: '2028-12',
        },
        approval_stats: {
          window_months: 12,
          approval_rate: location === 'tokyo' ? 0.487 : 0.622,
        },
      },
    })
  })

  await page.route('**/api/reports', async (route) => {
    await route.fulfill({
      json: {
        latest_month: '2026-09',
        months: [
          {
            month: '2026-09',
            headline:
              'Nationwide PR Filings Surge 3.19× to 43,110 Ahead of ¥200,000 Fee Hike',
            pr_newly_accepted: 43110,
            pr_total_processed: 7640,
            pr_approval_rate: 0.532,
            notable_surge: true,
          },
          {
            month: '2026-08',
            headline: 'Pre-Fee-Hike Queue Expansion Across Major Bureaus',
            pr_newly_accepted: 13514,
            pr_total_processed: 7420,
            pr_approval_rate: 0.54,
            notable_surge: false,
          },
        ],
      },
    })
  })

  await page.route('**/api/reports/*', async (route) => {
    await route.fulfill({
      json: {
        month: '2026-09',
        headline:
          'Japan Immigration Processing Report — September 2026: Nationwide PR Filings Surge 3.19× to 43,110 Ahead of ¥200,000 Fee Hike',
        summary:
          'In September 2026, immigration bureaus nationwide received 43,110 new Permanent Residence applications and processed 7,640 cases.',
        national_by_type: [
          {
            application_type: 'permanent_residence',
            newly_accepted: 43110,
            total_processed: 7640,
            approval_rate: 0.518,
          },
          {
            application_type: 'extension',
            newly_accepted: 120000,
            total_processed: 118500,
            approval_rate: 0.998,
          },
          {
            application_type: 'status_change',
            newly_accepted: 34000,
            total_processed: 33200,
            approval_rate: 0.992,
          },
        ],
        pr_bureau_highlights: [
          {
            location: 'tokyo',
            backlog: 88200,
            newly_accepted: 24239,
            total_processed: 3400,
            monthly_throughput_12m: 3405.2,
            backlog_months: 25.9,
            approval_rate: 0.451,
            mom_backlog_delta: 20839,
          },
          {
            location: 'osaka',
            backlog: 21500,
            newly_accepted: 5400,
            total_processed: 790,
            monthly_throughput_12m: 793.4,
            backlog_months: 27.1,
            approval_rate: 0.622,
            mom_backlog_delta: 4610,
          },
        ],
        mom_changes: {
          previous_month: '2026-08',
          pr_newly_accepted_delta: 29596,
          pr_newly_accepted_pct: 219.0,
          pr_total_processed_delta: 220,
          pr_total_processed_pct: 2.96,
          pr_backlog_delta: 35470,
          pr_backlog_pct: 24.5,
          pr_approval_rate_delta: -0.008,
        },
        top_backlog_bureaus: [
          {
            location: 'osaka',
            backlog: 21500,
            backlog_months: 27.1,
            monthly_throughput_12m: 793.4,
            newly_accepted: 5400,
          },
        ],
        approval_rate_snapshot: {
          national_month_rate: 0.518,
          national_12m_rate: 0.532,
          highest_bureau: { location: 'osaka', approval_rate: 0.622 },
          lowest_bureau: { location: 'tokyo', approval_rate: 0.451 },
          bureaus: [],
        },
      },
    })
  })
}

test('renders EN and JA programmatic office pages with hreflang, JSON-LD, live snapshot, and 404 on invalid slugs', async ({
  page,
  request,
}) => {
  const { pageErrors, consoleErrors } = trackErrors(page)
  await mockGrowthApis(page)

  // 1. EN Tokyo Permanent Residence page
  const enResponse = await page.goto('/offices/tokyo/permanent-residence')
  expect(enResponse?.status()).toBe(200)
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('h1')).toContainText(
    'Tokyo Permanent Residence (PR) Processing Time'
  )
  await expect(page.getByTestId('office-snapshot-window')).toContainText(
    'June 2028'
  )
  await expect(page.getByTestId('office-snapshot-pace')).toContainText('3,250')
  await expect(page.getByTestId('office-snapshot-approval')).toHaveText('48.7%')
  await expect(page.getByTestId('office-open-forecast-link')).toHaveAttribute(
    'href',
    '/?location=tokyo&application_type=permanent_residence'
  )

  const jaAlternate = await page
    .locator('link[rel="alternate"][hreflang="ja"]')
    .getAttribute('href')
  expect(jaAlternate).toContain('/ja/offices/tokyo/permanent-residence')

  const enJsonLd = JSON.parse(
    (await page.getByTestId('office-structured-data').textContent()) || '{}'
  )
  expect(
    enJsonLd['@graph'].map((n: { '@type': string }) => n['@type'])
  ).toEqual(expect.arrayContaining(['BreadcrumbList', 'FAQPage', 'Dataset']))

  // 2. JA Tokyo Permanent Residence page
  const jaResponse = await page.goto('/ja/offices/tokyo/permanent-residence')
  expect(jaResponse?.status()).toBe(200)
  await expect(page.locator('h1')).toContainText('東京の永住許可')
  await expect(page.getByTestId('office-snapshot-window')).toContainText(
    '2028年6月'
  )
  const enAlternate = await page
    .locator('link[rel="alternate"][hreflang="en"]')
    .getAttribute('href')
  expect(enAlternate).toContain('/offices/tokyo/permanent-residence')

  // 3. Invalid office slug must return 404
  const badEn = await request.get('/offices/mars/permanent-residence')
  expect(badEn.status()).toBe(404)
  const badJa = await request.get('/ja/offices/mars/permanent-residence')
  expect(badJa.status()).toBe(404)

  // 4. Japanese landing hub
  const jaHub = await page.goto('/ja')
  expect(jaHub?.status()).toBe(200)
  await expect(page.locator('h1')).toContainText(
    '日本ビザ・永住権 審査期間予測'
  )
  await expect(page.getByTestId('ja-hub-hsp-link')).toHaveAttribute(
    'href',
    '/ja/calculators/hsp-points'
  )
  await expect(
    page.getByTestId('ja-office-directory').locator('a')
  ).toHaveCount(36)

  expect(pageErrors).toEqual([])
  expect(consoleErrors).toEqual([])
})

test('calculates 70/80-point HSP scores & J-Skip interactively in EN and JA with bureau PR deep-link', async ({
  page,
}) => {
  const { pageErrors, consoleErrors } = trackErrors(page)

  // English calculator
  const resEn = await page.goto('/calculators/hsp-points')
  expect(resEn?.status()).toBe(200)
  await expect(page.locator('h1')).toContainText('HSP')

  // Default Technical input: Bachelor(10) + 5-6y(10) + ¥8M(30) + 30-34(10) = 60 pts (<70)
  await expect(page.getByTestId('hsp-total-score')).toHaveText('60')
  await expect(page.getByTestId('hsp-eligibility-badge')).toContainText(
    '10 More Points Needed'
  )

  // Switch to Master's (+10 -> 70 pts => 3-year PR)
  await page.getByTestId('hsp-education').selectOption('master')
  await expect(page.getByTestId('hsp-total-score')).toHaveText('70')
  await expect(page.getByTestId('hsp-eligibility-badge')).toContainText(
    '70–79 Points'
  )

  // Add JLPT N2 (+10 -> 80 pts => 1-year PR)
  await page.getByTestId('hsp-japanese').selectOption('n2')
  await expect(page.getByTestId('hsp-total-score')).toHaveText('80')
  await expect(page.getByTestId('hsp-eligibility-badge')).toContainText(
    '80+ Points'
  )

  // Select Osaka bureau and confirm deep-link URL
  await page.getByTestId('hsp-bureau-select').selectOption('osaka')
  await expect(page.getByTestId('hsp-forecast-deeplink')).toHaveAttribute(
    'href',
    '/?location=osaka&application_type=permanent_residence'
  )

  // Japanese calculator
  const resJa = await page.goto('/ja/calculators/hsp-points')
  expect(resJa?.status()).toBe(200)
  await expect(page.locator('h1')).toContainText('高度専門職')
  await page.getByTestId('hsp-education').selectOption('doctorate') // 30 + 10 + 30 + 10 = 80
  await expect(page.getByTestId('hsp-total-score')).toHaveText('80')
  await expect(page.getByTestId('hsp-eligibility-badge')).toContainText(
    '80点以上'
  )

  expect(pageErrors).toEqual([])
  expect(consoleErrors).toEqual([])
})

test('serves /reports, /reports/2026-09, 404 for invalid report months, and valid expanded /sitemap.xml', async ({
  page,
  request,
}) => {
  const { pageErrors, consoleErrors } = trackErrors(page)
  await mockGrowthApis(page)

  const archiveRes = await page.goto('/reports')
  expect(archiveRes?.status()).toBe(200)
  await expect(page.getByTestId('reports-archive-list')).toHaveAttribute(
    'data-source',
    'live'
  )
  await expect(page.getByTestId('report-card-2026-09')).toBeVisible()
  await expect(page.getByTestId('report-surge-2026-09')).toBeVisible()
  await expect(page.getByTestId('report-link-2026-09')).toHaveAttribute(
    'href',
    '/reports/2026-09'
  )

  const detailRes = await page.goto('/reports/2026-09')
  expect(detailRes?.status()).toBe(200)
  await expect(page.getByTestId('monthly-report-detail')).toHaveAttribute(
    'data-source',
    'live'
  )
  await expect(page.getByTestId('report-pr-intake')).toHaveText('43,110')
  await expect(page.getByTestId('report-pr-approval')).toHaveText('53.2%')

  const detailLd = JSON.parse(
    (await page.getByTestId('report-detail-structured-data').textContent()) ||
      '{}'
  )
  expect(
    detailLd['@graph'].map((n: { '@type': string }) => n['@type'])
  ).toEqual(expect.arrayContaining(['Article', 'Dataset', 'BreadcrumbList']))

  // Invalid and future/unpublished report months return 404 (no soft-404)
  const badMonth = await request.get('/reports/1999-99')
  expect(badMonth.status()).toBe(404)
  const futureMonth = await request.get('/reports/2099-01')
  expect(futureMonth.status()).toBe(404)
  const preDatasetMonth = await request.get('/reports/2019-01')
  expect(preDatasetMonth.status()).toBe(404)
  const nonMonth = await request.get('/reports/not-a-month')
  expect(nonMonth.status()).toBe(404)

  // Expanded sitemap parses cleanly as XML with all new canonical URLs
  const sitemapRes = await request.get('/sitemap.xml')
  expect(sitemapRes.status()).toBe(200)
  const sitemapXml = await sitemapRes.text()
  expect(sitemapXml).toContain('/offices/tokyo/permanent-residence')
  expect(sitemapXml).toContain('/ja/offices/tokyo/permanent-residence')
  expect(sitemapXml).toContain('/ja</loc>')
  expect(sitemapXml).toContain('/calculators/hsp-points</loc>')
  expect(sitemapXml).toContain('/ja/calculators/hsp-points</loc>')
  expect(sitemapXml).toContain('/reports/2026-09</loc>')
  expect(sitemapXml).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;)/)

  const xmlParseErrors = await page.evaluate((xml) => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml')
    return doc.querySelectorAll('parsererror').length
  }, sitemapXml)
  expect(xmlParseErrors).toBe(0)

  expect(pageErrors).toEqual([])
  expect(consoleErrors).toEqual([])
})
