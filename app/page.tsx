import Link from 'next/link'
import { ApplicationPrediction } from './_components/ApplicationPrediction'
import { SiteFooter } from './_components/nav/SiteFooter'
import { SiteNav } from './_components/nav/SiteNav'
import {
  PushAlertsCard,
  PwaInstallButton,
  WatchlistBar,
} from './_components/pwa'
import { EditorialGuide } from './_components/seo/EditorialGuide'
import { buildInitialPredictionPreloadHref } from './_components/seo/seoConfig'
import { StructuredData } from './_components/seo/StructuredData'

type HomeProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

export default async function Home({ searchParams }: HomeProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {}
  const preloadHref = buildInitialPredictionPreloadHref(resolvedSearchParams)

  return (
    <main className="forecast-shell">
      <StructuredData />
      <link
        rel="preload"
        as="fetch"
        href={preloadHref}
        crossOrigin="anonymous"
      />
      <div className="forecast-container">
        <header className="site-masthead site-masthead-with-nav">
          <Link href="/" className="site-brand site-brand-link">
            <span className="site-brand-mark" aria-hidden="true" />
            Japan Visa Predictions
          </Link>
          <SiteNav />
          <PwaInstallButton />
        </header>
        <ApplicationPrediction />
        <WatchlistBar />
        <PushAlertsCard />
        <EditorialGuide />
        <SiteFooter />
      </div>
    </main>
  )
}
