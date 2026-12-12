import { expect, test, type Page } from '@playwright/test'
import type {
  BackendApprovalRatesResponse,
  BackendCoeResponse,
  BackendPredictionResponse,
  BackendProcessingDaysResponse,
  BackendRankingsResponse,
} from '../../utils/backendApi'
import type { SubmissionTiming } from '../../utils/types'

const AD_SCRIPT_PATTERN =
  /(googlesyndication|doubleclick|pagead2|adsbygoogle|adservice\.google)/i

const latestMeta = {
  latest_month: '2026-09',
  latest_date: '2026-09-01T00:00:00+09:00',
  row_count: 672,
}

const makeV2PredictionResponse = (
  timing: SubmissionTiming = 'mid'
): BackendPredictionResponse => {
  const timingOffsets: Record<
    SubmissionTiming,
    {
      p20: string
      p50: string
      p80: string
      m20: number
      m50: number
      m80: number
    }
  > = {
    early: {
      p20: '2027-02',
      p50: '2027-04',
      p80: '2027-07',
      m20: 13.0,
      m50: 15.0,
      m80: 18.0,
    },
    mid: {
      p20: '2027-03',
      p50: '2027-05',
      p80: '2027-08',
      m20: 14.0,
      m50: 16.0,
      m80: 19.0,
    },
    late: {
      p20: '2027-04',
      p50: '2027-06',
      p80: '2027-09',
      m20: 15.0,
      m50: 17.0,
      m80: 20.0,
    },
  }
  const t = timingOffsets[timing]

  return {
    filters: {
      location: 'tokyo',
      application_type: 'permanent_residence',
      submitted_from: '2026-01-01T00:00:00+09:00',
      stats_from: '2025-10-01T00:00:00+09:00',
      stats_to: '2026-09-01T00:00:00+09:00',
      submission_timing: timing,
    },
    burn_down_data: [
      {
        month: 'Jul 2026',
        remaining_actual: 29755,
        remaining_average_predicted_burn: null,
        remaining_weighted_predicted_burn: null,
      },
      {
        month: 'Aug 2026',
        remaining_actual: 26701,
        remaining_average_predicted_burn: null,
        remaining_weighted_predicted_burn: null,
      },
      {
        month: 'Sep 2026',
        remaining_actual: 24613,
        remaining_average_predicted_burn: 24613,
        remaining_weighted_predicted_burn: 24613,
      },
    ],
    predicted_zero_month_average: '2027-05',
    predicted_zero_month_weighted: '2027-04',
    monthly_average: 3502,
    monthly_weighted: 3655,
    latest: latestMeta,
    forecast_v2: {
      model: 'M7',
      submission_timing: timing,
      p20_month: t.p20,
      p50_month: t.p50,
      p80_month: t.p80,
      p20_months_from_submission: t.m20,
      p50_months_from_submission: t.m50,
      p80_months_from_submission: t.m80,
      monthly_rate_p20: 4120,
      monthly_rate_p50: 3510,
      monthly_rate_p80: 2890,
      elasticity: 0.14,
      burn_down_bands: [
        { month: 'Sep 2026', p20: 24613, p50: 24613, p80: 24613 },
        { month: 'Oct 2026', p20: 20493, p50: 21103, p80: 21723 },
        { month: 'Nov 2026', p20: 16373, p50: 17593, p80: 18833 },
        { month: 'Mar 2027', p20: 0, p50: 3553, p80: 7273 },
      ],
      regime_volatility_alert: {
        active: true,
        code: 'sep_2026_pr_surge',
        message:
          'September 2026 filings surged sharply above historical norms. Plan around Conservative (P80).',
      },
    },
    approval_stats: {
      window_months: 12,
      approved: 26420,
      not_approved: 11880,
      other_processed: 940,
      approval_rate: 0.6898,
      latest_month: '2026-09',
      latest_month_approval_rate: 0.674,
    },
  }
}

const mockRankingsResponse: BackendRankingsResponse = {
  application_type: 'permanent_residence',
  reporting_month: '2026-09',
  window_months: 12,
  national: {
    location: 'total',
    backlog: 118420,
    monthly_throughput_12m: 6912,
    backlog_months: 17.1,
    mom_backlog_delta: 28410,
    mom_backlog_delta_pct: 31.6,
    newly_accepted_latest: 43110,
    approval_rate_12m: 0.682,
    rank_fastest: null,
  },
  bureaus: [
    {
      location: 'sapporo',
      backlog: 812,
      monthly_throughput_12m: 156,
      backlog_months: 5.2,
      mom_backlog_delta: -24,
      mom_backlog_delta_pct: -2.9,
      newly_accepted_latest: 210,
      approval_rate_12m: 0.784,
      rank_fastest: 1,
    },
    {
      location: 'osaka',
      backlog: 9840,
      monthly_throughput_12m: 1020,
      backlog_months: 9.6,
      mom_backlog_delta: 940,
      mom_backlog_delta_pct: 10.6,
      newly_accepted_latest: 3820,
      approval_rate_12m: 0.712,
      rank_fastest: 2,
    },
    {
      location: 'tokyo',
      backlog: 76500,
      monthly_throughput_12m: 3502,
      backlog_months: 21.8,
      mom_backlog_delta: 22151,
      mom_backlog_delta_pct: 40.8,
      newly_accepted_latest: 24239,
      approval_rate_12m: 0.661,
      rank_fastest: 3,
    },
  ],
  fastest: {
    location: 'sapporo',
    backlog: 812,
    monthly_throughput_12m: 156,
    backlog_months: 5.2,
    mom_backlog_delta: -24,
    mom_backlog_delta_pct: -2.9,
    newly_accepted_latest: 210,
    approval_rate_12m: 0.784,
    rank_fastest: 1,
  },
  slowest: {
    location: 'tokyo',
    backlog: 76500,
    monthly_throughput_12m: 3502,
    backlog_months: 21.8,
    mom_backlog_delta: 22151,
    mom_backlog_delta_pct: 40.8,
    newly_accepted_latest: 24239,
    approval_rate_12m: 0.661,
    rank_fastest: 3,
  },
}

const mockApprovalRatesResponse: BackendApprovalRatesResponse = {
  application_type: 'permanent_residence',
  reporting_month: '2026-09',
  window_months: 12,
  national_rate_12m: 0.682,
  national_approved_12m: 51200,
  national_not_approved_12m: 23873,
  national_other_processed_12m: 2100,
  monthly: [
    {
      month: '2026-08',
      approved: 4300,
      not_approved: 1950,
      other_processed: 180,
      approval_rate: 0.688,
    },
    {
      month: '2026-09',
      approved: 4120,
      not_approved: 2010,
      other_processed: 165,
      approval_rate: 0.672,
    },
  ],
  offices: [
    {
      location: 'sapporo',
      approved_12m: 1410,
      not_approved_12m: 388,
      other_processed_12m: 42,
      approval_rate_12m: 0.784,
      monthly: [{ month: '2026-09', approval_rate: 0.791 }],
    },
    {
      location: 'tokyo',
      approved_12m: 26420,
      not_approved_12m: 13550,
      other_processed_12m: 940,
      approval_rate_12m: 0.661,
      monthly: [{ month: '2026-09', approval_rate: 0.649 }],
    },
  ],
}

const mockCoePopulated: BackendCoeResponse = {
  available: true,
  latest_month: '2026-09',
  source: 'e-Stat COE Series',
  offices: [
    {
      location: 'tokyo',
      backlog_months: 2.4,
      pending_backlog: 24100,
      newly_accepted: 10200,
      monthly_throughput: 10040,
      grant_rate: 0.912,
    },
  ],
  note: '',
}

const mockProcessingDaysPopulated: BackendProcessingDaysResponse = {
  available: true,
  reporting_period: '2026-09',
  source_url:
    'https://www.moj.go.jp/isa/applications/resources/nyuukokukanri07_00138.html',
  categories: [
    {
      application_type: 'coe',
      status_label_en: 'Engineer / Specialist in Humanities',
      status_label_ja: '技術・人文知識・国際業務',
      average_days: 48.2,
    },
    {
      application_type: 'extension',
      status_label_en: 'Spouse or Child of Japanese National',
      status_label_ja: '日本人の配偶者等',
      average_days: 34.5,
    },
  ],
  note: '',
}

function attachRuntimeGuards(page: Page) {
  const consoleErrors: string[] = []
  const pageErrors: Error[] = []
  const adRequests: string[] = []

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text())
    }
  })
  page.on('pageerror', (err) => {
    pageErrors.push(err)
  })
  page.on('request', (req) => {
    if (AD_SCRIPT_PATTERN.test(req.url())) {
      adRequests.push(req.url())
    }
  })

  return {
    assertClean: async () => {
      const injectedAdScripts = await page.evaluate(() =>
        Array.from(document.querySelectorAll('script[src]'))
          .map((el) => el.getAttribute('src') || '')
          .filter((src) =>
            /(googlesyndication|doubleclick|pagead2|adsbygoogle|adservice\.google)/i.test(
              src
            )
          )
      )
      expect(injectedAdScripts).toEqual([])
      expect(adRequests).toEqual([])
      expect(pageErrors).toEqual([])
      expect(consoleErrors).toEqual([])
    },
  }
}

test('renders v2 P20/P50/P80 bands, Early/Mid/Late timing selector, volatility alert, and approval pill while preserving single preloaded arrival', async ({
  page,
}) => {
  const guards = attachRuntimeGuards(page)
  const metadataRequests: URL[] = []
  const predictionRequests: URL[] = []

  await page.route('**/api/meta/latest', async (route) => {
    metadataRequests.push(new URL(route.request().url()))
    await route.fulfill({ json: latestMeta })
  })

  await page.route('**/api/predictions**', async (route) => {
    const url = new URL(route.request().url())
    predictionRequests.push(url)
    const timingParam = url.searchParams.get('submission_timing')
    const timing: SubmissionTiming =
      timingParam === 'early' || timingParam === 'late' ? timingParam : 'mid'
    await route.fulfill({ json: makeV2PredictionResponse(timing) })
  })

  const response = await page.goto('/')
  expect(response?.status()).toBe(200)

  // Single preloaded /api/predictions default arrival with zero /api/meta/latest calls
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'March 2027 - August 2027'
  )
  expect(predictionRequests).toHaveLength(1)
  expect(metadataRequests).toHaveLength(0)

  // P20 / P50 / P80 bands + v2 band chart mode
  const bands = page.getByTestId('forecast-v2-bands')
  await expect(bands).toBeVisible()
  await expect(bands).toContainText('Optimistic (P20)')
  await expect(bands).toContainText('Mar 2027')
  await expect(bands).toContainText('Expected (P50)')
  await expect(bands).toContainText('May 2027')
  await expect(bands).toContainText('Conservative (P80)')
  await expect(bands).toContainText('Aug 2027')
  await expect(page.getByTestId('prediction-chart')).toHaveAttribute(
    'data-chart-mode',
    'v2-bands'
  )

  // Regime volatility callout & inline 12m approval pill
  await expect(page.getByTestId('regime-volatility-alert')).toContainText(
    'September 2026 filings surged sharply'
  )
  const approvalPill = page.getByTestId('approval-rate-pill')
  await expect(approvalPill).toContainText('69.0%')
  await expect(approvalPill).toHaveAttribute(
    'href',
    '/approval-rates?application_type=permanent_residence'
  )

  // Early / Mid / Late submission timing selector triggers updated v2 forecast
  await expect(page.getByTestId('submission-timing-selector')).toBeVisible()
  await page.getByTestId('submission-timing-early').click()
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'February 2027 - July 2027'
  )
  expect(predictionRequests.at(-1)?.searchParams.get('submission_timing')).toBe(
    'early'
  )

  await page.getByTestId('submission-timing-late').click()
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2027 - September 2027'
  )
  expect(predictionRequests.at(-1)?.searchParams.get('submission_timing')).toBe(
    'late'
  )

  // Shared top nav & footer visible
  await expect(page.getByTestId('site-nav')).toBeVisible()
  await expect(page.getByTestId('site-footer')).toBeVisible()

  await guards.assertClean()
})

test('renders /rankings, /approval-rates, /coe, and /calculators/when-to-apply cleanly with zero errors', async ({
  page,
}) => {
  const guards = attachRuntimeGuards(page)

  // 1. /rankings
  await page.route('**/api/rankings**', async (route) => {
    await route.fulfill({ json: mockRankingsResponse })
  })
  const rankingsRes = await page.goto('/rankings')
  expect(rankingsRes?.status()).toBe(200)
  await expect(page.getByTestId('rankings-view')).toBeVisible()
  await expect(page.getByTestId('fastest-bureau')).toContainText('Sapporo')
  await expect(page.getByTestId('slowest-bureau')).toContainText('Tokyo')
  await expect(page.getByTestId('rankings-table')).toContainText('21.8 mo')
  await expect(page.getByTestId('rankings-table')).toContainText('+22,151')
  await expect(page.getByTestId('rankings-table')).toContainText('78.4%')

  // 2. /approval-rates
  await page.route('**/api/approval-rates**', async (route) => {
    await route.fulfill({ json: mockApprovalRatesResponse })
  })
  const approvalRes = await page.goto('/approval-rates')
  expect(approvalRes?.status()).toBe(200)
  await expect(page.getByTestId('approval-rates-view')).toBeVisible()
  await expect(page.getByTestId('national-approval-rate')).toHaveText('68.2%')
  await expect(page.getByTestId('approval-rates-table')).toContainText(
    'Sapporo'
  )
  await expect(page.getByTestId('approval-rates-table')).toContainText('78.4%')
  await expect(page.getByTestId('approval-rates-table')).toContainText('Tokyo')
  await expect(page.getByTestId('approval-rates-table')).toContainText('66.1%')

  // 3. /coe (populated tables + category filter)
  await page.route('**/api/coe**', async (route) => {
    await route.fulfill({ json: mockCoePopulated })
  })
  await page.route('**/api/processing-days**', async (route) => {
    await route.fulfill({ json: mockProcessingDaysPopulated })
  })
  const coeRes = await page.goto('/coe')
  expect(coeRes?.status()).toBe(200)
  await expect(page.getByTestId('coe-table')).toContainText('91.2%')
  await expect(page.getByTestId('isa-days-table')).toContainText('48.2 days')
  await expect(page.getByTestId('isa-days-table')).toContainText('34.5 days')

  // 4. /calculators/when-to-apply
  await page.route('**/api/predictions**', async (route) => {
    const url = new URL(route.request().url())
    const appType = url.searchParams.get('application_type')
    const base = makeV2PredictionResponse('mid')
    if (appType === 'extension') {
      base.forecast_v2!.p80_months_from_submission = 2.5
      base.forecast_v2!.p50_months_from_submission = 1.8
    }
    await route.fulfill({ json: base })
  })
  const plannerRes = await page.goto('/calculators/when-to-apply')
  expect(plannerRes?.status()).toBe(200)
  await expect(page.getByTestId('when-to-apply-planner')).toBeVisible()
  await expect(page.getByTestId('planner-months-readout')).toHaveText('2.5 mo')
  await expect(page.getByTestId('planner-earliest-date')).toBeVisible()
  await expect(page.getByTestId('planner-grace-end')).toBeVisible()
  await expect(page.getByTestId('pr-no-extension-warning')).toHaveCount(0)

  // Switching to Permanent Residence shows mandatory PR no-extension warning & hides grace period
  await page
    .getByTestId('planner-type-select')
    .selectOption('permanent_residence')
  await expect(page.getByTestId('planner-months-readout')).toHaveText('19.0 mo')
  await expect(page.getByTestId('pr-no-extension-warning')).toBeVisible()
  await expect(page.getByTestId('planner-grace-end')).toHaveCount(0)

  await guards.assertClean()
})

test('renders all trust and legal pages with HTTP 200, APPI disclosures, shared nav/footer, and zero ad scripts', async ({
  page,
}) => {
  const guards = attachRuntimeGuards(page)

  const trustPages: {
    path: string
    testId: string
    expectedText: string | RegExp
  }[] = [
    {
      path: '/about',
      testId: 'about-page',
      expectedText: 'not affiliated with, endorsed by, or connected to',
    },
    {
      path: '/methodology',
      testId: 'methodology-page',
      expectedText: 'Hybrid Seasonal Mean-Reverting',
    },
    {
      path: '/privacy',
      testId: 'privacy-page',
      expectedText: '個人情報保護法',
    },
    {
      path: '/terms',
      testId: 'terms-page',
      expectedText: 'not legal advice',
    },
    {
      path: '/contact',
      testId: 'contact-page',
      expectedText: '行政書士法',
    },
  ]

  for (const item of trustPages) {
    const res = await page.goto(item.path)
    expect(res?.status(), `Expected HTTP 200 for ${item.path}`).toBe(200)
    await expect(page.getByTestId(item.testId)).toBeVisible()
    await expect(page.getByTestId(item.testId)).toContainText(item.expectedText)
    await expect(page.getByTestId('site-nav')).toBeVisible()
    await expect(page.getByTestId('site-footer')).toBeVisible()
  }

  // Verify APPI external transmission disclosure table on /privacy
  await page.goto('/privacy')
  await expect(page.getByTestId('appi-disclosure-table')).toBeVisible()
  await expect(page.getByTestId('appi-disclosure-table')).toContainText(
    'Google LLC (Google Analytics)'
  )

  await guards.assertClean()
})

test('handles unpopulated /coe tables and defensive /rankings offices schema gracefully', async ({
  page,
}) => {
  const guards = attachRuntimeGuards(page)

  await page.route('**/api/coe**', async (route) => {
    await route.fulfill({
      json: {
        available: false,
        latest_month: null,
        source: 'e-Stat COE Series',
        offices: [],
        note: 'COE dataset has not been imported yet.',
      },
    })
  })
  await page.route('**/api/processing-days**', async (route) => {
    await route.fulfill({
      json: {
        available: false,
        reporting_period: null,
        source_url:
          'https://www.moj.go.jp/isa/applications/resources/nyuukokukanri07_00138.html',
        categories: [],
        note: 'ISA processing days table awaiting monthly import.',
      },
    })
  })

  const coeRes = await page.goto('/coe')
  expect(coeRes?.status()).toBe(200)
  await expect(page.getByTestId('coe-unpopulated-card')).toContainText(
    'COE dataset has not been imported yet.'
  )
  await expect(page.getByTestId('isa-days-unpopulated-card')).toContainText(
    'ISA processing days table awaiting monthly import.'
  )

  await page.route('**/api/rankings**', async (route) => {
    await route.fulfill({
      json: {
        application_type: 'extension',
        reporting_month: '2026-09',
        window_months: 12,
        offices: mockRankingsResponse.bureaus,
      },
    })
  })

  const rankingsRes = await page.goto('/rankings?application_type=extension')
  expect(rankingsRes?.status()).toBe(200)
  await expect(page.getByTestId('fastest-bureau')).toContainText('Sapporo')
  await expect(page.getByTestId('slowest-bureau')).toContainText('Tokyo')

  await guards.assertClean()
})
