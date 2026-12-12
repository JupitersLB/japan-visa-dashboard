import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import sitemap from '@/app/sitemap'
import {
  calculateHspScore,
  DEFAULT_HSP_INPUT,
  type HspCalculatorInput,
} from '@/app/_components/calculators/hspScoring'
import {
  buildOfficeFaqs,
  buildOfficeMetadata,
  buildOfficePath,
  buildOfficeStructuredData,
  getAllOfficeStaticParams,
  getOfficePageData,
  OFFICE_APPLICATION_SLUGS,
  OFFICE_LOCATION_SLUGS,
} from '@/app/_components/seo/officeContent'
import {
  buildReportStructuredData,
  getBaselineReportDetail,
  isValidReportMonth,
  normalizeArchivePayload,
  normalizeReportDetailPayload,
} from '@/app/_components/reports/reportContent'

const originalEnv = process.env
const originalFetch = global.fetch

afterEach(() => {
  process.env = originalEnv
  global.fetch = originalFetch
  vi.resetModules()
})

function makeInput(overrides: Partial<HspCalculatorInput>): HspCalculatorInput {
  return {
    ...DEFAULT_HSP_INPUT,
    education: 'other',
    experience: 'lt3',
    salaryManYen: 0,
    ageBracket: '40_plus',
    ...overrides,
  }
}

describe('Official ISA HSP Points Calculator (hspScoring)', () => {
  it('evaluates 65 / 70 / 75 / 80 threshold boundaries on the Technical track', () => {
    // Base 65 pts: Master (20) + 5-6y (10) + ¥7M under 40 (25) + 30-34 (10) = 65
    const at65 = calculateHspScore(
      makeInput({
        track: 'technical',
        education: 'master',
        experience: '5_6',
        salaryManYen: 700,
        ageBracket: '30_34',
      })
    )
    expect(at65.totalPoints).toBe(65)
    expect(at65.eligibilityTier).toBe('below_70')
    expect(at65.pointsNeededFor70).toBe(5)
    expect(at65.pointsNeededFor80).toBe(15)

    // +5 pts (foreign cert) => 70 pts => 3-year PR
    const at70 = calculateHspScore(
      makeInput({
        track: 'technical',
        education: 'master',
        experience: '5_6',
        salaryManYen: 700,
        ageBracket: '30_34',
        hasForeignQualification: true,
      })
    )
    expect(at70.totalPoints).toBe(70)
    expect(at70.eligibilityTier).toBe('pr_3_year')
    expect(at70.pointsNeededFor70).toBe(0)
    expect(at70.pointsNeededFor80).toBe(10)

    // +5 more pts (1 JP license) => 75 pts => still 3-year PR
    const at75 = calculateHspScore(
      makeInput({
        track: 'technical',
        education: 'master',
        experience: '5_6',
        salaryManYen: 700,
        ageBracket: '30_34',
        hasForeignQualification: true,
        japaneseLicenses: '1',
      })
    )
    expect(at75.totalPoints).toBe(75)
    expect(at75.eligibilityTier).toBe('pr_3_year')
    expect(at75.pointsNeededFor80).toBe(5)

    // +5 more pts (2+ JP licenses) => 80 pts => 1-year PR
    const at80 = calculateHspScore(
      makeInput({
        track: 'technical',
        education: 'master',
        experience: '5_6',
        salaryManYen: 700,
        ageBracket: '30_34',
        hasForeignQualification: true,
        japaneseLicenses: '2_plus',
      })
    )
    expect(at80.totalPoints).toBe(80)
    expect(at80.eligibilityTier).toBe('pr_1_year')
    expect(at80.pointsNeededFor80).toBe(0)
  })

  it('evaluates 65 / 70 / 75 / 80 boundaries on the Academic Research track', () => {
    // PhD (30) + 3-4y (5) + ¥6M under 40 (20) + 30-34 (10) = 65
    const at65 = calculateHspScore(
      makeInput({
        track: 'academic',
        education: 'doctorate',
        experience: '3_4',
        salaryManYen: 600,
        ageBracket: '30_34',
      })
    )
    expect(at65.totalPoints).toBe(65)
    expect(at65.eligibilityTier).toBe('below_70')

    // +5 (dual degree) => 70
    const at70 = calculateHspScore(
      makeInput({
        track: 'academic',
        education: 'doctorate',
        hasDualDegree: true,
        experience: '3_4',
        salaryManYen: 600,
        ageBracket: '30_34',
      })
    )
    expect(at70.totalPoints).toBe(70)
    expect(at70.eligibilityTier).toBe('pr_3_year')

    // +5 (SME R&D) => 75
    const at75 = calculateHspScore(
      makeInput({
        track: 'academic',
        education: 'doctorate',
        hasDualDegree: true,
        experience: '3_4',
        salaryManYen: 600,
        ageBracket: '30_34',
        smeRdBonus: true,
      })
    )
    expect(at75.totalPoints).toBe(75)
    expect(at75.eligibilityTier).toBe('pr_3_year')

    // PhD (30) + 5-6y (10) + ¥8M (30) + 30-34 (10) = 80
    const at80 = calculateHspScore(
      makeInput({
        track: 'academic',
        education: 'doctorate',
        experience: '5_6',
        salaryManYen: 800,
        ageBracket: '30_34',
      })
    )
    expect(at80.totalPoints).toBe(80)
    expect(at80.eligibilityTier).toBe('pr_1_year')
  })

  it('evaluates 65 / 70 / 75 / 80 boundaries on the Business Management track (no age points, flat salary)', () => {
    // MBA/MOT (25) + 7-9y (20) + ¥20M (20) + under30 (0 pts for business) = 65
    const at65 = calculateHspScore(
      makeInput({
        track: 'business',
        education: 'mba_mot',
        experience: '7_9',
        salaryManYen: 2000,
        ageBracket: 'under30',
      })
    )
    expect(at65.breakdown.age).toBe(0)
    expect(at65.totalPoints).toBe(65)
    expect(at65.eligibilityTier).toBe('below_70')

    // +5 (Director) => 70
    const at70 = calculateHspScore(
      makeInput({
        track: 'business',
        education: 'mba_mot',
        experience: '7_9',
        salaryManYen: 2000,
        executiveRole: 'director',
      })
    )
    expect(at70.totalPoints).toBe(70)
    expect(at70.eligibilityTier).toBe('pr_3_year')

    // +10 (Representative Director) => 75
    const at75 = calculateHspScore(
      makeInput({
        track: 'business',
        education: 'mba_mot',
        experience: '7_9',
        salaryManYen: 2000,
        executiveRole: 'representative',
      })
    )
    expect(at75.totalPoints).toBe(75)
    expect(at75.eligibilityTier).toBe('pr_3_year')

    // +10 (Rep Dir) + 5 (¥100M investment) => 80
    const at80 = calculateHspScore(
      makeInput({
        track: 'business',
        education: 'mba_mot',
        experience: '7_9',
        salaryManYen: 2000,
        executiveRole: 'representative',
        investment100mBonus: true,
      })
    )
    expect(at80.totalPoints).toBe(80)
    expect(at80.eligibilityTier).toBe('pr_1_year')
  })

  it('enforces ISA stacking rules (JLPT N2 vs N1 with Japan Univ), salary age cutoffs, salary floor, and J-Skip', () => {
    // N2 does NOT stack with Japan university (+10 total, not +20)
    const n2WithJpUni = calculateHspScore(
      makeInput({
        track: 'technical',
        japaneseProficiency: 'n2',
        graduatedJapanUniversity: true,
        salaryManYen: 300,
      })
    )
    expect(n2WithJpUni.n2SupersededByJapanUniversity).toBe(true)
    expect(n2WithJpUni.breakdown.japaneseLanguage).toBe(0)
    expect(n2WithJpUni.breakdown.universityBonuses).toBe(10)

    // N1 DOES stack with Japan university (+25 total)
    const n1WithJpUni = calculateHspScore(
      makeInput({
        track: 'technical',
        japaneseProficiency: 'n1',
        graduatedJapanUniversity: true,
        salaryManYen: 300,
      })
    )
    expect(n1WithJpUni.n2SupersededByJapanUniversity).toBe(false)
    expect(n1WithJpUni.breakdown.japaneseLanguage).toBe(15)
    expect(n1WithJpUni.breakdown.universityBonuses).toBe(10)

    // Age 40+ gets 0 pts for ¥7M salary on Technical track, but 30 pts for ¥8M
    const age40At7m = calculateHspScore(
      makeInput({
        track: 'technical',
        salaryManYen: 700,
        ageBracket: '40_plus',
      })
    )
    const age40At8m = calculateHspScore(
      makeInput({
        track: 'technical',
        salaryManYen: 800,
        ageBracket: '40_plus',
      })
    )
    expect(age40At7m.breakdown.salary).toBe(0)
    expect(age40At8m.breakdown.salary).toBe(30)

    // Below ¥3M floor warning on Technical track
    const lowSalary = calculateHspScore(
      makeInput({ track: 'technical', salaryManYen: 250 })
    )
    expect(lowSalary.belowTechnicalSalaryFloor).toBe(true)

    // J-Skip Technical: Master + ¥20M even if total points < 80
    const jSkipTech = calculateHspScore(
      makeInput({
        track: 'technical',
        education: 'master',
        salaryManYen: 2000,
        ageBracket: '40_plus',
      })
    )
    expect(jSkipTech.totalPoints).toBe(60)
    expect(jSkipTech.jSkipEligible).toBe(true)
    expect(jSkipTech.eligibilityTier).toBe('pr_1_year')

    // J-Skip Business: 5+ yrs experience + ¥40M
    const jSkipBiz = calculateHspScore(
      makeInput({
        track: 'business',
        experience: '5_6',
        salaryManYen: 4000,
      })
    )
    expect(jSkipBiz.jSkipEligible).toBe(true)
    expect(jSkipBiz.eligibilityTier).toBe('pr_1_year')

    // Business < ¥40M does not qualify for J-Skip
    const nonJSkipBiz = calculateHspScore(
      makeInput({
        track: 'business',
        experience: '10_plus',
        salaryManYen: 3500,
      })
    )
    expect(nonJSkipBiz.jSkipEligible).toBe(false)
  })
})

describe('Programmatic EN+JA Office × Visa SEO Pages (72 routes)', () => {
  it('generates all 36 EN + 36 JA canonical slugs with unique titles, hreflang, and JSON-LD', () => {
    const params = getAllOfficeStaticParams()
    expect(params).toHaveLength(
      OFFICE_LOCATION_SLUGS.length * OFFICE_APPLICATION_SLUGS.length
    )
    expect(params).toHaveLength(36)

    const enTitles = new Set<string>()
    const jaTitles = new Set<string>()

    for (const { location, applicationType } of params) {
      const data = getOfficePageData(location, applicationType)
      expect(data).not.toBeNull()

      const enMeta = buildOfficeMetadata(data!.office, data!.appType, 'en')
      const jaMeta = buildOfficeMetadata(data!.office, data!.appType, 'ja')
      enTitles.add(String(enMeta.title))
      jaTitles.add(String(jaMeta.title))

      expect(enMeta.alternates?.languages).toMatchObject({
        en: expect.stringContaining(
          buildOfficePath(location, applicationType, 'en')
        ),
        ja: expect.stringContaining(
          buildOfficePath(location, applicationType, 'ja')
        ),
        'x-default': expect.stringContaining(
          buildOfficePath(location, applicationType, 'en')
        ),
      })
      expect(jaMeta.alternates?.languages).toEqual(enMeta.alternates?.languages)

      expect(buildOfficeFaqs(data!.office, data!.appType, 'en')).toHaveLength(4)
      expect(buildOfficeFaqs(data!.office, data!.appType, 'ja')).toHaveLength(4)

      const ld = buildOfficeStructuredData(data!.office, data!.appType, 'en')
      expect(ld['@graph'].map((n) => n['@type'])).toEqual([
        'BreadcrumbList',
        'FAQPage',
        'Dataset',
      ])
    }

    // All 36 EN and 36 JA titles must be strictly unique
    expect(enTitles.size).toBe(36)
    expect(jaTitles.size).toBe(36)
  })

  it('rejects invalid office and application type slugs', () => {
    expect(getOfficePageData('mars', 'permanent-residence')).toBeNull()
    expect(
      getOfficePageData('narita_airport', 'permanent-residence')
    ).toBeNull()
    expect(getOfficePageData('tokyo', 'teleport')).toBeNull()
    expect(getOfficePageData('', '')).toBeNull()
  })
})

describe('Monthly Processing Reports & Proxy Routes', () => {
  it('validates YYYY-MM report slugs and builds Article+Dataset JSON-LD', () => {
    expect(isValidReportMonth('2026-09')).toBe(true)
    expect(isValidReportMonth('2020-11')).toBe(true)
    expect(isValidReportMonth('1999-99')).toBe(false)
    expect(isValidReportMonth('2026-13')).toBe(false)
    expect(isValidReportMonth('2026-00')).toBe(false)
    expect(isValidReportMonth('not-a-month')).toBe(false)

    const sepReport = getBaselineReportDetail('2026-09')
    expect(sepReport.nationwidePrNewlyAccepted).toBe(43110)
    const ld = buildReportStructuredData(
      sepReport,
      'https://www.jpvisapredict.com'
    )
    expect(ld['@graph'].map((n) => n['@type'])).toEqual([
      'Article',
      'Dataset',
      'BreadcrumbList',
    ])

    const normalizedList = normalizeArchivePayload({
      latest_month: '2026-09',
      months: [
        {
          month: '2026-09',
          headline:
            'Japan Immigration Processing Report — September 2026: Nationwide PR Filings Surge 3.2x to 43,110',
          pr_newly_accepted: 43110,
          pr_total_processed: 7640,
          pr_approval_rate: 0.532,
          notable_surge: true,
        },
        {
          month: '2026-08',
          headline:
            'Japan Immigration Processing Report — August 2026: 13,514 PR Filings & 7,420 Decisions',
          pr_newly_accepted: 13514,
          pr_total_processed: 7420,
          pr_approval_rate: 0.54,
          notable_surge: false,
        },
      ],
    })
    expect(normalizedList.map((r) => r.month)).toEqual(['2026-09', '2026-08'])
    expect(normalizedList[0].prApprovalRate12m).toBe(53.2)
    expect(normalizedList[0].notableSurge).toBe(true)
    expect(normalizedList[1].prApprovalRate12m).toBe(54)
    expect(normalizedList[1].notableSurge).toBe(false)

    const normalizedDetail = normalizeReportDetailPayload('2026-09', {
      month: '2026-09',
      headline: 'Live September 2026 Report',
      summary: 'In September 2026, bureaus received 43,110 PR applications.',
      national_by_type: [
        {
          application_type: 'permanent_residence',
          newly_accepted: 43110,
          total_processed: 7700,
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
      ],
      mom_changes: {
        previous_month: '2026-08',
        pr_newly_accepted_delta: 29596,
        pr_newly_accepted_pct: 219.0,
        pr_total_processed_delta: 280,
        pr_total_processed_pct: 3.77,
        pr_backlog_delta: 35410,
        pr_backlog_pct: 24.5,
        pr_approval_rate_delta: -0.008,
      },
      top_backlog_bureaus: [
        {
          location: 'kobe',
          backlog: 8200,
          backlog_months: 28.7,
          monthly_throughput_12m: 285.7,
          newly_accepted: 910,
        },
      ],
      approval_rate_snapshot: {
        national_month_rate: 0.518,
        national_12m_rate: 0.532,
        highest_bureau: { location: 'hiroshima', approval_rate: 0.729 },
        lowest_bureau: { location: 'tokyo', approval_rate: 0.451 },
        bureaus: [],
      },
    })
    expect(normalizedDetail.source).toBe('live')
    expect(normalizedDetail.nationwidePrNewlyAccepted).toBe(43110)
    expect(normalizedDetail.nationwidePrProcessed).toBe(7700)
    expect(normalizedDetail.nationwidePrApprovalRate).toBe(53.2)
    expect(normalizedDetail.nationwideExtensionApprovalRate).toBe(99.8)
    expect(normalizedDetail.nationwideStatusChangeApprovalRate).toBe(99.2)
    expect(normalizedDetail.momPrIntakeMultiplier).toBe('+219.0% MoM')
    expect(normalizedDetail.bureauHighlights).toHaveLength(1)
    expect(normalizedDetail.bureauHighlights[0]).toMatchObject({
      location: 'tokyo',
      label: 'Tokyo Regional Bureau',
      backlogRatioMonths: 25.9,
      approvalRate12m: 45.1,
    })
    expect(normalizedDetail.editorialHighlights.length).toBeGreaterThanOrEqual(
      3
    )
  })

  it('proxies /api/reports and /api/reports/[month] with public Cache-Control on 200 and no-store on errors', async () => {
    process.env = {
      ...originalEnv,
      FRONTEND_PROXY_RATE_LIMIT: '0',
      BACKEND_BASE_URL: 'http://backend.test',
    }

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ months: ['2026-09'] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ month: '2026-09', headline: 'Sep 2026' }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: { code: 'not_found' } }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        })
      )
    global.fetch = fetchMock

    const listRoute = await import('@/app/api/reports/route')
    const detailRoute = await import('@/app/api/reports/[month]/route')

    const listRes = await listRoute.GET(
      new NextRequest('http://localhost/api/reports')
    )
    expect(listRes.status).toBe(200)
    expect(listRes.headers.get('Cache-Control')).toBe(
      'public, max-age=60, s-maxage=300, stale-while-revalidate=300'
    )

    const detailRes = await detailRoute.GET(
      new NextRequest('http://localhost/api/reports/2026-09'),
      { params: Promise.resolve({ month: '2026-09' }) }
    )
    expect(detailRes.status).toBe(200)
    expect(detailRes.headers.get('Cache-Control')).toBe(
      'public, max-age=60, s-maxage=300, stale-while-revalidate=300'
    )

    const badListQueryRes = await listRoute.GET(
      new NextRequest('http://localhost/api/reports?limit=5')
    )
    expect(badListQueryRes.status).toBe(400)
    expect(badListQueryRes.headers.get('Cache-Control')).toBe('no-store')

    const badMonthRes = await detailRoute.GET(
      new NextRequest('http://localhost/api/reports/1999-99'),
      { params: Promise.resolve({ month: '1999-99' }) }
    )
    expect(badMonthRes.status).toBe(400)
    expect(badMonthRes.headers.get('Cache-Control')).toBe('no-store')

    const upstreamErrRes = await detailRoute.GET(
      new NextRequest('http://localhost/api/reports/2026-08'),
      { params: Promise.resolve({ month: '2026-08' }) }
    )
    expect(upstreamErrRes.status).toBe(404)
    expect(upstreamErrRes.headers.get('Cache-Control')).toBe('no-store')
  })
})

describe('Expanded sitemap() coverage & XML safety', () => {
  it('emits all 72 EN+JA office pages, /ja, HSP calculators, reports, and trust routes with valid XML escaping', () => {
    process.env.NEXT_PUBLIC_BASE_URL = 'https://www.jpvisapredict.com'
    const entries = sitemap()
    const urls = new Set(entries.map((entry) => entry.url))

    // 72 programmatic pages + / + 9 hubs/tools + 8 forecast queries + 5 trust pages = 95 URLs
    expect(entries.length).toBeGreaterThanOrEqual(90)

    for (const loc of OFFICE_LOCATION_SLUGS) {
      for (const app of OFFICE_APPLICATION_SLUGS) {
        expect(
          urls.has(`https://www.jpvisapredict.com/offices/${loc}/${app}`)
        ).toBe(true)
        expect(
          urls.has(`https://www.jpvisapredict.com/ja/offices/${loc}/${app}`)
        ).toBe(true)
      }
    }

    for (const requiredPath of [
      '/',
      '/ja',
      '/calculators/hsp-points',
      '/ja/calculators/hsp-points',
      '/calculators/when-to-apply',
      '/approval-rates',
      '/rankings',
      '/coe',
      '/reports',
      '/reports/2026-09',
      '/about',
      '/methodology',
      '/privacy',
      '/terms',
      '/contact',
    ]) {
      expect(urls.has(`https://www.jpvisapredict.com${requiredPath}`)).toBe(
        true
      )
    }

    for (const entry of entries) {
      expect(entry.url).not.toMatch(/&(?!amp;)/)
    }
  })
})
