'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

export const PRIMARY_NAV_ITEMS = [
  { href: '/', label: 'Forecast' },
  { href: '/rankings', label: 'Rankings' },
  { href: '/approval-rates', label: 'Approval Rates' },
  { href: '/calculators/hsp-points', label: 'HSP Points' },
  { href: '/calculators/when-to-apply', label: 'When to Apply' },
  { href: '/coe', label: 'COE' },
  { href: '/reports', label: 'Reports' },
  { href: '/ja', label: '日本語' },
] as const

function isActivePath(pathname: string | null, href: string) {
  if (!pathname) return false
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function SiteNav() {
  const pathname = usePathname()

  return (
    <nav
      className="site-nav"
      aria-label="Primary navigation"
      data-testid="site-nav"
    >
      <ul className="site-nav-list">
        {PRIMARY_NAV_ITEMS.map(({ href, label }) => {
          const active = isActivePath(pathname, href)
          return (
            <li key={href}>
              <Link
                href={href}
                prefetch={false}
                className="site-nav-link"
                aria-current={active ? 'page' : undefined}
                data-active={active ? 'true' : 'false'}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function SiteSubpageHeader({ actions }: { actions?: ReactNode }) {
  return (
    <header className="site-masthead site-masthead-with-nav">
      <Link href="/" className="site-brand site-brand-link">
        <span className="site-brand-mark" aria-hidden="true" />
        Japan Visa Predictions
      </Link>
      <SiteNav />
      {actions}
    </header>
  )
}
