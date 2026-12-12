import type { Metadata } from 'next'
import Link from 'next/link'
import { GrowthPageChrome } from '@/app/_components/seo/GrowthPageChrome'
import {
  APPLICATION_TYPE_PROFILES,
  buildOfficePath,
  OFFICE_APPLICATION_SLUGS,
  OFFICE_LOCATION_SLUGS,
  OFFICE_PROFILES,
} from '@/app/_components/seo/officeContent'
import {
  ESTAT_DATASET_ID,
  getSiteUrl,
  SITE_NAME,
} from '@/app/_components/seo/seoConfig'

const siteUrl = getSiteUrl()

export const metadata: Metadata = {
  title:
    '日本ビザ・永住権 審査期間予測（東京・大阪・名古屋・全国入管 e-Stat公式統計）',
  description:
    '出入国在留管理庁の公式e-Stat月次統計（0003449073）に基づき、東京・大阪・名古屋・横浜・福岡など全国11局＋全国の永住権・ビザ更新・在留資格変更の審査待ち期間予測、高度専門職ポイント計算、月次処理レポートを提供。',
  alternates: {
    canonical: '/ja',
    languages: {
      en: `${siteUrl}/`,
      ja: `${siteUrl}/ja`,
      'x-default': `${siteUrl}/`,
    },
  },
  openGraph: {
    title: '日本ビザ・永住権 審査期間予測 — Japan Visa Predictions',
    description:
      '公式e-Stat統計に基づく全国入管の永住許可・ビザ更新・在留資格変更の審査期間予測と高度専門職ポイント計算機。',
    url: `${siteUrl}/ja`,
    siteName: SITE_NAME,
    locale: 'ja_JP',
    type: 'website',
  },
}

const jaHubFaqs = [
  {
    question: 'この審査期間予測はどのデータに基づいていますか？',
    answer: `政府統計ポータルe-Statで毎月公表される出入国在留管理庁の「地方出入国在留管理局管内別 在留資格の取得等の受理及び処理人員」（統計表 ${ESTAT_DATASET_ID}）をもとに、滞留件数と月次処理件数から完了時期を算出しています。`,
  },
  {
    question:
      '東京入管と地方局では永住権の審査期間や許可率にどのくらい差がありますか？',
    answer:
      '2025年10月〜2026年9月の公式統計では、東京入管の永住許可率は45.1%・滞留比率は約25.9か月である一方、名古屋は約14.7か月（許可率65.2%）、高松は約12.7か月（許可率63.7%）、広島は許可率72.9%と大きな地域差があります。',
  },
  {
    question: '高度専門職（HSP）70点・80点の永住特例も確認できますか？',
    answer:
      'はい。日本語対応の高度専門職ポイント計算機で学術研究・専門技術・経営管理の3分野すべての配点とJ-Skip（特別高度人材）要件を即時試算し、そのまま管轄入管の永住審査期間予測へ移動できます。',
  },
]

export default function JapaneseHubPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: '日本ビザ・永住権 審査期間予測（日本語ハブ）',
        url: `${siteUrl}/ja`,
        inLanguage: 'ja',
        description:
          '出入国在留管理庁のe-Stat公式統計に基づく日本全国11局の永住権・ビザ更新・在留資格変更の審査期間予測および高度専門職ポイント計算機。',
      },
      {
        '@type': 'FAQPage',
        mainEntity: jaHubFaqs.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
    ],
  }

  return (
    <GrowthPageChrome locale="ja" alternateHref="/" alternateLabel="English">
      <script
        type="application/ld+json"
        data-testid="ja-hub-structured-data"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />

      <section className="workspace-panel forecast-hero growth-hero">
        <div className="forecast-panel-top">
          <p className="growth-eyebrow">
            公式e-Stat統計（{ESTAT_DATASET_ID}）・全国11入管＋全国合計対応
          </p>
          <h1>日本ビザ・永住権 審査期間予測</h1>
          <p className="growth-hero-lead">
            東京・大阪・名古屋・横浜・福岡・札幌など全国の地方出入国在留管理局における永住許可・在留期間更新・在留資格変更の審査待ち見込みを、出入国在留管理庁の月次統計から可視化します。
          </p>
        </div>

        <div className="growth-inline-actions">
          <Link
            href="/?location=tokyo&application_type=permanent_residence"
            className="forecast-submit growth-cta-link"
            data-testid="ja-hub-forecast-link"
          >
            ライブ審査期間予測を開く →
          </Link>
          <Link
            href="/ja/calculators/hsp-points"
            className="growth-secondary-btn"
            data-testid="ja-hub-hsp-link"
          >
            高度専門職ポイント計算機（70/80点） →
          </Link>
          <Link href="/reports/2026-09" className="growth-secondary-btn">
            2026年9月 手数料改定ラッシュ分析レポート →
          </Link>
        </div>
      </section>

      <section className="workspace-panel">
        <div className="growth-section-header">
          <h2>管轄入管・申請種別ごとの詳細予測ページ（全36ルート）</h2>
          <p className="growth-muted-copy">
            お住まいの地域を管轄する入管局と手続きの種類を選ぶと、最新の処理スピード・許可率・季節変動・2026年10月手数料改定の詳細を確認できます。
          </p>
        </div>

        <div
          className="growth-office-directory"
          data-testid="ja-office-directory"
        >
          {OFFICE_LOCATION_SLUGS.map((locSlug) => {
            const office = OFFICE_PROFILES[locSlug]
            return (
              <article key={locSlug} className="growth-directory-card">
                <div className="growth-directory-card-head">
                  <h3>{office.bureauTitleJa}</h3>
                  <span className="growth-badge">
                    永住許可率 {office.prApprovalRate12m.toFixed(1)}%
                  </span>
                </div>
                <p className="growth-directory-meta">
                  管轄：{office.prefecturesJa}
                </p>
                <div className="growth-directory-links">
                  {OFFICE_APPLICATION_SLUGS.map((appSlug) => {
                    const app = APPLICATION_TYPE_PROFILES[appSlug]
                    return (
                      <Link
                        key={appSlug}
                        href={buildOfficePath(locSlug, appSlug, 'ja')}
                      >
                        {app.shortLabelJa}
                      </Link>
                    )
                  })}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="workspace-panel seo-guide-panel">
        <div className="seo-faq" style={{ borderTop: 0, paddingTop: 0 }}>
          <h2>よくある質問（日本語ガイド）</h2>
          <div className="seo-faq-list">
            {jaHubFaqs.map((item) => (
              <details key={item.question} className="seo-faq-item" open>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </GrowthPageChrome>
  )
}
