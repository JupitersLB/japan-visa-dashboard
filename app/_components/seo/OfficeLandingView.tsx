import Link from 'next/link'
import { GrowthPageChrome } from './GrowthPageChrome'
import { OfficeBureauSnapshot } from './OfficeBureauSnapshot'
import {
  APPLICATION_TYPE_PROFILES,
  buildOfficeFaqs,
  buildOfficePath,
  buildOfficeStructuredData,
  OFFICE_APPLICATION_SLUGS,
  OFFICE_LOCATION_SLUGS,
  OFFICE_PROFILES,
  type ApplicationTypeProfile,
  type OfficeProfile,
  type SupportedLocale,
} from './officeContent'

type OfficeLandingViewProps = {
  office: OfficeProfile
  appType: ApplicationTypeProfile
  locale: SupportedLocale
}

export function OfficeLandingView({
  office,
  appType,
  locale,
}: OfficeLandingViewProps) {
  const isJa = locale === 'ja'
  const faqs = buildOfficeFaqs(office, appType, locale)
  const structuredData = buildOfficeStructuredData(office, appType, locale)
  const serializedJsonLd = JSON.stringify(structuredData).replace(
    /</g,
    '\\u003c'
  )

  const alternateLocale: SupportedLocale = isJa ? 'en' : 'ja'
  const alternateHref = buildOfficePath(
    office.slug,
    appType.slug,
    alternateLocale
  )
  const alternateLabel = isJa ? 'English' : '日本語'

  const approvalFallback =
    appType.slug === 'permanent-residence'
      ? `${office.prApprovalRate12m.toFixed(1)}%`
      : appType.slug === 'visa-extension'
        ? '99.8%'
        : '99.2%'

  const backlogFallback =
    appType.slug === 'permanent-residence'
      ? office.prBacklogRatioHint
      : isJa
        ? '約1〜2か月（弾力型）'
        : '~1–2 months (elastic)'

  const siblingOffices = OFFICE_LOCATION_SLUGS.filter(
    (slug) => slug !== office.slug
  )
  const otherAppTypes = OFFICE_APPLICATION_SLUGS.filter(
    (slug) => slug !== appType.slug
  )

  const hspHref = isJa
    ? '/ja/calculators/hsp-points'
    : '/calculators/hsp-points'

  return (
    <GrowthPageChrome
      locale={locale}
      alternateHref={alternateHref}
      alternateLabel={alternateLabel}
    >
      <script
        type="application/ld+json"
        data-testid="office-structured-data"
        dangerouslySetInnerHTML={{ __html: serializedJsonLd }}
      />

      <nav
        className="growth-breadcrumbs"
        aria-label={isJa ? 'パンくずリスト' : 'Breadcrumb'}
      >
        <Link href={isJa ? '/ja' : '/'}>{isJa ? '日本語ホーム' : 'Home'}</Link>
        <span aria-hidden="true">/</span>
        <span>{isJa ? office.bureauTitleJa : office.bureauTitleEn}</span>
        <span aria-hidden="true">/</span>
        <span aria-current="page">
          {isJa ? appType.titleJa : appType.titleEn}
        </span>
      </nav>

      <section className="workspace-panel forecast-hero growth-hero">
        <div className="forecast-panel-top">
          <p className="growth-eyebrow">
            {isJa
              ? `${office.bureauTitleJa} ・ 公式e-Stat統計（0003449073）`
              : `${office.bureauTitleEn} · Official e-Stat 0003449073`}
          </p>
          <h1>
            {isJa
              ? `${office.nameJa}の${appType.titleJa} 審査期間・待ち時間予測`
              : `${office.nameEn} ${appType.titleEn} Processing Time`}
          </h1>
          <p className="growth-hero-lead">
            {isJa ? appType.summaryJa : appType.summaryEn}{' '}
            {isJa
              ? `管轄エリア：${office.prefecturesJa}。`
              : `Jurisdiction: ${office.prefecturesEn}.`}
          </p>
        </div>

        <div className="growth-chip-row">
          <span className="growth-chip">
            {isJa
              ? `永住許可率(12か月): ${office.prApprovalRate12m.toFixed(1)}%`
              : `12m PR Approval: ${office.prApprovalRate12m.toFixed(1)}%`}
          </span>
          <span className="growth-chip">
            {isJa
              ? `審査種別: ${appType.shortLabelJa}`
              : `Category: ${appType.shortLabelEn}`}
          </span>
          <span className="growth-chip">
            {isJa
              ? '2026年10月手数料改定対応'
              : 'Updated for Oct 2026 Fee Rules'}
          </span>
        </div>
      </section>

      <OfficeBureauSnapshot
        location={office.apiLocation}
        applicationType={appType.apiValue}
        officeName={isJa ? office.nameJa : office.nameEn}
        applicationLabel={isJa ? appType.shortLabelJa : appType.shortLabelEn}
        fallbackBacklogHint={backlogFallback}
        fallbackApprovalRate={approvalFallback}
        locale={locale}
      />

      <section className="workspace-panel growth-editorial-grid">
        <article className="growth-card">
          <h2>
            {isJa
              ? `${office.nameJa}の滞留プロファイルと許可率動向`
              : `${office.nameEn} Queue Profile & Approval Context`}
          </h2>
          <p>{isJa ? office.prContextJa : office.prContextEn}</p>
          <p>{isJa ? appType.approvalContextJa : appType.approvalContextEn}</p>
          {office.hierarchyNoteEn && office.hierarchyNoteJa && (
            <p className="growth-callout">
              {isJa ? office.hierarchyNoteJa : office.hierarchyNoteEn}
            </p>
          )}
        </article>

        <article className="growth-card">
          <h2>
            {isJa
              ? '季節変動・審査の弾力性と処理ペース'
              : 'Seasonal Pressure & Queue Behavior'}
          </h2>
          <p>{isJa ? office.seasonalPatternJa : office.seasonalPatternEn}</p>
          <p>{isJa ? appType.queueBehaviorJa : appType.queueBehaviorEn}</p>
        </article>

        <article className="growth-card">
          <h2>
            {isJa
              ? '2026年10月手数料改定と申請時の重要ルール'
              : 'October 2026 Fee Rules & Filing Safeguards'}
          </h2>
          <p>{isJa ? appType.feeRuleJa : appType.feeRuleEn}</p>
          <p>{isJa ? office.localTipJa : office.localTipEn}</p>
        </article>

        <article className="growth-card">
          <h2>
            {isJa
              ? '関連ツール・公式統計レポート'
              : 'Related Planning Tools & Monthly Reports'}
          </h2>
          <p>
            {isJa
              ? '高度専門職ポイント（70点・80点）による永住権の最短申請年数を試算したり、2026年9月の手数料改定前ラッシュを含む全国月次レポートを確認できます。'
              : 'Check whether you qualify for 1-year or 3-year fast-track Permanent Residence via the official HSP points table, or read our monthly nationwide processing report.'}
          </p>
          <div className="growth-inline-actions">
            <Link href={hspHref} className="growth-secondary-btn">
              {isJa
                ? '高度専門職ポイント計算機 →'
                : 'Open HSP Points Calculator →'}
            </Link>
            <Link href="/reports/2026-09" className="growth-secondary-btn">
              {isJa
                ? '2026年9月 全国処理レポート →'
                : 'Read Sep 2026 Surge Report →'}
            </Link>
          </div>
        </article>
      </section>

      <section className="workspace-panel seo-guide-panel">
        <div className="seo-faq" style={{ borderTop: 0, paddingTop: 0 }}>
          <h2>
            {isJa
              ? `${office.nameJa}（${appType.shortLabelJa}）に関するよくある質問`
              : `${office.nameEn} ${appType.shortLabelEn} Frequently Asked Questions`}
          </h2>
          <div className="seo-faq-list">
            {faqs.map((item) => (
              <details key={item.question} className="seo-faq-item" open>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="workspace-panel growth-crosslinks">
        <div>
          <h2>
            {isJa
              ? `${office.nameJa}のその他の申請種別`
              : `Other Visa Categories at ${office.nameEn}`}
          </h2>
          <ul className="growth-link-grid">
            {otherAppTypes.map((slug) => {
              const target = APPLICATION_TYPE_PROFILES[slug]
              return (
                <li key={slug}>
                  <Link href={buildOfficePath(office.slug, slug, locale)}>
                    {isJa
                      ? `${office.nameJa}・${target.titleJa}`
                      : `${office.nameEn} ${target.titleEn}`}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>

        <div>
          <h2>
            {isJa
              ? `全国の他局と比較（${appType.shortLabelJa}）`
              : `Compare ${appType.shortLabelEn} Across Other Regional Bureaus`}
          </h2>
          <ul className="growth-link-grid">
            {siblingOffices.map((slug) => {
              const target = OFFICE_PROFILES[slug]
              return (
                <li key={slug}>
                  <Link href={buildOfficePath(slug, appType.slug, locale)}>
                    {isJa
                      ? `${target.nameJa}（永住許可率 ${target.prApprovalRate12m.toFixed(1)}%）`
                      : `${target.nameEn} (${target.prApprovalRate12m.toFixed(1)}% PR approval)`}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>
    </GrowthPageChrome>
  )
}
