import type { Metadata } from 'next'
import { SiteFooter } from '../../_components/nav/SiteFooter'
import { SiteSubpageHeader } from '../../_components/nav/SiteNav'
import { WhenToApplyPlanner } from '../../_components/calculators/WhenToApplyPlanner'

export const metadata: Metadata = {
  title: 'When Should I Apply? — Japan Visa Filing Date Reverse Planner',
  description:
    'Calculate your safe Japan visa extension, status change, or Permanent Residence filing window using P80 conservative processing times, the 3-month early filing window, and Japan’s 2-month automatic grace period (特例期間).',
  alternates: {
    canonical: '/calculators/when-to-apply',
  },
}

export default function WhenToApplyPage() {
  return (
    <main className="forecast-shell">
      <div className="forecast-container">
        <SiteSubpageHeader />
        <WhenToApplyPlanner />
        <SiteFooter />
      </div>
    </main>
  )
}
