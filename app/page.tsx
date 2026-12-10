import { ApplicationPrediction } from './_components/ApplicationPrediction'

export default function Home() {
  return (
    <main className="forecast-shell">
      <link
        rel="preload"
        as="fetch"
        href="/api/meta/latest"
        crossOrigin="anonymous"
      />
      <div className="forecast-container">
        <header className="site-masthead">
          <span className="site-brand">
            <span className="site-brand-mark" aria-hidden="true" />
            Japan Visa Predictions
          </span>
          <a
            className="masthead-data-link"
            href="https://www.e-stat.go.jp/dbview?sid=0003449073"
          >
            e-Stat data <span aria-hidden="true">↗</span>
          </a>
        </header>
        <section className="forecast-hero" aria-labelledby="page-title">
          <div className="forecast-hero-copy">
            <h1 id="page-title">
              Visa processing
              <br className="hero-line-break" /> forecast
            </h1>
            <p className="hero-description">
              Explore application backlogs and estimate when they may clear
              using Japan’s published immigration data.
            </p>
          </div>
        </section>
        <ApplicationPrediction />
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
