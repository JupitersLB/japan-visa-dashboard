import type { Metadata } from 'next'
import { SiteFooter } from '../_components/nav/SiteFooter'
import { SiteSubpageHeader } from '../_components/nav/SiteNav'
import { CoeView } from '../_components/dataPages/CoeView'

export const metadata: Metadata = {
  title:
    'Japan Certificate of Eligibility (COE) & Official ISA Processing Days',
  description:
    'Regional Japan Certificate of Eligibility (COE) backlog overview and official Immigration Services Agency monthly average processing days (在留審査処理期間) by visa status.',
  alternates: {
    canonical: '/coe',
  },
}

export default function CoePage() {
  return (
    <main className="forecast-shell">
      <div className="forecast-container">
        <SiteSubpageHeader />
        <CoeView />
        <SiteFooter />
      </div>
    </main>
  )
}
