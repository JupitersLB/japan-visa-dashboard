import { ApplicationPrediction } from './_components/ApplicationPrediction'
import { PwaInstallButton } from './_components/pwa'
import { EditorialGuide } from './_components/seo/EditorialGuide'
import { StructuredData } from './_components/seo/StructuredData'

export default function Home() {
  return (
    <main className="forecast-shell">
      <StructuredData />
      <link
        rel="preload"
        as="fetch"
        href="/api/predictions?location=tokyo&application_type=permanent_residence"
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
