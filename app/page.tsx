import { ApplicationPrediction } from './_components/ApplicationPrediction'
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
        <header className="site-masthead">
          <span className="site-brand">
            <span className="site-brand-mark" aria-hidden="true" />
            Japan Visa Predictions
          </span>
          <PwaInstallButton />
        </header>
        <ApplicationPrediction />
        <WatchlistBar />
        <PushAlertsCard />
        <EditorialGuide />
        <footer className="workspace-footer">
          <span>
            Forecasts describe application groups. Individual processing times
            vary.
          </span>
        </footer>
      </div>
    </main>
  )
}
