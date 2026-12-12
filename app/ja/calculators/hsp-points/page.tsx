import type { Metadata } from 'next'
import { HspPointsCalculator } from '@/app/_components/calculators/HspPointsCalculator'
import { GrowthPageChrome } from '@/app/_components/seo/GrowthPageChrome'
import { getSiteUrl, SITE_NAME } from '@/app/_components/seo/seoConfig'

const siteUrl = getSiteUrl()

export const metadata: Metadata = {
  title:
    '高度専門職（HSP）ポイント計算機・永住権1年/3年特例＆J-Skip判定（日本語版）',
  description:
    '出入国在留管理庁の公式配点表に基づき、高度学術研究・高度専門技術・高度経営管理の3分野とJ-Skip（特別高度人材）を即時計算。70点（3年永住）・80点（1年永住）の判定後、2026年10月手数料20万円ルールと管轄入管の最新永住審査期間予測へ直接アクセス可能。',
  alternates: {
    canonical: '/ja/calculators/hsp-points',
    languages: {
      en: `${siteUrl}/calculators/hsp-points`,
      ja: `${siteUrl}/ja/calculators/hsp-points`,
      'x-default': `${siteUrl}/calculators/hsp-points`,
    },
  },
  openGraph: {
    title: '高度専門職ポイント計算機（70点・80点・J-Skip対応）',
    description:
      '学術研究・専門技術・経営管理の3分野を網羅した公式準拠の高度専門職ポイント計算ツール。',
    url: `${siteUrl}/ja/calculators/hsp-points`,
    siteName: SITE_NAME,
    locale: 'ja_JP',
    type: 'website',
  },
}

const hspFaqsJa = [
  {
    question:
      '高度専門職ビザを持っていなくても70点・80点で永住申請できますか？',
    answer:
      'はい。技術・人文知識・国際業務などの就労ビザをお持ちの方でも、申請1年前（80点以上）または3年前（70点以上）から継続して基準点を満たし、かつ申請時点でも条件を満たしていることを立証できれば、高度専門職ビザへ切り替えずに直接永住許可を申請できます。',
  },
  {
    question: '年収ポイントは手取り額ですか、額面（税込）ですか？',
    answer:
      '控除前の税込見込年収（給与収入）が基準です。雇用契約書や年収見込証明書に記載される基本給と確定賞与は算入されますが、支給が不確実な業績賞与や残業代は原則として含めません。',
  },
  {
    question: 'JLPT N2と日本の大学卒業ボーナスは両方加算できますか？',
    answer:
      'いいえ。公式配点ルール上、JLPT N2（+10点）は「日本の大学卒業」（+10点）と重複加算できません。一方で、JLPT N1（+15点）は日本の大学卒業（+10点）と併用でき、合計+25点となります。',
  },
  {
    question: 'J-Skip（特別高度人材制度）とポイント計算の違いは何ですか？',
    answer:
      'J-Skipは学歴・職歴と一定以上の高年収（学術・技術は年収2,000万円以上、経営管理は年収4,000万円以上）を満たす場合に、ポイント計算表を用いず1年で永住申請対象となる特別制度です。',
  },
]

export default function JapaneseHspPointsCalculatorPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: '高度専門職（HSP）ポイント計算機・永住権最短判定ツール',
        url: `${siteUrl}/ja/calculators/hsp-points`,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        inLanguage: 'ja',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'JPY',
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: hspFaqsJa.map((item) => ({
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
    <GrowthPageChrome
      locale="ja"
      alternateHref="/calculators/hsp-points"
      alternateLabel="English"
    >
      <script
        type="application/ld+json"
        data-testid="hsp-structured-data"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />

      <section className="workspace-panel forecast-hero growth-hero">
        <div className="forecast-panel-top">
          <p className="growth-eyebrow">
            出入国在留管理庁 公式配点表準拠 ・ 学術研究 / 専門技術 / 経営管理 /
            J-Skip
          </p>
          <h1>高度専門職（HSP）ポイント計算機</h1>
          <p className="growth-hero-lead">
            永住権の1年特例（80点以上）・3年特例（70点以上）およびJ-Skip該当可否をリアルタイムに判定し、そのままお住まいの管轄入管局の最新永住審査期間予測を確認できます。
          </p>
        </div>
      </section>

      <HspPointsCalculator locale="ja" />

      <section className="workspace-panel seo-guide-panel">
        <div className="seo-faq" style={{ borderTop: 0, paddingTop: 0 }}>
          <h2>高度専門職ポイント・永住申請に関するよくある質問</h2>
          <div className="seo-faq-list">
            {hspFaqsJa.map((item) => (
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
