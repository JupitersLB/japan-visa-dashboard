import { ESTAT_DATASET_ID, SEO_FAQ_ITEMS } from './seoConfig'

const regionalBureaus = [
  'Tokyo',
  'Yokohama',
  'Osaka',
  'Kobe',
  'Nagoya',
  'Fukuoka',
  'Sapporo',
  'Sendai',
  'Hiroshima',
  'Takamatsu',
  'Naha',
]

const airportBranches = [
  'Narita Airport',
  'Haneda Airport',
  'Chubu Airport',
  'Kansai Airport',
]

const visaCategories = [
  {
    name: 'Permanent Residence (PR)',
    detail:
      'Long-term backlog tracking for Tokyo, Osaka, Nagoya, and regional PR queues.',
  },
  {
    name: 'Extension of Period of Stay',
    detail:
      'Work, spouse, student, and family visa renewals across regional immigration bureaus.',
  },
  {
    name: 'Change of Status of Residence',
    detail:
      'Transitions between residence statuses filed inside Japan (such as student to work or spouse).',
  },
  {
    name: 'Acquisition of Status of Residence',
    detail:
      'In-Japan status acquisition filings, such as newborn children of foreign residents.',
  },
  {
    name: 'Re-entry & Activities Outside Scope',
    detail:
      'Re-entry permits and permission to engage in part-time or secondary work activities.',
  },
]

export function EditorialGuide() {
  return (
    <section
      className="seo-guide"
      aria-labelledby="seo-guide-heading"
      data-testid="seo-editorial-guide"
    >
      <div className="workspace-panel seo-guide-panel">
        <div className="seo-guide-grid">
          <article className="seo-guide-block">
            <h2 id="seo-guide-heading">
              How Japan Visa Predictions estimates processing times
            </h2>
            <p>
              Japan Visa Predictions turns official monthly filing and
              completion statistics published by the Immigration Services Agency
              of Japan on the e-Stat portal (series{' '}
              <code>{ESTAT_DATASET_ID}</code>) into clear backlog burn-down
              forecasts. When you pick a regional immigration office, visa
              application type, and submission month, the dashboard estimates
              the remaining queue ahead of that filing group and projects when
              it clears.
            </p>
            <p>
              Two complementary throughput paces are shown together: an{' '}
              <strong>average pace</strong> reflecting broader monthly
              processing history, and a <strong>weighted pace</strong> that
              responds faster to recent hiring, seasonal volume spikes, or
              slowdowns. Forecasts describe filing cohorts rather than
              guaranteed individual decisions, because screening times vary by
              case complexity and document requests.
            </p>
          </article>

          <article className="seo-guide-block">
            <h2>
              Supported regional immigration bureaus &amp; visa categories
            </h2>
            <p>
              Compare monthly intake, completions, and clearance outlooks across
              major regional immigration bureaus including{' '}
              {regionalBureaus.join(', ')}, airport branches (
              {airportBranches.join(', ')}), and nationwide totals.
            </p>
            <ul className="seo-category-list">
              {visaCategories.map((category) => (
                <li key={category.name}>
                  <h3>{category.name}</h3>
                  <p>{category.detail}</p>
                </li>
              ))}
            </ul>
            <p className="seo-guide-note">
              Looking for overseas Certificate of Eligibility (COE) waiting
              times? The monthly e-Stat backlog table used here tracks in-Japan
              residence procedures rather than overseas COE screening.
            </p>
          </article>
        </div>

        <div className="seo-faq" aria-labelledby="seo-faq-heading">
          <h2 id="seo-faq-heading">Frequently asked questions</h2>
          <div className="seo-faq-list">
            {SEO_FAQ_ITEMS.map((item) => (
              <details key={item.question} className="seo-faq-item">
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
