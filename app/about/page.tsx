import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '../_components/nav/SiteFooter'
import { SiteSubpageHeader } from '../_components/nav/SiteNav'

export const metadata: Metadata = {
  title: 'About Japan Visa Predictions',
  description:
    'Learn about the independent open-data mission behind Japan Visa Predictions, our official Japanese e-Stat & ISA data sources, and our strict non-affiliation and non-legal-advice standards.',
  alternates: {
    canonical: '/about',
  },
}

export default function AboutPage() {
  return (
    <main className="forecast-shell">
      <div className="forecast-container">
        <SiteSubpageHeader />
        <article
          className="workspace-panel trust-article"
          data-testid="about-page"
        >
          <p className="data-eyebrow">About the Project</p>
          <h1 className="data-page-title">About Japan Visa Predictions</h1>
          <p className="data-page-lead">
            Japan Visa Predictions is an independent, open-data analytics
            project built to help foreign residents, overseas applicants,
            employers, and HR teams understand realistic Japanese immigration
            processing timelines from official public statistics.
          </p>

          <section className="trust-section">
            <h2>Our mission</h2>
            <p>
              Waiting for a Permanent Residence decision, visa extension, or
              status change in Japan often involves months of uncertainty with
              little visibility into office-level queue depth. Official monthly
              counts are published openly by the Japanese government on the
              e-Stat portal and the Immigration Services Agency (ISA) website,
              but raw tables are difficult to interpret at the bureau and
              submission-month level.
            </p>
            <p>
              We transform those public monthly releases into transparent,
              calibrated cohort forecasts, regional bureau speed rankings,
              12-month approval-rate comparisons, and practical planning
              calculators — freely accessible without paywalls or user tracking
              profiles.
            </p>
          </section>

          <section className="trust-section">
            <h2>Official public data foundation</h2>
            <ul className="trust-list">
              <li>
                <strong>
                  e-Stat Immigration Control Statistics (0003449073):
                </strong>{' '}
                Monthly regional bureau reception, backlog carry-over,
                completions, approvals, and denials published by the Immigration
                Services Agency of Japan via the national e-Stat portal.
              </li>
              <li>
                <strong>e-Stat Certificate of Eligibility (COE) Series:</strong>{' '}
                Sister regional table tracking overseas COE filings and grants
                across Japan’s regional immigration bureaus.
              </li>
              <li>
                <strong>
                  ISA Monthly Average Processing Days (
                  <span lang="ja">在留審査処理期間</span>):
                </strong>{' '}
                Nationwide mean days by specific residence status published
                monthly on <code>moj.go.jp</code>.
              </li>
            </ul>
            <p>
              For full mathematical details, quantile band calibration, and
              known limitations, read our{' '}
              <Link href="/methodology" className="inline-link">
                Methodology
              </Link>{' '}
              page.
            </p>
          </section>

          <section className="trust-section trust-callout">
            <h2>Independence &amp; non-legal-advice disclaimer</h2>
            <p>
              Japan Visa Predictions is an independently operated software
              project maintained by JupitersLB. It is{' '}
              <strong>
                not affiliated with, endorsed by, or connected to the
                Immigration Services Agency of Japan (ISA)
              </strong>
              , the Ministry of Justice, or e-Stat.
            </p>
            <p>
              All forecasts, rankings, approval rates, and filing-window
              calculators describe statistical aggregates and general rules for
              informational planning only. They do <strong>not</strong>{' '}
              constitute legal advice or immigration representation. For
              case-specific legal guidance, consult a licensed Japanese
              administrative scrivener (
              <span lang="ja">行政書士 / gyoseishoshi</span>) or immigration
              attorney (<span lang="ja">弁護士</span>).
            </p>
          </section>

          <section className="trust-section">
            <h2>Explore the tools</h2>
            <div className="trust-link-grid">
              <Link href="/" className="trust-link-card">
                <strong>Live Processing Forecast</strong>
                <span>P20–P80 clearance outlook &amp; burn-down chart</span>
              </Link>
              <Link href="/rankings" className="trust-link-card">
                <strong>Regional Bureau Rankings</strong>
                <span>Compare backlog months across all 11 bureaus</span>
              </Link>
              <Link href="/approval-rates" className="trust-link-card">
                <strong>Approval &amp; Denial Rates</strong>
                <span>12-month decided-case ratios by bureau</span>
              </Link>
              <Link
                href="/calculators/when-to-apply"
                className="trust-link-card"
              >
                <strong>When Should I Apply?</strong>
                <span>Reverse filing planner with grace-period checks</span>
              </Link>
            </div>
          </section>
        </article>
        <SiteFooter />
      </div>
    </main>
  )
}
