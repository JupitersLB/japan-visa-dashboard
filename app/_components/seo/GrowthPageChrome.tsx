import Link from 'next/link'
import type { ReactNode } from 'react'
import type { SupportedLocale } from './officeContent'

type GrowthPageChromeProps = {
  locale?: SupportedLocale
  alternateHref?: string
  alternateLabel?: string
  children: ReactNode
}

export function GrowthPageChrome({
  locale = 'en',
  alternateHref,
  alternateLabel,
  children,
}: GrowthPageChromeProps) {
  const isJa = locale === 'ja'

  return (
    <main className="forecast-shell" lang={isJa ? 'ja' : 'en'}>
      <div className="forecast-container">
        <header className="site-masthead growth-masthead">
          <Link href={isJa ? '/ja' : '/'} className="site-brand">
            <span className="site-brand-mark" aria-hidden="true" />
            <span>
              {isJa
                ? 'Japan Visa Predictions（日本語）'
                : 'Japan Visa Predictions'}
            </span>
          </Link>
          <nav
            className="growth-nav"
            aria-label={isJa ? '主要ナビゲーション' : 'Primary navigation'}
          >
            <Link href="/" className="growth-nav-link">
              {isJa ? 'ライブ予測' : 'Forecast'}
            </Link>
            <Link
              href={
                isJa ? '/ja/calculators/hsp-points' : '/calculators/hsp-points'
              }
              className="growth-nav-link"
            >
              {isJa ? '高度専門職ポイント計算' : 'HSP Calculator'}
            </Link>
            <Link href="/reports" className="growth-nav-link">
              {isJa ? '月次レポート' : 'Monthly Reports'}
            </Link>
            <Link
              href={
                isJa
                  ? '/ja/offices/tokyo/permanent-residence'
                  : '/offices/tokyo/permanent-residence'
              }
              className="growth-nav-link"
            >
              {isJa ? '管轄局別ガイド' : 'Regional Offices'}
            </Link>
            {alternateHref && alternateLabel && (
              <Link href={alternateHref} className="growth-lang-pill">
                {alternateLabel}
              </Link>
            )}
          </nav>
        </header>

        <div className="growth-page-stack">{children}</div>

        <footer className="workspace-footer growth-footer">
          <span>
            {isJa
              ? '出典：出入国在留管理庁 e-Stat（統計表 0003449073）。本サイトは政府機関ではなく、法的助言を提供するものではありません。'
              : 'Source: Immigration Services Agency of Japan via e-Stat (0003449073). Independent statistical tool; not affiliated with ISA and not legal advice.'}
          </span>
          <div className="growth-footer-links">
            <Link href="/">{isJa ? '英語トップ' : 'Home'}</Link>
            <Link href="/ja">{isJa ? '日本語ハブ' : '日本語'}</Link>
            <Link href="/rankings" prefetch={false}>
              {isJa ? '局別ランキング' : 'Rankings'}
            </Link>
            <Link href="/approval-rates" prefetch={false}>
              {isJa ? '許可率' : 'Approval Rates'}
            </Link>
            <Link href="/coe" prefetch={false}>
              COE
            </Link>
            <Link href="/calculators/hsp-points">
              {isJa ? 'HSP計算機(EN)' : 'HSP Calculator'}
            </Link>
            <Link href="/calculators/when-to-apply" prefetch={false}>
              {isJa ? '申請時期逆算' : 'When to Apply'}
            </Link>
            <Link href="/reports">{isJa ? '月次レポート' : 'Reports'}</Link>
            <Link href="/about" prefetch={false}>
              {isJa ? 'サイトについて' : 'About'}
            </Link>
            <Link href="/methodology" prefetch={false}>
              {isJa ? '予測手法' : 'Methodology'}
            </Link>
            <Link href="/privacy" prefetch={false}>
              {isJa ? 'プライバシー' : 'Privacy'}
            </Link>
            <Link href="/terms" prefetch={false}>
              {isJa ? '利用規約' : 'Terms'}
            </Link>
            <Link href="/contact" prefetch={false}>
              {isJa ? 'お問い合わせ' : 'Contact'}
            </Link>
          </div>
        </footer>
      </div>
    </main>
  )
}
