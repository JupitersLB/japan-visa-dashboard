import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '../_components/nav/SiteFooter'
import { SiteSubpageHeader } from '../_components/nav/SiteNav'

export const metadata: Metadata = {
  title: 'Privacy Policy & Japan APPI External Transmission Disclosures',
  description:
    'Privacy policy for Japan Visa Predictions covering cookies, local storage (PWA watchlist), Google Analytics, Rollbar, New Relic, future Google AdSense / EEA-UK TCF consent, and Japan APPI external transmission disclosures.',
  alternates: {
    canonical: '/privacy',
  },
}

export default function PrivacyPage() {
  return (
    <main className="forecast-shell">
      <div className="forecast-container">
        <SiteSubpageHeader />
        <article
          className="workspace-panel trust-article"
          data-testid="privacy-page"
        >
          <p className="data-eyebrow">Privacy, Cookies &amp; Japan APPI</p>
          <h1 className="data-page-title">
            Privacy Policy &amp; External Transmission Disclosures
          </h1>
          <p className="data-page-lead">
            Japan Visa Predictions is designed as a privacy-first, account-free
            public data tool. We do not ask for your name, residence card
            number, passport number, or individual immigration case file.
          </p>

          <section className="trust-section">
            <h2>1. Information stored locally on your device</h2>
            <p>
              When you save filing watchlists, calculator inputs, or interface
              preferences (including Progressive Web App features), that data is
              stored strictly inside your browser’s <code>localStorage</code>{' '}
              and Cache Storage. It remains on your device and can be cleared at
              any time through your browser settings.
            </p>
            <p>
              If you explicitly opt into optional monthly Web Push alerts for
              new e-Stat releases, your browser generates an anonymous push
              endpoint and public encryption keys along with your selected
              regional bureau and application type — no email address or
              personal identifier is collected, and you can unsubscribe with one
              click at any time.
            </p>
          </section>

          <section className="trust-section">
            <h2>2. Analytics, reliability telemetry &amp; cookies</h2>
            <p>
              To keep the service fast, diagnose runtime errors, and understand
              which bureaus and tools are most helpful, we use limited
              operational services:
            </p>
            <ul className="trust-list">
              <li>
                <strong>Google Analytics (GA4):</strong> Aggregated page-view
                and usage metrics (when enabled in production) using first-party
                analytics cookies.
              </li>
              <li>
                <strong>Rollbar:</strong> Automated client and server exception
                reporting to identify and fix application bugs quickly.
              </li>
              <li>
                <strong>New Relic:</strong> Application and browser performance
                monitoring (latency, page load timing, and server health).
              </li>
            </ul>
          </section>

          <section className="trust-section">
            <h2>
              3. Advertising readiness, Google AdSense &amp; EEA/UK/Switzerland
              consent
            </h2>
            <p>
              <strong>Current status:</strong> No third-party display ad scripts
              are currently active on this site.
            </p>
            <p>
              To help cover hosting and open-data maintenance costs in the
              future, we intend to evaluate Google AdSense. Before any ad script
              or personalized advertising cookie is activated:
            </p>
            <ul className="trust-list">
              <li>
                Visitors in the European Economic Area (EEA), the United
                Kingdom, and Switzerland will be presented with a{' '}
                <strong>
                  Google-certified Consent Management Platform (CMP)
                </strong>{' '}
                conforming to IAB TCF v2.2 so you can grant, customize, or deny
                ad-personalization consent.
              </li>
              <li>
                Users may opt out of Google personalized advertising via{' '}
                <a
                  href="https://adssettings.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-link"
                >
                  Google Ads Settings
                </a>{' '}
                or browser cookie controls.
              </li>
            </ul>
          </section>

          <section className="trust-section" id="appi">
            <h2>
              4. Japan APPI (<span lang="ja">個人情報保護法</span>) &amp;
              External Transmission Disclosures (
              <span lang="ja">外部送信規律</span>)
            </h2>
            <p>
              In accordance with Japan’s Act on the Protection of Personal
              Information (APPI / <span lang="ja">個人情報保護法</span>) and the
              external transmission transparency framework under Japan’s amended
              Telecommunications Business Act (
              <span lang="ja">電気通信事業法・外部送信規律</span>), the table
              below discloses external services that may receive technical
              browser information when active:
            </p>

            <div className="data-table-wrap">
              <table className="data-table" data-testid="appi-disclosure-table">
                <thead>
                  <tr>
                    <th scope="col">Recipient / Service</th>
                    <th scope="col">Information Transmitted</th>
                    <th scope="col">Purpose of Use</th>
                    <th scope="col">Opt-Out / Policy</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Google LLC (Google Analytics)</th>
                    <td>
                      Page URL, referrer, approximate region, device/browser
                      metadata, analytics cookie identifier
                    </td>
                    <td>
                      Measuring aggregate traffic, popular bureaus, and feature
                      utility
                    </td>
                    <td>
                      <a
                        href="https://tools.google.com/dlpage/gaoptout"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-link"
                      >
                        GA Opt-Out
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Rollbar, Inc.</th>
                    <td>
                      Error stack traces, page path, browser/OS version, request
                      metadata during exceptions
                    </td>
                    <td>Detecting and fixing software defects</td>
                    <td>
                      <a
                        href="https://docs.rollbar.com/docs/privacy-policy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-link"
                      >
                        Rollbar Privacy
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">New Relic, Inc.</th>
                    <td>
                      Page load timings, Core Web Vitals, network request
                      latency, browser type
                    </td>
                    <td>Monitoring uptime and application performance</td>
                    <td>
                      <a
                        href="https://newrelic.com/termsandconditions/privacy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-link"
                      >
                        New Relic Privacy
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">
                      Google LLC (Google AdSense — planned, not yet active)
                    </th>
                    <td>
                      Ad-serving cookies, IP-derived general geo, page context
                      (only once enabled with applicable consent)
                    </td>
                    <td>
                      Funding server hosting via non-intrusive display ads
                    </td>
                    <td>
                      <a
                        href="https://policies.google.com/technologies/ads"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-link"
                      >
                        Google Ads Policy
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="trust-section">
            <h2>5. Contact &amp; data requests</h2>
            <p>
              If you have questions about this Privacy Policy, APPI compliance,
              or wish to request deletion of any voluntary inquiry email or
              notification record, please reach out via our{' '}
              <Link href="/contact" className="inline-link">
                Contact page
              </Link>
              .
            </p>
          </section>
        </article>
        <SiteFooter />
      </div>
    </main>
  )
}
