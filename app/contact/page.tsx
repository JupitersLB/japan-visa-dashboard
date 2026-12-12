import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '../_components/nav/SiteFooter'
import { SiteSubpageHeader } from '../_components/nav/SiteNav'

export const metadata: Metadata = {
  title: 'Contact, Data Feedback & Ethical Sponsorships',
  description:
    'Contact Japan Visa Predictions for bug reports, e-Stat data discrepancy reports, open-data feedback, and legally compliant flat-rate directory sponsorship inquiries.',
  alternates: {
    canonical: '/contact',
  },
}

export default function ContactPage() {
  return (
    <main className="forecast-shell">
      <div className="forecast-container">
        <SiteSubpageHeader />
        <article
          className="workspace-panel trust-article"
          data-testid="contact-page"
        >
          <p className="data-eyebrow">Feedback &amp; Inquiries</p>
          <h1 className="data-page-title">Contact Japan Visa Predictions</h1>
          <p className="data-page-lead">
            Have a bug report, spotted a discrepancy with an official e-Stat or
            ISA table, or want to suggest a new immigration tool? Here is the
            fastest way to reach the maintainer.
          </p>

          <section className="trust-section">
            <h2>1. General feedback &amp; bug reports</h2>
            <p>
              Because Japan Visa Predictions is an open-data software project,
              GitHub issues are the quickest channel for technical bug reports,
              UI accessibility improvements, and feature requests:
            </p>
            <ul className="trust-list">
              <li>
                <strong>Dashboard &amp; calculators:</strong>{' '}
                <a
                  href="https://github.com/JupitersLB/japan-visa-dashboard/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-link"
                >
                  github.com/JupitersLB/japan-visa-dashboard/issues
                </a>
              </li>
              <li>
                <strong>Forecast engine &amp; e-Stat data pipeline:</strong>{' '}
                <a
                  href="https://github.com/JupitersLB/japan-visa-api/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-link"
                >
                  github.com/JupitersLB/japan-visa-api/issues
                </a>
              </li>
            </ul>
            <p>
              <strong>Important:</strong> Please do not share personal
              immigration case numbers, residence card photos, or confidential
              legal documents. We cannot check individual application status
              with the Immigration Services Agency of Japan.
            </p>
          </section>

          <section className="trust-section">
            <h2>2. Reporting a data discrepancy</h2>
            <p>
              If a number on our forecast chart,{' '}
              <Link href="/rankings" className="inline-link">
                Rankings
              </Link>
              ,{' '}
              <Link href="/approval-rates" className="inline-link">
                Approval Rates
              </Link>
              , or{' '}
              <Link href="/coe" className="inline-link">
                COE &amp; ISA Days
              </Link>{' '}
              pages looks inconsistent with an official release, please include:
            </p>
            <ul className="trust-list">
              <li>The regional immigration bureau and visa application type</li>
              <li>The reporting month shown on the dashboard</li>
              <li>
                The reference e-Stat table ID (<code>0003449073</code> or COE)
                or official <code>moj.go.jp</code> PDF URL
              </li>
            </ul>
          </section>

          <section className="trust-section trust-callout" id="support">
            <h2>3. Supporting hosting &amp; ethical sponsorships</h2>
            <p>
              Japan Visa Predictions runs on a lean, scale-to-zero cloud
              architecture so it stays free and fast for everyone navigating
              Japanese immigration.
            </p>
            <p>
              <strong>
                Bilingual <span lang="ja">行政書士</span> (Immigration
                Scrivener) &amp; relocation partner inquiries:
              </strong>{' '}
              We welcome inquiries for clearly labeled{' '}
              <strong>fixed flat-rate monthly directory placements</strong> (
              <span lang="ja">定額広告掲載</span>) that are strictly decoupled
              from inquiry counts, client conversions, or legal fees. In strict
              compliance with Japan’s Administrative Scrivener Act (
              <span lang="ja">行政書士法</span> Art. 19) and Professional
              Conduct Rules (Art. 11),{' '}
              <strong>
                we never accept per-lead, per-case, or revenue-share referral
                commissions
              </strong>{' '}
              for legal or immigration scrivener services.
            </p>
            <p>
              For sponsorship, press, or privacy/APPI inquiries, open a tagged
              discussion or contact the maintainer via{' '}
              <a
                href="https://github.com/JupitersLB"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-link"
              >
                github.com/JupitersLB
              </a>{' '}
              or email <code>contact@jpvisapredict.com</code>.
            </p>
          </section>
        </article>
        <SiteFooter />
      </div>
    </main>
  )
}
