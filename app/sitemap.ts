import type { MetadataRoute } from 'next'
import { FALLBACK_REPORT_ARCHIVE } from './_components/reports/reportContent'
import {
  buildOfficePath,
  getAllOfficeStaticParams,
} from './_components/seo/officeContent'
import {
  getSiteUrl,
  SITEMAP_FORECAST_ENTRIES,
} from './_components/seo/seoConfig'

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl()
  const lastModified = new Date()

  const forecastEntries: MetadataRoute.Sitemap = SITEMAP_FORECAST_ENTRIES.map(
    ({ location, application_type }) => {
      const params = new URLSearchParams({ location, application_type })
      // Next.js sitemap serializer writes loc strings verbatim; XML-escape ampersands so /sitemap.xml is valid XML.
      const escapedQuery = params.toString().replace(/&/g, '&amp;')
      return {
        url: `${siteUrl}/?${escapedQuery}`,
        lastModified,
        changeFrequency: 'monthly',
        priority: 0.7,
      }
    }
  )

  const officeParams = getAllOfficeStaticParams()

  const englishOfficeEntries: MetadataRoute.Sitemap = officeParams.map(
    ({ location, applicationType }) => ({
      url: `${siteUrl}${buildOfficePath(location, applicationType, 'en')}`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    })
  )

  const japaneseOfficeEntries: MetadataRoute.Sitemap = officeParams.map(
    ({ location, applicationType }) => ({
      url: `${siteUrl}${buildOfficePath(location, applicationType, 'ja')}`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    })
  )

  const featureAndHubEntries: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/ja`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/calculators/hsp-points`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/ja/calculators/hsp-points`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/calculators/when-to-apply`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${siteUrl}/approval-rates`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${siteUrl}/rankings`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${siteUrl}/coe`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${siteUrl}/reports`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    ...FALLBACK_REPORT_ARCHIVE.map((item) => ({
      url: `${siteUrl}/reports/${item.month}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ]

  const trustAndLegalEntries: MetadataRoute.Sitemap = [
    '/about',
    '/methodology',
    '/privacy',
    '/terms',
    '/contact',
  ].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified,
    changeFrequency: 'yearly',
    priority: 0.5,
  }))

  return [
    {
      url: `${siteUrl}/`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 1.0,
    },
    ...featureAndHubEntries,
    ...englishOfficeEntries,
    ...japaneseOfficeEntries,
    ...forecastEntries,
    ...trustAndLegalEntries,
  ]
}
