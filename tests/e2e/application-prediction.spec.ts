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
    submitted_from: '2025-01-01T00:00:00.000+09:00',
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
}

const mockApiResponses = async (
  page: Page,
  prediction: BackendPredictionResponse = predictionResponse
) => {
  const predictionRequests: URL[] = []

  await page.route('**/api/meta/latest', async (route) => {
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

  return { predictionRequests }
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
  await applyApiHar(page, name)
  await page.goto('/')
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

test('loads the prediction form with mocked metadata', async ({ page }) => {
  await openPredictionPage(page)

  await expect(page.getByTestId('location-select')).toBeVisible()
  await expect(page.getByTestId('application-type-select')).toBeVisible()
  await expect(page.getByTestId('submission-date-input')).toBeVisible()
  await expect(page.getByTestId('prediction-submit')).toBeVisible()
  await expect(page.getByTestId('prediction-chart-placeholder')).toBeVisible()
  await expect(page.getByTestId('prediction-estimation')).toBeVisible()
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText('-')
})

test('submits the default prediction request and renders results @har:prediction-default', async ({
  page,
}) => {
  await openPredictionPageWithHar(page, 'prediction-default')

  const predictionRequest = await submitPrediction(
    page,
    recordedEstimationPattern
  )
  await expect(page.getByTestId('prediction-chart-placeholder')).toBeHidden()
  await expect(
    page.getByTestId('prediction-chart').locator('canvas')
  ).toHaveCount(1)

  expectPredictionRequest(predictionRequest, {
    location: 'tokyo',
    applicationType: 'permanent_residence',
  })
})

test('uses changed select values in the prediction request @har:prediction-osaka-extension', async ({
  page,
}) => {
  await openPredictionPageWithHar(page, 'prediction-osaka-extension')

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

test('keeps the placeholder for a successful prediction with no chart data', async ({
  page,
}) => {
  const emptyPredictionResponse: BackendPredictionResponse = {
    ...predictionResponse,
    burn_down_data: [],
    predicted_zero_month_average: null,
    predicted_zero_month_weighted: null,
  }
  const { predictionRequests } = await openPredictionPage(
    page,
    emptyPredictionResponse
  )

  await submitPrediction(page, '-')

  await expect(page.getByTestId('prediction-chart-placeholder')).toBeVisible()
  await expect(page.getByTestId('prediction-chart')).toBeHidden()
  expect(predictionRequests).toHaveLength(1)
})

test('shows an inline error when the prediction request times out', async ({
  page,
}) => {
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
  await page.getByTestId('prediction-submit').click()

  await expect(page.getByTestId('prediction-error')).toHaveText(
    'The prediction request timed out. Please try again.'
  )
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText('-')
  expect(pageErrors).toEqual([])
})

test('renders the month when the API reports zero in observed data', async ({
  page,
}) => {
  const sameMonthPredictionResponse: BackendPredictionResponse = {
    ...predictionResponse,
    predicted_zero_month_average: 'Apr 2025',
    predicted_zero_month_weighted: 'Apr 2025',
  }

  await openPredictionPage(page, sameMonthPredictionResponse)
  await submitPrediction(page, 'April 2025')
})

test('keeps filters usable during startup and refreshes the submitted prediction on publication', async ({
  page,
}) => {
  await page.clock.install()
  let releaseMetadata!: () => void
  const waitForMetadata = new Promise<void>((resolve) => {
    releaseMetadata = resolve
  })
  let month = '2025-03'
  let latestEstimate = '2025-06'
  const predictionRequests: URL[] = []
  await page.route('**/api/meta/latest', async (route) => {
    await waitForMetadata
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
  await page.getByTestId('location-select').click()
  await page.getByTestId('location-option-osaka').click()
  releaseMetadata()
  await expect(page.getByRole('status')).toContainText(
    'Data through March 2025'
  )
  expect(predictionRequests).toHaveLength(0)
  await submitPrediction(page)
  await page.getByTestId('location-select').click()
  await page.getByTestId('location-option-tokyo').click()

  month = '2025-04'
  await page.clock.fastForward(60 * 60 * 1000 + 1)
  await expect(page.getByRole('status')).toContainText(
    'Data through April 2025'
  )
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'June 2025'
  )
  latestEstimate = '2025-07'
  await page.clock.fastForward(60 * 60 * 1000 + 1)
  await expect(page.getByTestId('prediction-estimation-value')).toHaveText(
    'July 2025'
  )
  for (const request of predictionRequests) {
    expect(request.searchParams.get('location')).toBe('osaka')
    expect(request.searchParams.get('submitted_from')).toBe(
      '2025-03-01T00:00:00.000+09:00'
    )
  }
  await expect(page.getByTestId('location-select')).toContainText('Tokyo')
})

test('recovers from unavailable metadata without inventing a cutoff', async ({
  page,
}) => {
  let available = false
  await page.route('**/api/meta/latest', (route) =>
    route.fulfill(
      available ? { json: latestMetadataResponse } : { status: 504, json: {} }
    )
  )
  await page.goto('/')
  await expect(
    page
      .getByRole('alert')
      .filter({ hasText: 'Couldn’t check the latest published month' })
  ).toBeVisible()
  await expect(page.getByTestId('prediction-submit')).toBeDisabled()
  available = true
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('status')).toContainText(
    'Data through March 2025'
  )
  await expect(page.getByTestId('prediction-submit')).toBeEnabled()
})
