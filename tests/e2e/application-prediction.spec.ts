import { expect, test, type Page } from '@playwright/test'
import type { BackendPredictionResponse } from '../../utils/backendApi'
import { applyApiHar } from './support/apiHar'

const latestMetadataResponse = {
  latest_month: '2025-03',
  latest_date: '2025-03-01T00:00:00+09:00',
  row_count: 1234,
}

const predictionResponse: BackendPredictionResponse = {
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
}

const emptyPredictionResponse: BackendPredictionResponse = {
  ...predictionResponse,
  burn_down_data: [],
  predicted_zero_month_average: null,
  predicted_zero_month_weighted: null,
}

const septemberTrends: NonNullable<BackendPredictionResponse['office_trends']> =
  {
    reporting_month: '2026-09',
    months: [
      { month: '2025-10', received: 3400, processed: 2400 },
      { month: '2025-11', received: 3800, processed: 2500 },
      { month: '2025-12', received: 3500, processed: 2600 },
      { month: '2026-01', received: 4300, processed: 2700 },
      { month: '2026-02', received: 0, processed: null },
      { month: '2026-03', received: 3900, processed: 2700 },
      { month: '2026-04', received: 4200, processed: 2400 },
      { month: '2026-05', received: 4400, processed: 2800 },
      { month: '2026-06', received: 4500, processed: 3219 },
      { month: '2026-07', received: 4900, processed: 3713 },
      { month: '2026-08', received: 7204, processed: 3054 },
      { month: '2026-09', received: 24239, processed: 2088 },
    ],
    prior_received_record: 7204,
    prior_received_months: 68,
    seasonal_received: { min: 3204, max: 3789, count: 5 },
    previous_forecast: {
      reporting_month: '2026-08',
      predicted_zero_month_average: '2027-04',
      predicted_zero_month_weighted: '2027-04',
    },
  }

const mockApiResponses = async (
  page: Page,
  prediction: BackendPredictionResponse = predictionResponse
) => {
  const metadataRequests: URL[] = []
  const predictionRequests: URL[] = []

  await page.route('**/api/meta/latest', async (route) => {
    metadataRequests.push(new URL(route.request().url()))
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(latestMetadataResponse),
    })
  })

  await page.route('**/api/predictions**', async (route) => {
    predictionRequests.push(new URL(route.request().url()))
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(prediction),
    })
  })

  return { metadataRequests, predictionRequests }
}

const openPredictionPage = async (
  page: Page,
  prediction?: BackendPredictionResponse
) => {
  const api = await mockApiResponses(page, prediction)
  await page.goto('/')
  return api
}

const openPredictionPageWithHar = async (page: Page, name: string) => {
  await applyApiHar(
    page,
    name,
    name === 'prediction-osaka-extension' ? 'prediction-default' : undefined
  )
  const response = page.waitForResponse(
    (res) => res.url().includes('/api/predictions') && res.ok()
  )
  await page.goto('/')
  return new URL((await response).url())
}

const submitPrediction = async (
  page: Page,
  expectedEstimation: string | RegExp = 'April 2025 - May 2025'
) => {
  const predictionRequest = page.waitForRequest('**/api/predictions**')

  await page.getByTestId('prediction-submit').click()
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    expectedEstimation
  )

  return new URL((await predictionRequest).url())
}

const recordedEstimationPattern = /^[A-Z][a-z]+ \d{4}(?: - [A-Z][a-z]+ \d{4})?$/

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-05-11T12:00:00+09:00'))
})

const expectPredictionRequest = (
  request: URL,
  expected: { location: string; applicationType: string }
) => {
  expect(request.searchParams.get('location')).toBe(expected.location)
  expect(request.searchParams.get('application_type')).toBe(
    expected.applicationType
  )
  expect(request.searchParams.get('submitted_from')).toBeTruthy()
}

test('loads the forecast for the preselected filing details on desktop @har:prediction-default', async ({
  page,
}) => {
  const predictionRequest = await openPredictionPageWithHar(
    page,
    'prediction-default'
  )

  await expect(page.getByTestId('submitted-filters')).toHaveCount(0)
  await expect(
    page.getByRole('textbox', { name: 'Submission month' })
  ).toHaveValue('January 2026')
  const estimate = page.getByTestId('prediction-estimation-value')
  await expect(estimate).toHaveText(recordedEstimationPattern)
  await expect(page.getByText(/example forecast/i)).toHaveCount(0)
  await expect(estimate).toBeInViewport()
  await expect(page.locator('.forecast-implication')).toBeInViewport()
  const banner = page.getByRole('region', { name: 'Processing outlook' })
  const controlIds = [
    'location-select',
    'application-type-select',
    'submission-date-input',
    'prediction-submit',
  ]
  const bounds = await Promise.all(
    controlIds.map(async (id) => {
      await expect(page.getByTestId(id)).toHaveCount(1)
      const control = banner.getByTestId(id)
      await expect(control).toBeInViewport()
      return (await control.boundingBox())!
    })
  )
  for (const [index, box] of bounds.entries()) {
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.y + box.height).toBeCloseTo(bounds[0].y + bounds[0].height, 0)
    if (index > 0) {
      expect(box.x).toBeGreaterThan(
        bounds[index - 1].x + bounds[index - 1].width
      )
    }
  }
  await expect(page.getByRole('link', { name: 'e-Stat data' })).toHaveCount(0)
  await expect(
    page.getByTestId('prediction-chart').locator('canvas')
  ).toHaveCount(1)
  if (!process.env.PLAYWRIGHT_HAR_MODE) {
    await expect(page.getByText('Forecast change unavailable')).toBeVisible()
    await expect(
      page.getByRole('region', { name: 'Office processing and intake' })
    ).toHaveCount(0)
  }

  expectPredictionRequest(predictionRequest, {
    location: 'tokyo',
    applicationType: 'permanent_residence',
  })
})

test('explains office activity and reconstructed clearance from the same forecast request on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const septemberLatest = {
    latest_month: '2026-09',
    latest_date: '2026-09-01T00:00:00+09:00',
    row_count: 1234,
  }
  const metadataRequests: URL[] = []
  await page.route('**/api/meta/latest', (route) => {
    metadataRequests.push(new URL(route.request().url()))
    return route.fulfill({ json: septemberLatest })
  })
  const predictionRequests: URL[] = []
  await page.route('**/api/predictions**', (route) => {
    predictionRequests.push(new URL(route.request().url()))
    return route.fulfill({
      json: {
        ...predictionResponse,
        filters: {
          ...predictionResponse.filters,
          submitted_from: '2026-01-01T00:00:00+09:00',
          stats_to: '2026-09-01T00:00:00+09:00',
        },
        latest: septemberLatest,
        predicted_zero_month_average: '2027-05',
        predicted_zero_month_weighted: '2027-04',
        office_trends: septemberTrends,
      },
    })
  })

  await page.goto('/')
  const estimate = page.getByTestId('prediction-estimation-value')
  await expect(estimate).toHaveText('April 2027 - May 2027')
  await expect(estimate).toBeInViewport()
  const planning = page.getByText(
    'April 2027 is still the earliest estimate. Leave room in your plans through May 2027.'
  )
  await expect(planning).toBeInViewport()
  await expect(
    page.getByRole('heading', { name: 'Latest estimate moved 1 month later' })
  ).toBeInViewport()
  const banner = page.getByRole('region', { name: 'Processing outlook' })
  await expect(
    banner.getByRole('combobox', { name: 'Location' })
  ).toBeInViewport()
  await expect(
    banner.getByRole('combobox', { name: 'Application type' })
  ).toBeInViewport()
  await expect(
    banner.getByRole('textbox', { name: 'Submission month' })
  ).toBeInViewport()
  await expect(
    banner.getByRole('button', { name: 'Update forecast' })
  ).toBeInViewport()
  await expect(
    page.getByText(
      'In September, about 32% fewer permanent residence applications were processed than in August.'
    )
  ).toBeInViewport()
  await expect(
    page.getByRole('link', { name: 'See office activity' })
  ).toBeInViewport()
  const [request] = predictionRequests
  expect(request.searchParams.get('location')).toBe('tokyo')
  expect(request.searchParams.get('application_type')).toBe(
    'permanent_residence'
  )
  expect(request.searchParams.get('submitted_from')).toBeNull()
  expect(request.searchParams.get('stats_to')).toBeNull()
  expect(metadataRequests).toHaveLength(0)
  const office = page.getByRole('region', {
    name: 'Office processing and intake',
  })
  await expect(
    office.getByText('Tokyo · Permanent residence · September 2026')
  ).toBeVisible()
  await expect(
    office.getByText('September intake hit a new high.', { exact: false })
  ).toBeVisible()
  await expect(office.locator('[data-tone="unfavorable"]')).toContainText(
    'About 32% fewer processed'
  )
  await expect(office.locator('[data-tone="favorable"]')).toContainText(
    'About 5% more processed'
  )
  await expect(office).toContainText('24,239')
  await expect(office.getByText('About 236% more vs August')).toBeVisible()
  await expect(office).toContainText('2,088')
  await expect(office).toContainText('+22,151')
  await expect(office).toContainText('previous high was 7,204')
  await expect(office).toContainText(
    'Across 5 previous Septembers, receipts ranged from 3,204 to 3,789'
  )
  await expect(office).toContainText('About 32% fewer')
  await expect(office).toContainText('September 2,088 · August 3,054')
  await expect(office).toContainText('About 5% more')
  await expect(office).toContainText(
    'Jul–Sep 2026 2,951.67/month · Apr–Jun 2026 2,806.33/month'
  )

  const comparison = page.getByTestId('forecast-comparison')
  await expect(comparison).toContainText('April 2027')
  await expect(comparison).toContainText(
    'Previous estimate: April 2027, reconstructed using rates through August 2026.'
  )
  const history = page.getByRole('region', {
    name: 'Office applications by month',
  })
  await expect(history).toContainText(
    'Tokyo · Permanent residence · Oct 2025 – Sep 2026'
  )
  const backlog = page.getByRole('region', {
    name: 'Backlog for this filing group',
  })
  await expect(history.locator('canvas')).toHaveCount(1)
  const mobileBacklog = (await backlog.boundingBox())!
  const mobileHistory = (await history.boundingBox())!
  expect(mobileHistory.y).toBeGreaterThan(
    mobileBacklog.y + mobileBacklog.height
  )

  const summary = history.getByText('View monthly activity data')
  await summary.focus()
  await page.keyboard.press('Enter')
  const table = history.getByRole('table', {
    name: 'Monthly applications received and processed',
  })
  await expect(table.getByRole('row')).toHaveCount(13)
  await expect(
    table.getByRole('row', { name: 'Feb 2026 0 Unavailable' })
  ).toBeVisible()
  await expect(
    table.getByRole('row', { name: 'Sep 2026 24,239 2,088' })
  ).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390
  )

  await summary.click()
  await page.setViewportSize({ width: 1440, height: 900 })
  const desktopBacklog = (await backlog.boundingBox())!
  const desktopHistory = (await history.boundingBox())!
  expect(desktopHistory.y).toBeCloseTo(desktopBacklog.y, 0)
  expect(desktopHistory.x).toBeGreaterThan(
    desktopBacklog.x + desktopBacklog.width
  )
  expect(desktopHistory.width).toBeCloseTo(desktopBacklog.width, 0)
  const backlogPlot = (await backlog.locator('canvas').boundingBox())!
  const historyPlot = (await history.locator('canvas').boundingBox())!
  expect(historyPlot.y).toBeCloseTo(backlogPlot.y, 0)
  expect(historyPlot.height).toEqual(backlogPlot.height)
  await summary.click()
  await expect(table).toBeVisible()
  expect((await backlog.boundingBox())!.height).toBeCloseTo(
    desktopBacklog.height,
    0
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(390)
  expect(predictionRequests).toHaveLength(1)
})

test('uses changed select values in the prediction request @har:prediction-osaka-extension', async ({
  page,
}) => {
  await openPredictionPageWithHar(page, 'prediction-osaka-extension')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    recordedEstimationPattern
  )

  await page.getByTestId('location-select').click()
  await page.getByTestId('location-option-osaka').click()

  await page.getByTestId('application-type-select').click()
  await page.getByTestId('application_type-option-extension').click()

  const predictionRequest = await submitPrediction(
    page,
    recordedEstimationPattern
  )

  expectPredictionRequest(predictionRequest, {
    location: 'osaka',
    applicationType: 'extension',
  })
})

test('keeps a long mobile draft separate from the displayed forecast until keyboard submit', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 750 })
  const { predictionRequests } = await openPredictionPage(page)
  const estimate = page.getByTestId('prediction-estimation-value')
  await expect(estimate).toHaveText('April 2025 - May 2025')

  await page.getByTestId('application-type-select').click()
  const longOption = page.getByRole('option', {
    name: 'Residence status acquisition',
  })
  await expect(longOption).toBeInViewport()
  await longOption.click()
  await expect(page.getByTestId('application-type-select')).toContainText(
    'Residence status acquisition'
  )

  const month = page.getByRole('textbox', { name: 'Submission month' })
  await month.click()
  const calendar = page.locator('.react-datepicker-popper')
  await expect(calendar).toBeInViewport({ ratio: 1 })
  await page.getByRole('option', { name: 'Choose February 2025' }).click()
  await expect(month).toHaveValue('February 2025')
  await expect(page.getByTestId('submitted-filters')).toHaveText(
    'Tokyo · Permanent residence · Submitted March 2025'
  )
  await expect(estimate).toHaveText('April 2025 - May 2025')
  expect(predictionRequests).toHaveLength(1)

  const submit = page.getByRole('button', { name: 'Update forecast' })
  await month.focus()
  await page.keyboard.press('Tab')
  await expect(submit).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', { name: 'Processing outlook' })
  ).toBeFocused()
  await expect.poll(() => predictionRequests.length).toBe(2)
  expect(predictionRequests[1].searchParams.get('application_type')).toBe(
    'residence_status_acquisition'
  )
  expect(predictionRequests[1].searchParams.get('submitted_from')).toBe(
    '2025-02-01T00:00:00.000+09:00'
  )
  await expect(page.getByTestId('submitted-filters')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  )
})

test('explains a successful forecast with no chart data', async ({ page }) => {
  const { predictionRequests } = await openPredictionPage(
    page,
    emptyPredictionResponse
  )

  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'Unavailable'
  )
  await expect(page.getByTestId('forecast-status')).toContainText(
    'No backlog data for this selection'
  )

  await expect(page.getByTestId('prediction-chart-placeholder')).toBeVisible()
  await expect(page.getByTestId('prediction-chart')).toBeHidden()
  await page.getByRole('combobox', { name: 'Location' }).click()
  await page.getByRole('option', { name: 'Osaka', exact: true }).click()
  await expect(page.locator('.forecast-selection')).toHaveText(
    'Results for Tokyo · Permanent residence · Submitted March 2025'
  )
  expect(predictionRequests).toHaveLength(1)
})

test('keeps a usable estimate when monthly backlog data is missing', async ({
  page,
}) => {
  await openPredictionPage(page, { ...predictionResponse, burn_down_data: [] })
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  await expect(page.getByTestId('forecast-status')).toContainText(
    'Monthly backlog data is unavailable for this selection.'
  )
  await expect(page.getByTestId('prediction-chart')).toBeHidden()
})

test('keeps keyboard focus through repeated forecast timeout and recovery', async ({
  page,
}) => {
  let returnForecast = false
  let waitForRetry: Promise<void> | undefined
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.route('**/api/meta/latest', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(latestMetadataResponse),
    })
  })

  await page.route('**/api/predictions**', async (route) => {
    await waitForRetry
    if (returnForecast) {
      await route.fulfill({ json: predictionResponse })
      return
    }
    await route.fulfill({
      status: 504,
      contentType: 'application/json',
      body: JSON.stringify({
        detail: {
          code: 'backend_proxy_timeout',
        },
      }),
    })
  })

  await page.goto('/')

  await expect(page.getByTestId('prediction-error')).toHaveText(
    'The prediction request timed out. Please try again.'
  )
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'Unavailable'
  )
  const retry = page.getByRole('button', { name: 'Retry forecast' })
  const heading = page.getByRole('heading', { name: 'Processing outlook' })
  let finishRetry!: () => void
  waitForRetry = new Promise<void>((resolve) => {
    finishRetry = resolve
  })
  await retry.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('forecast-status')).toContainText(
    'Requesting forecast'
  )
  await expect(heading).toBeFocused()
  await expect(heading).toHaveCSS('outline-style', 'solid')
  finishRetry()
  await expect(page.getByTestId('prediction-error')).toBeVisible()
  await expect(heading).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('combobox', { name: 'Location' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('combobox', { name: 'Application type' })
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('textbox', { name: 'Submission month' })
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', { name: 'Update forecast' })
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(retry).toBeFocused()

  returnForecast = true
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  await expect(page.getByTestId('prediction-error')).toBeHidden()
  await expect(heading).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('combobox', { name: 'Location' })).toBeFocused()
  expect(pageErrors).toEqual([])
})

test('renders the month when the API reports zero in observed data', async ({
  page,
}) => {
  const sameMonthPredictionResponse: BackendPredictionResponse = {
    ...predictionResponse,
    predicted_zero_month_average: 'Mar 2025',
    predicted_zero_month_weighted: 'Mar 2025',
    burn_down_data: [
      ...predictionResponse.burn_down_data.slice(0, 2),
      {
        month: 'Mar 2025',
        remaining_actual: 0,
        remaining_average_predicted_burn: 0,
        remaining_weighted_predicted_burn: 0,
      },
    ],
  }

  await openPredictionPage(page, sameMonthPredictionResponse)
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'March 2025'
  )
  await expect(page.locator('.forecast-implication')).toContainText(
    'the model puts this group’s clearance in March 2025'
  )
})

test('keeps filters usable during startup and refreshes the submitted prediction on publication', async ({
  page,
}) => {
  await page.clock.install()
  let releaseStartup!: () => void
  const waitForStartup = new Promise<void>((resolve) => {
    releaseStartup = resolve
  })
  let month = '2025-03'
  let latestEstimate = '2025-06'
  const metadataRequests: URL[] = []
  const predictionRequests: URL[] = []
  await page.route('**/api/meta/latest', async (route) => {
    metadataRequests.push(new URL(route.request().url()))
    await route.fulfill({
      json: {
        latest_month: month,
        latest_date: month + '-01T00:00:00+09:00',
        row_count: 672,
      },
    })
  })
  await page.route('**/api/predictions**', async (route) => {
    const url = new URL(route.request().url())
    predictionRequests.push(url)
    if (!url.searchParams.has('submitted_from')) {
      await waitForStartup
      await route.fulfill({
        json: {
          ...predictionResponse,
          latest: {
            latest_month: month,
            latest_date: month + '-01T00:00:00+09:00',
            row_count: 672,
          },
        },
      })
      return
    }
    const nextRelease =
      url.searchParams.get('stats_to') === '2025-04-01T00:00:00+09:00'
    await route.fulfill({
      json: nextRelease
        ? {
            ...predictionResponse,
            predicted_zero_month_average: latestEstimate,
            predicted_zero_month_weighted: latestEstimate,
          }
        : predictionResponse,
    })
  })
  await page.goto('/')
  await expect(page.getByTestId('prediction-submit')).toBeDisabled()
  await expect(page.getByTestId('forecast-status')).toContainText(
    'Requesting forecast'
  )
  await expect(page.getByTestId('forecast-status')).toContainText(
    'Checking the latest published month'
  )
  await expect(page.getByTestId('prediction-chart')).toBeHidden()
  await page.getByTestId('location-select').click()
  await page.getByTestId('location-option-osaka').click()
  expect(metadataRequests).toHaveLength(0)
  releaseStartup()
  await expect(page.getByTestId('publication-status')).toContainText(
    'Data through March 2025'
  )
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  expect(predictionRequests).toHaveLength(1)
  expect(metadataRequests).toHaveLength(0)
  expect(predictionRequests[0].searchParams.get('location')).toBe('tokyo')
  expect(predictionRequests[0].searchParams.get('submitted_from')).toBeNull()
  await expect(
    page.getByRole('textbox', { name: 'Submission month' })
  ).toHaveValue('March 2025')
  await expect(page.getByTestId('location-select')).toContainText('Osaka')
  await submitPrediction(page)
  await page.getByTestId('location-select').click()
  await page.getByTestId('location-option-tokyo').click()

  month = '2025-04'
  await page.clock.fastForward(60 * 60 * 1000 + 1)
  await expect(page.getByTestId('publication-status')).toContainText(
    'Data through April 2025'
  )
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'June 2025'
  )
  expect(metadataRequests.length).toBeGreaterThanOrEqual(1)
  latestEstimate = '2025-07'
  await page.clock.fastForward(60 * 60 * 1000 + 1)
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'July 2025'
  )
  for (const request of predictionRequests.slice(1)) {
    expect(request.searchParams.get('location')).toBe('osaka')
    expect(request.searchParams.get('submitted_from')).toBe(
      '2025-03-01T00:00:00.000+09:00'
    )
  }
  await expect(page.getByTestId('location-select')).toContainText('Tokyo')
})

test('keeps keyboard focus through repeated metadata failure and recovery', async ({
  page,
}) => {
  let available = false
  let waitForRetry: Promise<void> | undefined
  await page.route('**/api/meta/latest', async (route) => {
    await waitForRetry
    await route.fulfill(
      available ? { json: latestMetadataResponse } : { status: 504, json: {} }
    )
  })
  await page.goto('/')
  await expect(
    page
      .getByRole('alert')
      .filter({ hasText: 'Couldn’t check the latest published month' })
  ).toBeVisible()
  await expect(page.getByTestId('prediction-submit')).toBeDisabled()
  const heading = page.getByRole('heading', { name: 'Processing outlook' })
  const location = page.getByRole('combobox', { name: 'Location' })
  const retry = page.getByRole('button', { name: 'Retry publication check' })
  let finishRetry!: () => void
  waitForRetry = new Promise<void>((resolve) => {
    finishRetry = resolve
  })
  await retry.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('publication-status')).toContainText(
    'Checking the latest published month'
  )
  await expect(heading).toBeFocused()
  await expect(heading).toHaveCSS('outline-style', 'solid')
  finishRetry()
  await expect(retry).toBeVisible()
  await expect(heading).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(location).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('combobox', { name: 'Application type' })
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(retry).toBeFocused()

  available = true
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('publication-status')).toContainText(
    'Data through March 2025'
  )
  await expect(page.getByTestId('prediction-submit')).toBeEnabled()
  await expect(heading).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(location).toBeFocused()
})

test('shows the real request and submitted filters on a reduced-motion phone layout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/api/meta/latest', (route) =>
    route.fulfill({ json: latestMetadataResponse })
  )
  let releasePrediction!: () => void
  const waitForPrediction = new Promise<void>((resolve) => {
    releasePrediction = resolve
  })
  await page.route('**/api/predictions**', async (route) => {
    const url = new URL(route.request().url())
    if (!url.searchParams.has('submitted_from')) {
      await route.fulfill({ status: 422, json: {} })
      return
    }
    await waitForPrediction
    const lastReading = predictionResponse.burn_down_data[2]
    await route.fulfill({
      json: {
        ...predictionResponse,
        burn_down_data: [
          ...predictionResponse.burn_down_data.slice(0, 2),
          {
            ...lastReading,
            remaining_average_predicted_burn: null,
            remaining_weighted_predicted_burn: null,
          },
          { ...lastReading, remaining_actual: null },
        ],
      },
    })
  })

  const outgoing = page.waitForRequest(
    (request) =>
      request.url().includes('/api/predictions') &&
      new URL(request.url()).searchParams.has('submitted_from')
  )
  await page.goto('/')
  const submit = page.getByRole('button', { name: 'Update forecast' })
  await expect(submit).toBeEnabled()
  await expect(
    page.getByRole('textbox', { name: 'Submission month' })
  ).toHaveValue('March 2025')

  const { searchParams } = new URL((await outgoing).url())
  expect(searchParams.get('stats_to')).toBe(latestMetadataResponse.latest_date)
  await expect(page.getByTestId('forecast-status')).toContainText(
    'Requesting forecast'
  )
  await expect(page.getByTestId('forecast-status')).toContainText(
    'average and weighted backlog projections using processing rates through March 2025'
  )
  await expect(page.getByTestId('prediction-chart')).toBeHidden()
  const title = page.getByRole('heading', { name: 'Processing outlook' })
  await expect(title).toBeInViewport()
  await title.focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('combobox', { name: 'Location' })).toBeFocused()
  await expect(
    page.locator('.forecast-activity-running span').first()
  ).toHaveCSS('animation-name', 'none')

  await page.getByRole('combobox', { name: 'Location' }).focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.type('osaka')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('location-select')).toContainText('Osaka')
  await expect(page.getByTestId('submitted-filters')).toHaveText(
    'Tokyo · Permanent residence · Submitted March 2025'
  )

  releasePrediction()
  await expect(page.getByTestId('forecast-status')).toContainText(
    'Forecast loaded'
  )
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  await expect(
    page.getByTestId('prediction-chart').locator('canvas')
  ).toHaveCount(1)
  await expect(page.locator('.chart-result')).toHaveCSS(
    'animation-name',
    'none'
  )
  await page.getByText('View chart data').focus()
  await page.keyboard.press('Enter')
  const cutoffRow = page
    .getByRole('table')
    .getByRole('row')
    .filter({ hasText: '2025-03' })
  await expect(cutoffRow).toHaveCount(1)
  await expect(cutoffRow.getByRole('cell')).toHaveText(['20', '10', '5'])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390
  )
})

test('preserves the previous forecast cutoff when a new publication refresh fails', async ({
  page,
}) => {
  await page.clock.install()
  let updated = false
  let retrySucceeded = false
  let releaseRefresh!: () => void
  const waitForRefresh = new Promise<void>((resolve) => {
    releaseRefresh = resolve
  })
  const forCutoff = (index: number) =>
    septemberTrends.months.map((row, offset) => ({
      ...row,
      month: new Date(Date.UTC(2024, index + offset, 1))
        .toISOString()
        .slice(0, 7),
    }))
  await page.route('**/api/meta/latest', (route) =>
    route.fulfill({
      json: updated
        ? {
            ...latestMetadataResponse,
            latest_month: '2025-04',
            latest_date: '2025-04-01T00:00:00+09:00',
          }
        : latestMetadataResponse,
    })
  )
  await page.route('**/api/predictions**', async (route) => {
    const request = new URL(route.request().url())
    if (
      !request.searchParams.has('stats_to') ||
      request.searchParams.get('stats_to') ===
        latestMetadataResponse.latest_date
    ) {
      await route.fulfill({
        json: {
          ...predictionResponse,
          office_trends: {
            ...septemberTrends,
            reporting_month: '2025-03',
            months: forCutoff(3),
            previous_forecast: {
              reporting_month: '2025-02',
              predicted_zero_month_average: '2025-04',
              predicted_zero_month_weighted: '2025-05',
            },
          },
        },
      })
      return
    }
    expectPredictionRequest(request, {
      location: 'tokyo',
      applicationType: 'permanent_residence',
    })
    await waitForRefresh
    await route.fulfill(
      retrySucceeded
        ? {
            json: {
              ...predictionResponse,
              predicted_zero_month_average: '2025-06',
              predicted_zero_month_weighted: '2025-06',
              office_trends: {
                ...septemberTrends,
                reporting_month: '2025-04',
                months: forCutoff(4),
                previous_forecast: {
                  reporting_month: '2025-03',
                  predicted_zero_month_average: null,
                  predicted_zero_month_weighted: '2025-05',
                },
              },
            },
          }
        : { status: 504, json: {} }
    )
  })

  await page.goto('/')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  await page.getByTestId('location-select').click()
  await page.getByTestId('location-option-osaka').click()
  await page.getByTestId('application-type-select').click()
  await page.getByTestId('application_type-option-extension').click()
  updated = true
  await page.clock.fastForward(60 * 60 * 1000 + 1)
  await expect(page.getByTestId('forecast-status')).toContainText(
    'Refreshing forecast'
  )
  await expect(page.getByTestId('forecast-status')).toContainText(
    'Showing the forecast based on rates through March 2025 while we request an update using rates through April 2025'
  )
  await expect(page.getByTestId('prediction-estimation')).toContainText(
    'Processing rates through March 2025'
  )
  await expect(page.getByTestId('office-reporting-month')).toHaveText(
    'March 2025'
  )
  await expect(page.getByTestId('forecast-comparison')).toContainText(
    'February 2025'
  )
  await expect(
    page.getByTestId('prediction-chart').locator('canvas')
  ).toHaveCount(1)
  releaseRefresh()
  await expect(page.getByTestId('prediction-error')).toContainText('timed out')
  await expect(page.getByTestId('forecast-status')).toContainText(
    'Showing the last forecast using processing rates through March 2025'
  )
  await expect(page.getByTestId('publication-status')).toHaveText(
    'Data through April 2025'
  )
  await expect(page.getByTestId('office-reporting-month')).toHaveText(
    'March 2025'
  )

  retrySucceeded = true
  await page.getByRole('button', { name: 'Retry forecast' }).click()
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'June 2025'
  )
  await expect(page.getByTestId('prediction-estimation')).toContainText(
    'Processing rates through April 2025'
  )
  await expect(page.getByTestId('prediction-error')).toBeHidden()
  const office = page.getByRole('region', {
    name: 'Office processing and intake',
  })
  await expect(office).toContainText('Tokyo · Permanent residence · April 2025')
  const comparison = page.getByTestId('forecast-comparison')
  await expect(comparison).toContainText(
    'Weighted estimate moved 1 month later'
  )
  await expect(comparison).not.toContainText('Earliest estimate')
})

test('explains a refresh when the previous response had no usable forecast', async ({
  page,
  context,
}) => {
  await page.clock.install()
  let updated = false
  let releaseRefresh!: () => void
  const waitForRefresh = new Promise<void>((resolve) => {
    releaseRefresh = resolve
  })
  await page.route('**/api/meta/latest', (route) =>
    route.fulfill({
      json: updated
        ? {
            ...latestMetadataResponse,
            latest_month: '2025-04',
            latest_date: '2025-04-01T00:00:00+09:00',
          }
        : latestMetadataResponse,
    })
  )
  await page.route('**/api/predictions**', async (route) => {
    const cutoff = new URL(route.request().url()).searchParams.get('stats_to')
    if (!cutoff || cutoff === latestMetadataResponse.latest_date) {
      await route.fulfill({ json: emptyPredictionResponse })
      return
    }
    await waitForRefresh
    await route.fulfill({ status: 504, json: {} })
  })

  await page.goto('/')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'Unavailable'
  )
  const status = page.getByTestId('forecast-status')
  await expect(status).toContainText('No backlog data for this selection')
  const location = page.getByRole('combobox', { name: 'Location' })
  await location.focus()
  await context.setOffline(true)
  await page.clock.fastForward(60 * 60 * 1000 + 1)
  await expect(status).toContainText('Waiting for a connection')
  await expect(status).toContainText(
    'The previous request returned no estimate or backlog data.'
  )

  updated = true
  await context.setOffline(false)
  await expect(status).toContainText('Refreshing forecast')
  await expect(status).toContainText(
    'The previous request returned no estimate or backlog data.'
  )
  await expect(status).toContainText(
    'using processing rates through April 2025'
  )
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'In progress'
  )
  await expect(page.getByTestId('prediction-chart')).toBeHidden()
  releaseRefresh()
  await expect(status).toContainText('Forecast refresh failed')
  await expect(location).toBeFocused()
  await expect(status).toContainText(
    'The previous request returned no estimate or backlog data.'
  )
  await expect(page.getByTestId('prediction-estimation')).not.toContainText(
    'March 2025'
  )
  await expect(
    page.getByRole('button', { name: 'Retry forecast' })
  ).toBeVisible()
})

const comparisonCases = [
  {
    name: 'a faster latest date',
    current: ['2027-04', '2027-04'],
    previous: ['2027-04', '2027-05'],
    heading: 'Latest estimate moved 1 month earlier',
    implication: 'Leave room in your plans through April 2027',
    tone: 'favorable',
  },
  {
    name: 'an unchanged estimate',
    current: ['2027-04', '2027-05'],
    previous: ['2027-04', '2027-05'],
    heading: 'Clearance estimate unchanged',
    implication: 'Leave room in your plans through May 2027',
    tone: 'neutral',
  },
  {
    name: 'opposite movements at the edges',
    current: ['2027-03', '2027-06'],
    previous: ['2027-04', '2027-05'],
    heading: 'The forecast range widened',
    implication:
      'The earliest estimate moved 1 month earlier and the latest moved 1 month later. Leave room in your plans through June 2027',
    tone: 'neutral',
  },
  {
    name: 'only one current method',
    current: [null, '2027-05'],
    previous: ['2027-04', '2027-04'],
    heading: 'Weighted estimate moved 1 month later',
    implication: 'Only one method gives a date. Use May 2027 as a rough guide',
    tone: 'unfavorable',
  },
  {
    name: 'a past projection',
    current: ['2025-04', '2025-05'],
    previous: ['2025-04', '2025-05'],
    heading: 'Clearance estimate unchanged',
    implication:
      'This forecast window has passed. It does not confirm clearance',
    tone: 'neutral',
  },
] as const

for (const scenario of comparisonCases) {
  test(`explains ${scenario.name}`, async ({ page }) => {
    await openPredictionPage(page, {
      ...predictionResponse,
      predicted_zero_month_average: scenario.current[0],
      predicted_zero_month_weighted: scenario.current[1],
      office_trends: {
        ...septemberTrends,
        reporting_month: '2025-03',
        previous_forecast: {
          reporting_month: '2025-02',
          predicted_zero_month_average: scenario.previous[0],
          predicted_zero_month_weighted: scenario.previous[1],
        },
      },
    })

    const comparison = page.getByTestId('forecast-comparison')
    await expect(
      comparison.getByRole('heading', { name: scenario.heading })
    ).toHaveAttribute('data-tone', scenario.tone)
    await expect(comparison.locator('.forecast-implication')).toContainText(
      scenario.implication
    )
  })
}

test('keeps a submitted filing group when the initial forecast finishes afterward', async ({
  page,
}) => {
  await page.route('**/api/meta/latest', (route) =>
    route.fulfill({ json: latestMetadataResponse })
  )
  let releaseInitial!: () => void
  const waitForInitial = new Promise<void>((resolve) => {
    releaseInitial = resolve
  })
  let respondedToInitial!: () => void
  const initialResponded = new Promise<void>((resolve) => {
    respondedToInitial = resolve
  })
  await page.route('**/api/predictions**', async (route) => {
    const url = new URL(route.request().url())
    if (!url.searchParams.has('submitted_from')) {
      await route.fulfill({ status: 422, json: {} })
      return
    }
    const location = url.searchParams.get('location')
    if (location === 'tokyo') {
      await waitForInitial
      try {
        await route.fulfill({ json: predictionResponse })
      } finally {
        respondedToInitial()
      }
    } else {
      await route.fulfill({
        json: {
          ...predictionResponse,
          predicted_zero_month_average: '2027-06',
          predicted_zero_month_weighted: '2027-06',
        },
      })
    }
  })

  const outgoing = page.waitForRequest(
    (request) =>
      request.url().includes('/api/predictions') &&
      new URL(request.url()).searchParams.has('submitted_from')
  )
  await page.goto('/')
  await outgoing
  await page.getByTestId('location-select').click()
  await page.getByTestId('location-option-osaka').click()
  const request = await submitPrediction(page, 'June 2027')
  expect(request.searchParams.get('submitted_from')).toBe(
    '2025-03-01T00:00:00.000+09:00'
  )
  expect(request.searchParams.get('location')).toBe('osaka')
  releaseInitial()
  await initialResponded
  await expect(
    page.getByRole('heading', { name: 'Processing outlook' })
  ).toBeFocused()
  await expect(page.getByTestId('submitted-filters')).toHaveCount(0)
  await expect(page.getByTestId('location-select')).toContainText('Osaka')
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'June 2027'
  )
})

test('preloads and loads the initial forecast in a single prediction request without /api/meta/latest', async ({
  page,
}) => {
  const { metadataRequests, predictionRequests } =
    await openPredictionPage(page)

  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  await expect(page.getByTestId('publication-status')).toContainText(
    'Data through March 2025'
  )
  await expect(
    page.getByRole('textbox', { name: 'Submission month' })
  ).toHaveValue('March 2025')
  await expect(page.getByTestId('prediction-submit')).toBeEnabled()
  await expect(page.getByTestId('submitted-filters')).toHaveCount(0)
  await expect(
    page.getByTestId('prediction-chart').locator('canvas')
  ).toHaveCount(1)

  const preloadLinks = page.locator('link[rel="preload"][as="fetch"]')
  expect(await preloadLinks.count()).toBeGreaterThanOrEqual(1)
  await expect(preloadLinks.first()).toHaveAttribute(
    'href',
    '/api/predictions?location=tokyo&application_type=permanent_residence'
  )
  await expect(preloadLinks.first()).toHaveAttribute('crossorigin', 'anonymous')
  await expect(
    page.locator('link[rel="preload"][href="/api/meta/latest"]')
  ).toHaveCount(0)
  expect(predictionRequests).toHaveLength(1)
  expect(predictionRequests[0].pathname).toBe('/api/predictions')
  expect(predictionRequests[0].searchParams.get('location')).toBe('tokyo')
  expect(predictionRequests[0].searchParams.get('application_type')).toBe(
    'permanent_residence'
  )
  expect(predictionRequests[0].searchParams.get('submitted_from')).toBeNull()
  expect(predictionRequests[0].searchParams.get('stats_to')).toBeNull()
  expect(metadataRequests).toHaveLength(0)
})

test('falls back to /api/meta/latest when the initial prediction response omits latest', async ({
  page,
}) => {
  const legacyPredictionResponse: BackendPredictionResponse = {
    ...predictionResponse,
    latest: undefined,
  }
  const { metadataRequests, predictionRequests } = await openPredictionPage(
    page,
    legacyPredictionResponse
  )

  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'April 2025 - May 2025'
  )
  await expect(page.getByTestId('publication-status')).toContainText(
    'Data through March 2025'
  )
  await expect(
    page.getByRole('textbox', { name: 'Submission month' })
  ).toHaveValue('March 2025')
  await expect(page.getByTestId('prediction-submit')).toBeEnabled()
  await expect(
    page.getByTestId('prediction-chart').locator('canvas')
  ).toHaveCount(1)

  expect(metadataRequests).toHaveLength(1)
  expect(predictionRequests).toHaveLength(2)
  expect(predictionRequests[0].searchParams.get('submitted_from')).toBeNull()
  expect(predictionRequests[1].searchParams.get('submitted_from')).toBe(
    '2025-03-01T00:00:00.000+09:00'
  )
  expect(predictionRequests[1].searchParams.get('stats_to')).toBe(
    latestMetadataResponse.latest_date
  )
})
