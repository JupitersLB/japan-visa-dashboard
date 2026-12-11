import { DateTime } from 'luxon'
import { applicationTypeOptions, locationOptions } from '@/utils/options'
import type { ApplicationLocation, ApplicationType } from '@/utils/types'

export const DEFAULT_SITE_URL = 'https://www.jpvisapredict.com'

export const SITE_NAME = 'Japan Visa Predictions'
export const SITE_TITLE_DEFAULT =
  'Japan Visa Predictions — Immigration Processing Time Forecasts'
export const SITE_DESCRIPTION =
  'Track Japan visa processing times for Permanent Residence (PR), work and spouse visa extensions, status changes, and residence acquisitions across Tokyo, Osaka, Nagoya, Fukuoka, Sapporo, and all regional immigration bureaus using official Japanese e-Stat monthly statistics.'

export const SOCIAL_IMAGE_ALT =
  'Japan Visa Predictions — Processing time forecasts for Japan immigration based on official e-Stat monthly statistics'

export const ESTAT_DATASET_ID = '0003449073'

export const SITE_KEYWORDS = [
  'Japan visa processing time',
  'Japan Permanent Residence processing time',
  'Tokyo immigration processing time',
  'Osaka immigration processing time',
  'Nagoya immigration processing time',
  'Japan visa extension wait time',
  'Japan change of status processing time',
  'Immigration Services Agency of Japan statistics',
  'e-Stat Japan visa backlog',
  'Japan PR wait time forecast',
]

export type SeoFaqItem = {
  question: string
  answer: string
}

export const SEO_FAQ_ITEMS: SeoFaqItem[] = [
  {
    question: 'How does Japan Visa Predictions estimate visa processing times?',
    answer:
      'Each forecast models the remaining backlog for your selected regional immigration bureau, application type, and submission month using official monthly filing and completion totals published by the Immigration Services Agency of Japan. It projects when that filing group clears under both an unweighted historical average pace and a recency-weighted pace.',
  },
  {
    question:
      'Where does the Japan immigration processing data come from, and how often is it updated?',
    answer:
      'All processing figures come from the official Immigration Services Agency of Japan monthly statistical series published on Japan’s e-Stat government portal (dataset 0003449073). New monthly reports are published after each reporting period closes, and the dashboard automatically refreshes to show the latest available reporting month.',
  },
  {
    question:
      'What is the difference between the average and weighted clearance estimates?',
    answer:
      'The average pace projects remaining backlog using equal weight across recent monthly processing rates, while the weighted pace gives greater weight to the most recent months. When both methods point to different months, the dashboard displays a range so you can plan around recent shifts in office throughput.',
  },
  {
    question:
      'Which regional immigration bureaus and visa application types are covered?',
    answer:
      'You can inspect forecasts for Tokyo, Yokohama, Osaka, Kobe, Nagoya, Fukuoka, Sapporo, Sendai, Hiroshima, Takamatsu, Naha, major airport branches (Narita, Haneda, Chubu, Kansai), and nationwide totals across Permanent Residence, Extension of Period of Stay, Change of Status of Residence, Residence Status Acquisition, Re-entry, and Activities Outside Scope. Note that these in-Japan residence statistics are separate from overseas Certificate of Eligibility (COE) processing.',
  },
  {
    question:
      'Why might my individual visa or Permanent Residence result arrive earlier or later than the forecast?',
    answer:
      'Official statistics report aggregate monthly counts by office and application category rather than individual case files. Actual review timelines depend on visa sub-category, application completeness, requests for additional documents, seasonal filing spikes, and screening complexity.',
  },
]

export type SitemapForecastEntry = {
  location: ApplicationLocation
  application_type: ApplicationType
}

export const SITEMAP_FORECAST_ENTRIES: SitemapForecastEntry[] = [
  { location: 'tokyo', application_type: 'permanent_residence' },
  { location: 'osaka', application_type: 'permanent_residence' },
  { location: 'nagoya', application_type: 'permanent_residence' },
  { location: 'fukuoka', application_type: 'permanent_residence' },
  { location: 'sapporo', application_type: 'permanent_residence' },
  { location: 'tokyo', application_type: 'extension' },
  { location: 'osaka', application_type: 'extension' },
  { location: 'tokyo', application_type: 'status_change' },
]

export function getSiteUrl(rawUrl?: string): string {
  const candidate = (rawUrl ?? process.env.NEXT_PUBLIC_BASE_URL ?? '').trim()
  if (!candidate) {
    return DEFAULT_SITE_URL
  }

  if (
    (/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate) &&
      !/^https?:\/\//i.test(candidate)) ||
    /^(javascript|data|mailto|vbscript|file):/i.test(candidate)
  ) {
    return DEFAULT_SITE_URL
  }

  const withProtocol = /^https?:\/\//i.test(candidate)
    ? candidate
    : /^(localhost|127\.0\.0\.1)(:|\/|$)/i.test(candidate)
      ? `http://${candidate}`
      : `https://${candidate}`

  try {
    const parsed = new URL(withProtocol)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return DEFAULT_SITE_URL
    }
    return parsed.origin
  } catch {
    return DEFAULT_SITE_URL
  }
}

export function buildInitialPredictionPreloadHref(
  search:
    | string
    | URLSearchParams
    | Record<string, string | string[] | undefined>
): string {
  let params: URLSearchParams
  if (typeof search === 'string') {
    params = new URLSearchParams(search)
  } else if (search instanceof URLSearchParams) {
    params = search
  } else {
    params = new URLSearchParams()
    for (const [key, value] of Object.entries(search)) {
      const first = Array.isArray(value) ? value[0] : value
      if (typeof first === 'string') {
        params.set(key, first)
      }
    }
  }

  const parsed = parseForecastSearchParams(params)
  const location = parsed.location?.value ?? 'tokyo'
  const applicationType = parsed.applicationType?.value ?? 'permanent_residence'
  const preloadParams = new URLSearchParams({
    location,
    application_type: applicationType,
  })
  if (parsed.submittedMonth) {
    const submittedIso = parsed.submittedMonth
      .setZone('Asia/Tokyo', { keepLocalTime: true })
      .startOf('month')
      .toISO()
    if (submittedIso) {
      preloadParams.set('submitted_from', submittedIso)
    }
  }
  return `/api/predictions?${preloadParams.toString()}`
}

export type ParsedForecastParams = {
  location?: (typeof locationOptions)[number]
  applicationType?: (typeof applicationTypeOptions)[number]
  submittedMonth?: DateTime
  hasCustomParams: boolean
}

const SUBMITTED_FROM_PATTERN = /^\d{4}-\d{2}(?:-\d{2}(?:T.*)?)?$/

export function parseSubmittedFromParam(
  raw: string | null | undefined
): DateTime | undefined {
  if (!raw) return undefined
  const trimmed = raw.trim()
  if (!SUBMITTED_FROM_PATTERN.test(trimmed)) return undefined

  const parsed = DateTime.fromISO(trimmed, { zone: 'Asia/Tokyo' })
  if (!parsed.isValid || parsed.year < 2010 || parsed.year > 2100) {
    return undefined
  }

  return DateTime.fromObject({
    year: parsed.year,
    month: parsed.month,
    day: 1,
  })
}

export function parseForecastSearchParams(
  search: string | URLSearchParams
): ParsedForecastParams {
  const params =
    typeof search === 'string' ? new URLSearchParams(search) : search

  const rawLocation = params.get('location')?.trim()
  const rawApplicationType = params.get('application_type')?.trim()
  const rawSubmittedFrom = params.get('submitted_from')

  const location = rawLocation
    ? locationOptions.find(({ value }) => value === rawLocation)
    : undefined
  const applicationType = rawApplicationType
    ? applicationTypeOptions.find(({ value }) => value === rawApplicationType)
    : undefined
  const submittedMonth = parseSubmittedFromParam(rawSubmittedFrom)

  const hasCustomParams = Boolean(
    (location && location.value !== 'tokyo') ||
      (applicationType && applicationType.value !== 'permanent_residence') ||
      submittedMonth
  )

  return {
    location,
    applicationType,
    submittedMonth,
    hasCustomParams,
  }
}

export function buildForecastShareQuery({
  location,
  application_type,
  submitted_from,
}: {
  location: ApplicationLocation
  application_type: ApplicationType
  submitted_from: string
}): string {
  const parsedMonth = DateTime.fromISO(submitted_from, { setZone: true })
  const monthValue = parsedMonth.isValid
    ? parsedMonth.toFormat('yyyy-MM')
    : submitted_from

  const params = new URLSearchParams({
    location,
    application_type,
    submitted_from: monthValue,
  })
  return params.toString()
}

export function buildStructuredDataGraph(siteUrl = getSiteUrl()) {
  const normalizedUrl = getSiteUrl(siteUrl)

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${normalizedUrl}/#webapp`,
        name: SITE_NAME,
        url: `${normalizedUrl}/`,
        description: SITE_DESCRIPTION,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        inLanguage: 'en',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'JPY',
        },
      },
      {
        '@type': 'Dataset',
        '@id': `${normalizedUrl}/#dataset`,
        name: `Immigration Services Agency of Japan Monthly Visa Processing Statistics (e-Stat ${ESTAT_DATASET_ID})`,
        description:
          'Official monthly counts of residence applications received, approved, denied, and processed across Japanese regional immigration bureaus and airport branches, published by the Immigration Services Agency of Japan via e-Stat.',
        url: `${normalizedUrl}/`,
        identifier: `e-Stat-${ESTAT_DATASET_ID}`,
        inLanguage: ['en', 'ja'],
        spatialCoverage: 'Japan',
        temporalCoverage: '2019/..',
        isAccessibleForFree: true,
        creator: {
          '@type': 'GovernmentOrganization',
          name: 'Immigration Services Agency of Japan',
          url: 'https://www.moj.go.jp/isa/',
        },
        includedInDataCatalog: {
          '@type': 'DataCatalog',
          name: 'e-Stat Portal Site of Official Statistics of Japan',
          url: 'https://www.e-stat.go.jp/',
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${normalizedUrl}/#faq`,
        mainEntity: SEO_FAQ_ITEMS.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  }
}
