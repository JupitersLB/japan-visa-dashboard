import { buildStructuredDataGraph, getSiteUrl } from './seoConfig'

export function StructuredData() {
  const graph = buildStructuredDataGraph(getSiteUrl())
  const serialized = JSON.stringify(graph).replace(/</g, '\\u003c')

  return (
    <script
      type="application/ld+json"
      data-testid="seo-structured-data"
      dangerouslySetInnerHTML={{ __html: serialized }}
    />
  )
}
