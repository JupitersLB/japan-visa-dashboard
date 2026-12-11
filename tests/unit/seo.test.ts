import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import robots from '@/app/robots'
import sitemap from '@/app/sitemap'
import {
  buildForecastShareQuery,
  buildInitialPredictionPreloadHref,
  buildStructuredDataGraph,
  DEFAULT_SITE_URL,
  ESTAT_DATASET_ID,
  getSiteUrl,
  parseForecastSearchParams,
  SEO_FAQ_ITEMS,
} from '@/app/_components/seo/seoConfig'

const rootDir = fileURLToPath(new URL('../..', import.meta.url))
const originalBaseUrl = process.env.NEXT_PUBLIC_BASE_URL

function readPngDimensions(relativePath: string) {
  const buffer = readFileSync(path.join(rootDir, relativePath))
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  expect(buffer.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  }
}

afterEach(() => {
  if (originalBaseUrl === undefined) {
    delete process.env.NEXT_PUBLIC_BASE_URL
  } else {
    process.env.NEXT_PUBLIC_BASE_URL = originalBaseUrl
  }
})

describe('SEO configuration, robots, sitemap, and structured data', () => {
  it('normalizes canonical site URLs cleanly', () => {
    delete process.env.NEXT_PUBLIC_BASE_URL
    expect(getSiteUrl()).toBe(DEFAULT_SITE_URL)
    expect(getSiteUrl('https://www.jpvisapredict.com/')).toBe(
      'https://www.jpvisapredict.com'
    )
    expect(getSiteUrl('www.jpvisapredict.com/foo')).toBe(
      'https://www.jpvisapredict.com'
    )
    expect(getSiteUrl('localhost:3000')).toBe('http://localhost:3000')
    expect(getSiteUrl('not a valid :// url')).toBe(DEFAULT_SITE_URL)
  })

  it('generates crawler directives in robots()', () => {
    process.env.NEXT_PUBLIC_BASE_URL = 'https://www.jpvisapredict.com/'
    const result = robots()

    expect(result.rules).toEqual({
      userAgent: '*',
      allow: '/',
      disallow: '/api/',
    })
    expect(result.sitemap).toBe('https://www.jpvisapredict.com/sitemap.xml')
  })

  it('generates canonical and deep-link entries in sitemap()', () => {
    process.env.NEXT_PUBLIC_BASE_URL = 'https://www.jpvisapredict.com'
    const entries = sitemap()

    expect(entries.length).toBeGreaterThanOrEqual(5)
    expect(entries[0]).toMatchObject({
      url: 'https://www.jpvisapredict.com/',
      changeFrequency: 'monthly',
      priority: 1.0,
    })
    expect(
      entries.some(
        (entry) =>
          entry.url ===
          'https://www.jpvisapredict.com/?location=osaka&amp;application_type=permanent_residence'
      )
    ).toBe(true)
    for (const entry of entries) {
      expect(entry.url).not.toMatch(/&(?!amp;)/)
    }
  })

  it('emits valid WebApplication, Dataset, and FAQPage JSON-LD schema', () => {
    const graph = buildStructuredDataGraph('https://www.jpvisapredict.com/')

    expect(graph['@context']).toBe('https://schema.org')
    expect(graph['@graph']).toHaveLength(3)

    const webApp = graph['@graph'].find((n) => n['@type'] === 'WebApplication')
    const dataset = graph['@graph'].find((n) => n['@type'] === 'Dataset')
    const faq = graph['@graph'].find((n) => n['@type'] === 'FAQPage')

    expect(webApp).toMatchObject({
      '@type': 'WebApplication',
      name: 'Japan Visa Predictions',
      url: 'https://www.jpvisapredict.com/',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      inLanguage: 'en',
      offers: { '@type': 'Offer', price: '0' },
    })

    expect(dataset).toMatchObject({
      '@type': 'Dataset',
      identifier: `e-Stat-${ESTAT_DATASET_ID}`,
      creator: {
        '@type': 'GovernmentOrganization',
        name: 'Immigration Services Agency of Japan',
      },
    })

    expect(faq).toBeDefined()
    expect(faq?.mainEntity).toHaveLength(SEO_FAQ_ITEMS.length)
    for (const [index, item] of SEO_FAQ_ITEMS.entries()) {
      expect(faq?.mainEntity?.[index]).toMatchObject({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })
    }
  })

  it('parses and serializes shareable forecast URL parameters safely', () => {
    expect(parseForecastSearchParams('')).toMatchObject({
      location: undefined,
      applicationType: undefined,
      submittedMonth: undefined,
      hasCustomParams: false,
    })

    const valid = parseForecastSearchParams(
      '?location=osaka&application_type=extension&submitted_from=2025-02'
    )
    expect(valid.location).toEqual({ value: 'osaka', label: 'Osaka' })
    expect(valid.applicationType).toEqual({
      value: 'extension',
      label: 'Extension',
    })
    expect(valid.submittedMonth?.toFormat('yyyy-MM')).toBe('2025-02')
    expect(valid.hasCustomParams).toBe(true)

    const invalid = parseForecastSearchParams(
      '?location=atlantis&application_type=teleport&submitted_from=not-a-date'
    )
    expect(invalid).toMatchObject({
      location: undefined,
      applicationType: undefined,
      submittedMonth: undefined,
      hasCustomParams: false,
    })

    expect(
      buildForecastShareQuery({
        location: 'osaka',
        application_type: 'permanent_residence',
        submitted_from: '2025-02-01T00:00:00.000+09:00',
      })
    ).toBe(
      'location=osaka&application_type=permanent_residence&submitted_from=2025-02'
    )

    expect(getSiteUrl('ftp://example.com')).toBe(DEFAULT_SITE_URL)
    expect(getSiteUrl('javascript:alert(1)')).toBe(DEFAULT_SITE_URL)
    expect(buildInitialPredictionPreloadHref({})).toBe(
      '/api/predictions?location=tokyo&application_type=permanent_residence'
    )
    expect(
      buildInitialPredictionPreloadHref({
        location: 'fukuoka',
        application_type: 'status_change',
        submitted_from: '2025-01',
      })
    ).toBe(
      '/api/predictions?location=fukuoka&application_type=status_change&submitted_from=2025-01-01T00%3A00%3A00.000%2B09%3A00'
    )
  })
})

describe('Refreshed brand assets and dimensions', () => {
  it('removes typo opengrap-image.alt.txt and provides opengraph & twitter alt texts', () => {
    expect(existsSync(path.join(rootDir, 'app/opengrap-image.alt.txt'))).toBe(
      false
    )

    const ogAlt = readFileSync(
      path.join(rootDir, 'app/opengraph-image.alt.txt'),
      'utf8'
    ).trim()
    const twitterAlt = readFileSync(
      path.join(rootDir, 'app/twitter-image.alt.txt'),
      'utf8'
    ).trim()

    expect(ogAlt).toContain('Japan Visa Predictions')
    expect(ogAlt).not.toContain('Japan Visa Estimation')
    expect(twitterAlt).toContain('Japan Visa Predictions')
  })

  it('ships valid SVG icon, multi-size favicon.ico, and exact-dimension PNG brand assets', () => {
    const iconSvg = readFileSync(path.join(rootDir, 'app/icon.svg'), 'utf8')
    expect(iconSvg).toContain('<svg')
    expect(iconSvg).toContain('viewBox="0 0 512 512"')

    const ico = readFileSync(path.join(rootDir, 'app/favicon.ico'))
    expect(ico.readUInt16LE(0)).toBe(0)
    expect(ico.readUInt16LE(2)).toBe(1) // ICO type
    const frameCount = ico.readUInt16LE(4)
    expect(frameCount).toBe(3)
    const sizes = Array.from({ length: frameCount }, (_, i) =>
      ico.readUInt8(6 + i * 16)
    )
    expect(sizes).toEqual([16, 32, 48])

    expect(readPngDimensions('app/apple-touch-icon.png')).toEqual({
      width: 180,
      height: 180,
    })
    expect(readPngDimensions('public/apple-touch-icon.png')).toEqual({
      width: 180,
      height: 180,
    })
    expect(readPngDimensions('public/icons/icon-192.png')).toEqual({
      width: 192,
      height: 192,
    })
    expect(readPngDimensions('public/icons/icon-512.png')).toEqual({
      width: 512,
      height: 512,
    })
    expect(readPngDimensions('public/icons/icon-maskable-512.png')).toEqual({
      width: 512,
      height: 512,
    })
    expect(readPngDimensions('app/opengraph-image.png')).toEqual({
      width: 1200,
      height: 630,
    })
    expect(readPngDimensions('app/twitter-image.png')).toEqual({
      width: 1200,
      height: 630,
    })
  })
})
