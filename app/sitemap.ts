import type { MetadataRoute } from 'next'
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

  return [
    {
      url: `${siteUrl}/`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 1.0,
    },
    ...forecastEntries,
  ]
}
