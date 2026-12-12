import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '../_components/nav/SiteFooter'
import { SiteSubpageHeader } from '../_components/nav/SiteNav'

export const metadata: Metadata = {
  title: 'Forecasting Methodology & Data Sources',
  description:
    'Transparent documentation of the Hybrid Seasonal Mean-Reverting / Backlog-Elastic (M7) forecasting model, P20/P50/P80 quantile bands, submission timing offsets, and e-Stat 0003449073 & ISA data sources.',
  alternates: {
    canonical: '/methodology',
  },
}

export default function MethodologyPage() {
  return (
    <main className="forecast-shell">
      <div className="forecast-container">
        <SiteSubpageHeader />
        <article
          className="workspace-panel trust-article"
          data-testid="methodology-page"
        >
          <p className="data-eyebrow">Data &amp; Statistical Model</p>
          <h1 className="data-page-title">
            Methodology: How Our Forecasts &amp; Uncertainty Bands Work
          </h1>
          <p className="data-page-lead">
            Every estimate on Japan Visa Predictions is computed directly from
            official Japanese government releases with a strictly causal
            forecasting engine — no opaque heuristics, no fabricated numbers,
            and clear disclosure of statistical limits.
          </p>

          <section className="trust-section">
            <h2>1. Primary Official Data Sources</h2>
            <ul className="trust-list">
              <li>
                <strong>e-Stat Series 0003449073:</strong> Monthly regional
                immigration bureau statistics (
                <span lang="ja">
                  地方出入国在留管理局管内別 在留資格の取得等の受理及び処理人員
                </span>
                ) reporting previously pending carry-over (
                <code>previously_accepted</code>), new monthly filings (
                <code>newly_accepted</code>), total queue (
                <code>total_accepted</code>), total completions (
                <code>total_processed</code>), approvals (<code>approved</code>
                ), denials (<code>not_approved</code>), and other closures (
                <code>other_processed</code>) across all 11 regional bureaus,
                airport branches, and nationwide totals.
              </li>
              <li>
                <strong>
                  ISA Monthly Average Processing Days (
                  <span lang="ja">在留審査処理期間</span>):
                </strong>{' '}
                Published monthly on{' '}
                <a
                  href="https://www.moj.go.jp/isa/applications/resources/nyuukokukanri07_00138.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-link"
                >
                  moj.go.jp
                </a>
                , reporting nationwide mean days by specific residence status
                (e.g., Engineer/Specialist in Humanities, Student, Spouse of
                Japanese National, Highly Skilled Professional, Permanent
                Residence).
              </li>
              <li>
                <strong>e-Stat COE Series:</strong> Sister monthly regional
                table for overseas Certificate of Eligibility applications,
                surfaced on our{' '}
                <Link href="/coe" className="inline-link">
                  COE &amp; ISA Days
                </Link>{' '}
                page.
              </li>
            </ul>
          </section>

          <section className="trust-section">
            <h2>
              2. Hybrid Seasonal Mean-Reverting &amp; Backlog-Elastic Model (M7)
            </h2>
            <p>
              Immigration queues in Japan behave differently depending on visa
              type. In rolling-origin historical backtests across 11 regional
              bureaus (1,813 completed cohorts and 1,113 in-flight PR
              check-ins), we found two distinct operating regimes:
            </p>
            <ul className="trust-list">
              <li>
                <strong>
                  Short, elastic queues (Extension &amp; Status Change):
                </strong>{' '}
                Examiner throughput scales strongly with backlog size
                (correlation <code>r = +0.94</code> for extensions,{' '}
                <code>r = +0.72</code> for status changes) and exhibits
                pronounced fiscal-year seasonality (a <code>1.40×</code> March
                spike for status changes and a <code>1.22×</code> June peak for
                extensions).
              </li>
              <li>
                <strong>Long, buffer queues (Permanent Residence):</strong> PR
                acts as the system’s capacity buffer — throughput is largely
                backlog-inelastic and temporarily dips to <code>~0.77×</code> in
                April–May while examiners prioritize student and work renewals.
                Naive short-window averages or pure linear trends overfit these
                swings.
              </li>
            </ul>
            <p>
              Our unified <strong>M7</strong> engine estimates causal
              empirical-Bayes calendar-month seasonal factors, fits an{' '}
              <code>R²</code>-shrunk log-log backlog-elasticity equilibrium
              (which naturally shrinks toward zero for inelastic PR queues), and
              blends recent deseasonalized EWMA momentum back toward equilibrium
              with a 6-month half-life. Trailing summary windows use an exact
              12-month calendar span so no reporting month is double-counted.
            </p>
          </section>

          <section className="trust-section">
            <h2>3. P20 / P50 / P80 Quantile Uncertainty Bands</h2>
            <p>
              Single-point clearance dates create false precision when office
              throughput shifts. Instead of displaying a single average, v2
              forecasts project three calibrated trajectories using empirical
              deseasonalized throughput quantiles:
            </p>
            <ul className="trust-list">
              <li>
                <strong>Optimistic (P20):</strong> Faster clearance pace
                reflecting upper-quintile historical monthly throughput.
              </li>
              <li>
                <strong>Expected (P50):</strong> Central M7 seasonal &amp;
                mean-reverting trajectory.
              </li>
              <li>
                <strong>Conservative (P80):</strong> Slower throughput scenario
                designed for safe deadline planning and visa-renewal buffering.
              </li>
            </ul>
            <p>
              When filings surge abruptly — such as the September 2026
              pre-fee-hike rush of 43,110 nationwide PR applications — the
              dashboard also surfaces an explicit{' '}
              <strong>Regime Volatility Notice</strong> advising users to plan
              around the Conservative (P80) band.
            </p>
          </section>

          <section className="trust-section">
            <h2>4. Within-Month Submission Timing (Early / Mid / Late)</h2>
            <p>
              Because e-Stat reports monthly totals rather than daily filing
              dates, assuming every applicant sits behind the full end-of-month
              queue (<code>previously_accepted + newly_accepted</code>) adds
              several months of artificial offset during surge months. The{' '}
              <strong>Early / Mid / Late</strong> selector scales initial queue
              position across the month’s new intake (
              <code>previously_accepted + f × newly_accepted</code>) so your
              starting backlog reflects when in the month you actually filed.
            </p>
          </section>

          <section className="trust-section">
            <h2>5. Approval Rate Definition</h2>
            <p>
              Approval rates on{' '}
              <Link href="/approval-rates" className="inline-link">
                Approval Rates
              </Link>{' '}
              and inside forecast cards are computed over the trailing 12
              calendar months as{' '}
              <code>approved / (approved + not_approved)</code>. Applications
              closed as <code>other_processed</code> (such as withdrawals or
              administrative closures) are tracked separately and excluded from
              the decided-case denominator.
            </p>
          </section>

          <section className="trust-section trust-callout">
            <h2>6. Structural Limitations &amp; Non-FIFO Reality</h2>
            <p>
              e-Stat series <code>0003449073</code> aggregates all sub-routes
              within each visa category. Real ISA screening is{' '}
              <strong>not strictly first-in, first-out (FIFO)</strong>:
            </p>
            <ul className="trust-list">
              <li>
                Permanent Residence routes (80-point HSP 1-year, 70-point HSP
                3-year, Spouse, and 10-year standard residency) are combined in
                one regional queue count.
              </li>
              <li>
                Applications that trigger supplemental document requests (
                <span lang="ja">追加資料提出通知書 / tsuikan</span>), tax or
                pension verification checks, or employer audits can take
                significantly longer than straightforward filings from the same
                month.
              </li>
              <li>
                e-Stat reflects case completion dates, whereas applicants learn
                of outcomes upon postcard delivery or online status update.
              </li>
            </ul>
          </section>
        </article>
        <SiteFooter />
      </div>
    </main>
  )
}
