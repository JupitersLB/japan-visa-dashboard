import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  mapPredictionResponse,
  normalizeRatePercent,
  normalizeSubmissionTiming,
  type BackendPredictionResponse,
} from '@/utils/backendApi'
import {
  formatEstimate,
  formatV2Estimate,
} from '@/app/_components/ApplicationPrediction/PredictionDate'
import { calculateFilingPlan } from '@/app/_components/calculators/whenToApplyMath'

const originalEnv = process.env
const originalFetch = global.fetch

afterEach(() => {
  process.env = originalEnv
  global.fetch = originalFetch
  vi.resetModules()
})

const baseLegacyResponse: BackendPredictionResponse = {
  filters: {
    location: 'tokyo',
    application_type: 'permanent_residence',
    submitted_from: '2026-01-01T00:00:00+09:00',
    stats_from: '2025-10-01T00:00:00+09:00',
    stats_to: '2026-09-01T00:00:00+09:00',
  },
  burn_down_data: [
    {
      month: 'Jan 2026',
      remaining_actual: 49000,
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
  latest: {
    latest_month: '2026-09',
    latest_date: '2026-09-01T00:00:00+09:00',
    row_count: 672,
  },
}

describe('v2 prediction API mapping and legacy fallback', () => {
  it('maps exact verified v2 forecast_v2 and approval_stats payloads accurately', () => {
    const v2Payload: BackendPredictionResponse = {
      ...baseLegacyResponse,
      filters: {
        ...baseLegacyResponse.filters,
        submission_timing: 'late',
      },
      forecast_v2: {
        model: 'M7',
        submission_timing: 'late',
        p20_month: '2027-03',
        p50_month: '2027-05',
        p80_month: '2027-08',
        p20_months_from_submission: 14.2,
        p50_months_from_submission: 16.4,
        p80_months_from_submission: 19.1,
        monthly_rate_p20: 4120,
        monthly_rate_p50: 3510,
        monthly_rate_p80: 2890,
        elasticity: 0.14,
        burn_down_bands: [
          { month: 'Sep 2026', p20: 24613, p50: 24613, p80: 24613 },
          { month: 'Oct 2026', p20: 20493, p50: 21103, p80: 21723 },
          { month: 'Mar 2027', p20: 0, p50: 3553, p80: 7273 },
        ],
        regime_volatility_alert: {
          active: true,
          code: 'intake_surge_2026_09',
          message:
            'September 2026 PR filings surged 4.2x above prior monthly norms. Plan around Conservative (P80).',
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

    const mapped = mapPredictionResponse(v2Payload)

    expect(mapped.forecastV2).toBeDefined()
    expect(mapped.forecastV2?.model).toBe('M7')
    expect(mapped.forecastV2?.submissionTiming).toBe('late')
    expect(mapped.forecastV2?.p20Month?.toFormat('yyyy-MM')).toBe('2027-03')
    expect(mapped.forecastV2?.p50Month?.toFormat('yyyy-MM')).toBe('2027-05')
    expect(mapped.forecastV2?.p80Month?.toFormat('yyyy-MM')).toBe('2027-08')
    expect(mapped.forecastV2?.p20MonthsFromSubmission).toBe(14.2)
    expect(mapped.forecastV2?.p50MonthsFromSubmission).toBe(16.4)
    expect(mapped.forecastV2?.p80MonthsFromSubmission).toBe(19.1)
    expect(mapped.forecastV2?.monthlyRateP20).toBe(4120)
    expect(mapped.forecastV2?.monthlyRateP50).toBe(3510)
    expect(mapped.forecastV2?.monthlyRateP80).toBe(2890)
    expect(mapped.forecastV2?.elasticity).toBe(0.14)
    expect(mapped.forecastV2?.burnDownBands).toEqual([
      {
        month: 'Sep 2026',
        remainingActual: null,
        remainingP20: 24613,
        remainingP50: 24613,
        remainingP80: 24613,
      },
      {
        month: 'Oct 2026',
        remainingActual: null,
        remainingP20: 20493,
        remainingP50: 21103,
        remainingP80: 21723,
      },
      {
        month: 'Mar 2027',
        remainingActual: null,
        remainingP20: 0,
        remainingP50: 3553,
        remainingP80: 7273,
      },
    ])
    expect(mapped.forecastV2?.regimeVolatilityAlert).toMatchObject({
      active: true,
      code: 'intake_surge_2026_09',
      message:
        'September 2026 PR filings surged 4.2x above prior monthly norms. Plan around Conservative (P80).',
    })

    expect(mapped.approvalStats).toMatchObject({
      windowMonths: 12,
      approved: 26420,
      notApproved: 11880,
      otherProcessed: 940,
      latestMonth: '2026-09',
    })
    expect(mapped.approvalStats?.approvalRate).toBeCloseTo(68.98, 2)
    expect(mapped.approvalStats?.latestMonthApprovalRate).toBeCloseTo(67.4, 2)

    expect(formatV2Estimate(mapped.forecastV2)).toBe('March 2027 - August 2027')
  })

  it('preserves 100% legacy fallback when forecast_v2 and approval_stats are absent', () => {
    const mapped = mapPredictionResponse(baseLegacyResponse)

    expect(mapped.forecastV2).toBeUndefined()
    expect(mapped.approvalStats).toBeUndefined()
    expect(mapped.predictedZeroMonthAverage?.toFormat('yyyy-MM')).toBe(
      '2027-05'
    )
    expect(mapped.predictedZeroMonthWeighted?.toFormat('yyyy-MM')).toBe(
      '2027-04'
    )
    expect(
      formatEstimate(
        mapped.predictedZeroMonthAverage,
        mapped.predictedZeroMonthWeighted
      )
    ).toBe('April 2027 - May 2027')
    expect(formatV2Estimate(mapped.forecastV2)).toBe('')
  })

  it('normalizes rate percentages and submission timing defensively', () => {
    expect(normalizeRatePercent(0.725)).toBeCloseTo(72.5, 5)
    expect(normalizeRatePercent(72.5)).toBe(72.5)
    expect(normalizeRatePercent(0)).toBe(0)
    expect(normalizeRatePercent(-0.1)).toBeNull()
    expect(normalizeRatePercent(null)).toBeNull()
    expect(normalizeRatePercent(Number.NaN)).toBeNull()

    expect(normalizeSubmissionTiming('early')).toBe('early')
    expect(normalizeSubmissionTiming('mid')).toBe('mid')
    expect(normalizeSubmissionTiming('late')).toBe('late')
    expect(normalizeSubmissionTiming('unknown')).toBe('mid')
    expect(normalizeSubmissionTiming(undefined)).toBe('mid')
  })
})

describe('v2 proxy route handlers', () => {
  it('forwards submission_timing on /api/predictions and rejects invalid values', async () => {
    process.env = {
      ...originalEnv,
      FRONTEND_PROXY_RATE_LIMIT: '0',
      BACKEND_BASE_URL: 'http://backend.test',
    }
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(baseLegacyResponse), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    )
    global.fetch = fetchMock

    const { GET } = await import('@/app/api/predictions/route')
    const okRes = await GET(
      new NextRequest(
        'http://localhost/api/predictions?location=tokyo&application_type=permanent_residence&submission_timing=early'
      )
    )
    expect(okRes.status).toBe(200)
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      'http://backend.test/predictions?location=tokyo&application_type=permanent_residence&submission_timing=early'
    )

    const badRes = await GET(
      new NextRequest(
        'http://localhost/api/predictions?location=tokyo&submission_timing=tomorrow'
      )
    )
    expect(badRes.status).toBe(400)
    expect(badRes.headers.get('Cache-Control')).toBe('no-store')
    await expect(badRes.json()).resolves.toEqual({
      detail: {
        code: 'invalid_submission_timing',
        allowed: ['early', 'mid', 'late'],
      },
    })
  })

  it('proxies /api/rankings, /api/approval-rates, /api/coe, and /api/processing-days and rejects unknown params', async () => {
    process.env = {
      ...originalEnv,
      FRONTEND_PROXY_RATE_LIMIT: '0',
      BACKEND_BASE_URL: 'http://backend.test',
    }
    const fetchMock = vi.fn().mockImplementation(
      async () =>
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
    )
    global.fetch = fetchMock

    const rankingsRoute = await import('@/app/api/rankings/route')
    const approvalRoute = await import('@/app/api/approval-rates/route')
    const coeRoute = await import('@/app/api/coe/route')
    const daysRoute = await import('@/app/api/processing-days/route')

    const r1 = await rankingsRoute.GET(
      new NextRequest(
        'http://localhost/api/rankings?application_type=permanent_residence'
      )
    )
    expect(r1.status).toBe(200)

    const r2 = await approvalRoute.GET(
      new NextRequest(
        'http://localhost/api/approval-rates?application_type=permanent_residence'
      )
    )
    expect(r2.status).toBe(200)

    const r3 = await coeRoute.GET(new NextRequest('http://localhost/api/coe'))
    expect(r3.status).toBe(200)

    const r4 = await daysRoute.GET(
      new NextRequest('http://localhost/api/processing-days')
    )
    expect(r4.status).toBe(200)

    const badRankings = await rankingsRoute.GET(
      new NextRequest('http://localhost/api/rankings?foo=bar')
    )
    expect(badRankings.status).toBe(400)

    const badApprovals = await approvalRoute.GET(
      new NextRequest('http://localhost/api/approval-rates?foo=bar')
    )
    expect(badApprovals.status).toBe(400)

    const badCoe = await coeRoute.GET(
      new NextRequest('http://localhost/api/coe?foo=bar')
    )
    expect(badCoe.status).toBe(400)

    const badDays = await daysRoute.GET(
      new NextRequest('http://localhost/api/processing-days?foo=bar')
    )
    expect(badDays.status).toBe(400)
  })
})

describe('reverse filing planner math (grace period & PR warning)', () => {
  it('computes 3-month early filing window and 2-month automatic grace period for safe Extension', () => {
    const plan = calculateFilingPlan({
      applicationType: 'extension',
      targetDateIso: '2027-02-15',
      p80Months: 2.0,
      p50Months: 1.5,
      referenceDateIso: '2026-09-01',
    })

    expect(plan).not.toBeNull()
    expect(plan?.hasGracePeriod).toBe(true)
    expect(plan?.prNoExtensionWarning).toBe(false)
    expect(plan?.earliestAllowedFilingDate).toBe('2026-11-15')
    expect(plan?.gracePeriodEndDate).toBe('2027-04-15')
    expect(plan?.riskLevel).toBe('safe')
    expect(plan?.recommendedFilingStartDate).toBe('2026-11-15')
    expect(plan?.recommendedFilingEndDate).toBe('2026-12-16')
  })

  it('flags Extension as tight when P80 wait enters the 2-month automatic grace period (3–5m)', () => {
    const plan = calculateFilingPlan({
      applicationType: 'extension',
      targetDateIso: '2027-07-10',
      p80Months: 4.0,
      referenceDateIso: '2027-01-01',
    })

    expect(plan?.riskLevel).toBe('tight')
    expect(plan?.hasGracePeriod).toBe(true)
    expect(plan?.gracePeriodEndDate).toBe('2027-09-10')
    expect(plan?.headline).toContain('grace period likely used')
    expect(plan?.seasonalWarning).toContain('May–June')
  })

  it('flags Extension as high_risk when P80 wait exceeds combined 5-month early + grace window', () => {
    const plan = calculateFilingPlan({
      applicationType: 'extension',
      targetDateIso: '2027-09-01',
      p80Months: 6.0,
      referenceDateIso: '2027-01-01',
    })

    expect(plan?.riskLevel).toBe('high_risk')
    expect(plan?.headline).toContain('exceeds 2-month grace period')
  })

  it('warns about March seasonal peak for Change of Status overlapping March', () => {
    const plan = calculateFilingPlan({
      applicationType: 'status_change',
      targetDateIso: '2027-04-01',
      p80Months: 2.0,
      referenceDateIso: '2026-11-01',
    })

    expect(plan?.hasGracePeriod).toBe(true)
    expect(plan?.seasonalWarning).toContain('March')
  })

  it('disables grace period and surfaces PR no-extension warning when renewal is needed during PR wait', () => {
    const plan = calculateFilingPlan({
      applicationType: 'permanent_residence',
      targetDateIso: '2027-06-01',
      p80Months: 18.0,
      p50Months: 14.0,
      referenceDateIso: '2026-10-01',
    })

    expect(plan).not.toBeNull()
    expect(plan?.hasGracePeriod).toBe(false)
    expect(plan?.prNoExtensionWarning).toBe(true)
    expect(plan?.earliestAllowedFilingDate).toBeNull()
    expect(plan?.gracePeriodEndDate).toBeNull()
    expect(plan?.renewalLikelyNeededDuringPrWait).toBe(true)
    expect(plan?.riskLevel).toBe('high_risk')
    expect(plan?.headline).toContain('renew your current visa')
  })

  it('marks Permanent Residence as safe when target date is further out than P80 wait', () => {
    const plan = calculateFilingPlan({
      applicationType: 'permanent_residence',
      targetDateIso: '2029-06-01',
      p80Months: 16.0,
      referenceDateIso: '2026-10-01',
    })

    expect(plan?.hasGracePeriod).toBe(false)
    expect(plan?.prNoExtensionWarning).toBe(true)
    expect(plan?.renewalLikelyNeededDuringPrWait).toBe(false)
    expect(plan?.riskLevel).toBe('safe')
  })

  it('returns null for invalid target dates', () => {
    expect(
      calculateFilingPlan({
        applicationType: 'extension',
        targetDateIso: 'not-a-date',
        p80Months: 2,
      })
    ).toBeNull()
  })
})
