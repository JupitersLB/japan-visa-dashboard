import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '../_components/nav/SiteFooter'
import { SiteSubpageHeader } from '../_components/nav/SiteNav'

export const metadata: Metadata = {
  title: 'Terms of Use',
  description:
    'Terms of use for Japan Visa Predictions, including statistical estimate disclaimers, non-legal-advice notice, open government data attribution, and limitation of liability.',
  alternates: {
    canonical: '/terms',
  },
}

export default function TermsPage() {
  return (
    <main className="forecast-shell">
      <div className="forecast-container">
        <SiteSubpageHeader />
        <article
          className="workspace-panel trust-article"
          data-testid="terms-page"
        >
          <p className="data-eyebrow">Legal Terms</p>
          <h1 className="data-page-title">Terms of Use</h1>
          <p className="data-page-lead">
            By accessing or using Japan Visa Predictions, you agree to the terms
            below. Please read the statistical and legal disclaimers carefully
            before making travel, employment, or visa-renewal decisions.
          </p>

          <section className="trust-section">
            <h2>1. Statistical estimates only — not legal advice</h2>
            <p>
              All clearance forecasts (including Optimistic P20, Expected P50,
              and Conservative P80 projections), bureau rankings, approval
              rates, COE tables, and reverse filing-window calculations are
              informational statistical models derived from aggregate public
              data. They describe broad filing cohorts,{' '}
              <strong>not guaranteed outcomes for individual cases</strong>.
            </p>
            <p>
              Nothing on this website constitutes legal advice, immigration
              counsel, or an official statement from the Immigration Services
              Agency of Japan (ISA). Always confirm statutory deadlines —
              including Residence Card expiration dates, the 3-month early
              filing window, and the 2-month automatic grace period (
              <span lang="ja">特例期間</span>) — directly with ISA or a licensed
              immigration professional (<span lang="ja">行政書士 / 弁護士</span>
              ).
            </p>
          </section>

          <section className="trust-section">
            <h2>2. Government data attribution &amp; accuracy</h2>
            <p>
              Underlying monthly statistics are sourced from Japan’s e-Stat
              portal (series <code>0003449073</code> and COE tables) and the
              Immigration Services Agency of Japan (<code>moj.go.jp</code>).
              While we validate every monthly ingestion automatically, upstream
              government revisions, reporting lags, or statistical restatements
              may cause published figures or projections to change without
              notice.
            </p>
          </section>

          <section className="trust-section">
            <h2>3. Acceptable use &amp; API fair use</h2>
            <p>
              You may browse, bookmark, share links to, and cite charts or
              figures from Japan Visa Predictions with attribution. Automated
              scraping or high-frequency polling against internal proxy
              endpoints (<code>/api/*</code>) is rate-limited to protect service
              availability and keep hosting sustainable.
            </p>
          </section>

          <section className="trust-section">
            <h2>4. Intellectual property</h2>
            <p>
              Original interface design, software code, visual charts, and
              editorial analysis on Japan Visa Predictions belong to the site
              operator, JupitersLB. Underlying Japanese government statistical
              tables remain subject to the official e-Stat and ISA open-data
              terms of use.
            </p>
          </section>

          <section className="trust-section">
            <h2>5. Limitation of liability</h2>
            <p>
              This service is provided “as is” and “as available” without
              warranties of any kind, express or implied. To the fullest extent
              permitted by applicable law, the operator shall not be liable for
              any direct, indirect, incidental, or consequential loss —
              including missed visa renewal deadlines, denied applications, or
              travel disruptions — arising from reliance on estimates displayed
              on this site.
            </p>
          </section>

          <section className="trust-section">
            <h2>6. Updates &amp; inquiries</h2>
            <p>
              We may revise these Terms as features evolve. Questions or legal
              notices can be submitted through our{' '}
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
