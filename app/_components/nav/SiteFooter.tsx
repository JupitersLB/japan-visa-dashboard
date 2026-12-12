import Link from 'next/link'

const legalLinks = [
  { href: '/about', label: 'About' },
  { href: '/methodology', label: 'Methodology' },
  { href: '/privacy', label: 'Privacy & APPI' },
  { href: '/terms', label: 'Terms' },
  { href: '/contact', label: 'Contact' },
] as const

const toolLinks = [
  { href: '/rankings', label: 'Bureau Rankings' },
  { href: '/approval-rates', label: 'Approval Rates' },
  { href: '/coe', label: 'COE & ISA Days' },
  { href: '/calculators/when-to-apply', label: 'When to Apply' },
] as const

export function SiteFooter() {
  return (
    <footer className="workspace-footer site-footer" data-testid="site-footer">
      <div className="site-footer-main">
        <p className="site-footer-disclaimer">
          Forecasts describe application groups. Individual processing times
          vary. Not affiliated with the Immigration Services Agency of Japan;
          not legal advice.
        </p>
        <p className="site-footer-supporter">
          Independent open-data project built on official Japanese e-Stat &amp;
          ISA monthly releases.{' '}
          <Link href="/contact#support" className="site-footer-inline-link">
            Support hosting &amp; data updates
          </Link>
          .
        </p>
      </div>
      <div className="site-footer-links">
        <nav aria-label="Legal and trust links">
          <ul className="site-footer-link-list">
            {legalLinks.map(({ href, label }) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Data tools">
          <ul className="site-footer-link-list site-footer-link-list-secondary">
            {toolLinks.map(({ href, label }) => (
              <li key={href}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  )
}
