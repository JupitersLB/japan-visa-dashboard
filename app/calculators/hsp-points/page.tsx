import type { Metadata } from 'next'
import { HspPointsCalculator } from '@/app/_components/calculators/HspPointsCalculator'
import { GrowthPageChrome } from '@/app/_components/seo/GrowthPageChrome'
import { getSiteUrl, SITE_NAME } from '@/app/_components/seo/seoConfig'

const siteUrl = getSiteUrl()

export const metadata: Metadata = {
  title:
    'Japan HSP / Permanent Residence Points Calculator (70 & 80 Points + J-Skip)',
  description:
    'Free interactive Japan Highly Skilled Professional (HSP) points calculator across Academic Research, Specialized/Technical, and Business Management tracks. Check 1-year (80 pts), 3-year (70 pts), and J-Skip PR eligibility plus post-Oct 2026 ¥200,000 fee rules and live regional PR wait forecasts.',
  alternates: {
    canonical: '/calculators/hsp-points',
    languages: {
      en: `${siteUrl}/calculators/hsp-points`,
      ja: `${siteUrl}/ja/calculators/hsp-points`,
      'x-default': `${siteUrl}/calculators/hsp-points`,
    },
  },
  openGraph: {
    title: 'Japan HSP / Permanent Residence Points Calculator (70 / 80 Points)',
    description:
      'Calculate your official ISA Highly Skilled Professional points across all 3 tracks, verify J-Skip eligibility, and jump straight to your bureau’s live PR wait forecast.',
    url: `${siteUrl}/calculators/hsp-points`,
    siteName: SITE_NAME,
    locale: 'en_US',
    type: 'website',
  },
}

const hspFaqsEn = [
  {
    question:
      'Do I need an HSP visa first to apply for 1-year or 3-year Permanent Residence?',
    answer:
      'No. Under ISA rules, you do not need to physically hold an HSP residence card. If you hold a standard work visa (such as Engineer/Specialist in Humanities) and can prove you held 80+ points for the past 1 year (or 70+ points for the past 3 years) AND still meet the score on the application date, you may apply directly for fast-track Permanent Residence.',
  },
  {
    question:
      'Which salary number counts for HSP points — gross salary or taxable income?',
    answer:
      'ISA evaluates expected annual gross compensation (kyuyo shunyu / 給与収入) before taxes and deductions — not net take-home pay and not taxable income after deductions. Guaranteed fixed bonuses count, while uncertain discretionary bonuses or past overtime generally do not.',
  },
  {
    question: 'Does JLPT N2 stack with graduating from a Japanese university?',
    answer:
      'No. Under the official ISA points table, JLPT N2 (+10 points) cannot be combined with the Japanese university graduation bonus (+10 points). However, JLPT N1 (+15 points) DOES stack with the Japanese university graduation bonus for a combined +25 points.',
  },
  {
    question: 'How does J-Skip interact with Permanent Residence eligibility?',
    answer:
      'J-Skip (Special Highly Skilled Professional) bypasses the points table entirely for top earners: ¥20,000,000+ income with a Master’s+ degree or 10+ years experience (Academic/Technical), or ¥40,000,000+ income with 5+ years executive experience (Business Management). J-Skip holders qualify for Permanent Residence after 1 year.',
  },
]

export default function HspPointsCalculatorPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: 'Japan HSP / Permanent Residence Points Calculator',
        url: `${siteUrl}/calculators/hsp-points`,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any',
        inLanguage: 'en',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'JPY',
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: hspFaqsEn.map((item) => ({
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
      locale="en"
      alternateHref="/ja/calculators/hsp-points"
      alternateLabel="日本語"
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
            Official ISA Points Table · Academic · Technical · Business · J-Skip
          </p>
          <h1>Japan HSP &amp; Permanent Residence Points Calculator</h1>
          <p className="growth-hero-lead">
            Calculate your Highly Skilled Professional (高度専門職) score in
            seconds, verify 1-year (80+ pts), 3-year (70+ pts), and J-Skip PR
            fast-track eligibility, then check live processing wait times at
            your regional immigration bureau.
          </p>
        </div>
      </section>

      <HspPointsCalculator locale="en" />

      <section className="workspace-panel seo-guide-panel">
        <div className="seo-faq" style={{ borderTop: 0, paddingTop: 0 }}>
          <h2>HSP Points &amp; Fast-Track Permanent Residence FAQ</h2>
          <div className="seo-faq-list">
            {hspFaqsEn.map((item) => (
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
