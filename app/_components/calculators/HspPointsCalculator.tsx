'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  calculateHspScore,
  DEFAULT_HSP_INPUT,
  type AgeBracket,
  type EducationLevel,
  type ExecutiveRole,
  type ExperienceTier,
  type HspCalculatorInput,
  type HspTrack,
  type JapaneseLicenseCount,
  type JapaneseProficiency,
  type ResearchCount,
} from './hspScoring'
import {
  buildOfficePath,
  OFFICE_LOCATION_SLUGS,
  OFFICE_PROFILES,
  type OfficeLocationSlug,
  type SupportedLocale,
} from '@/app/_components/seo/officeContent'

type HspPointsCalculatorProps = {
  locale: SupportedLocale
}

const bureauSelectSlugs = OFFICE_LOCATION_SLUGS.filter(
  (slug) => slug !== 'total'
)

export function HspPointsCalculator({ locale }: HspPointsCalculatorProps) {
  const isJa = locale === 'ja'
  const [input, setInput] = useState<HspCalculatorInput>(DEFAULT_HSP_INPUT)
  const [selectedBureau, setSelectedBureau] =
    useState<OfficeLocationSlug>('tokyo')

  const result = useMemo(() => calculateHspScore(input), [input])

  const updateField = <K extends keyof HspCalculatorInput>(
    key: K,
    value: HspCalculatorInput[K]
  ) => {
    setInput((prev) => ({ ...prev, [key]: value }))
  }

  const forecastHref = `/?location=${encodeURIComponent(selectedBureau)}&application_type=permanent_residence`
  const bureauGuideHref = buildOfficePath(
    selectedBureau,
    'permanent-residence',
    locale
  )
  const bureauProfile = OFFICE_PROFILES[selectedBureau]

  const isGraduateDegree =
    input.education === 'doctorate' ||
    input.education === 'master' ||
    input.education === 'mba_mot'

  const statusTone =
    result.eligibilityTier === 'pr_1_year'
      ? 'favorable'
      : result.eligibilityTier === 'pr_3_year'
        ? 'neutral'
        : 'unfavorable'

  const eligibilityHeadline = (() => {
    if (result.jSkipEligible && result.totalPoints < 80) {
      return isJa
        ? 'J-Skip該当：1年で永住申請可能'
        : 'J-Skip Eligible — PR after 1 year'
    }
    if (result.eligibilityTier === 'pr_1_year') {
      return isJa
        ? '80点以上達成：最短1年で永住申請可能'
        : '80+ Points — PR Eligible After 1 Year'
    }
    if (result.eligibilityTier === 'pr_3_year') {
      return isJa
        ? `70〜79点：最短3年で永住申請可能（80点まであと${result.pointsNeededFor80}点）`
        : `70–79 Points — PR Eligible After 3 Years (${result.pointsNeededFor80} pts to 80)`
    }
    return isJa
      ? `70点未満：70点到達まであと${result.pointsNeededFor70}点`
      : `Under 70 Points — ${result.pointsNeededFor70} More Points Needed for 70`
  })()

  return (
    <div className="hsp-layout" data-testid="hsp-calculator">
      <section className="workspace-panel hsp-form-panel">
        <div className="growth-section-header">
          <h2>
            {isJa
              ? '1. 活動類型（トラック）を選択'
              : '1. Select Official ISA HSP Track'}
          </h2>
          <p className="growth-muted-copy">
            {isJa
              ? '出入国在留管理庁の公式ポイント計算表（高度専門職1号イ・ロ・ハ）に準拠しています。'
              : 'Matches the official Immigration Services Agency of Japan HSP points table across all three categories.'}
          </p>
        </div>

        <div
          className="hsp-track-tabs"
          role="radiogroup"
          aria-label={isJa ? '高度専門職の活動類型' : 'HSP Activity Track'}
        >
          {(
            [
              {
                id: 'academic',
                en: 'Academic Research',
                ja: '高度学術研究（1号イ）',
              },
              {
                id: 'technical',
                en: 'Specialized / Technical',
                ja: '高度専門・技術（1号ロ）',
              },
              {
                id: 'business',
                en: 'Business Management',
                ja: '高度経営・管理（1号ハ）',
              },
            ] as const
          ).map((track) => (
            <button
              key={track.id}
              type="button"
              role="radio"
              aria-checked={input.track === track.id}
              data-testid={`hsp-track-${track.id}`}
              className={`hsp-track-btn${input.track === track.id ? ' is-active' : ''}`}
              onClick={() => updateField('track', track.id as HspTrack)}
            >
              {isJa ? track.ja : track.en}
            </button>
          ))}
        </div>

        <div className="hsp-field-grid">
          <div className="forecast-field">
            <label htmlFor="hsp-education">
              {isJa ? '最終学歴' : 'Academic Background'}
            </label>
            <select
              id="hsp-education"
              data-testid="hsp-education"
              className="growth-select"
              value={input.education}
              onChange={(e) =>
                updateField('education', e.target.value as EducationLevel)
              }
            >
              <option value="doctorate">
                {isJa
                  ? `博士号（${input.track === 'business' ? '20点' : '30点'}）`
                  : `Doctorate / PhD (${input.track === 'business' ? '20 pts' : '30 pts'})`}
              </option>
              <option value="master">
                {isJa ? '修士号（20点）' : "Master's Degree (20 pts)"}
              </option>
              <option value="mba_mot">
                {isJa
                  ? `経営管理専門職学位 MBA / MOT（${input.track === 'business' ? '25点' : '20点'}）`
                  : `MBA / MOT Professional Degree (${input.track === 'business' ? '25 pts' : '20 pts'})`}
              </option>
              <option value="bachelor">
                {isJa ? '大学卒業・学士（10点）' : "Bachelor's Degree (10 pts)"}
              </option>
              <option value="other">
                {isJa
                  ? 'その他・大学卒業未満（0点）'
                  : 'Other / Below Bachelor (0 pts)'}
              </option>
            </select>
          </div>

          <div className="forecast-field">
            <label htmlFor="hsp-experience">
              {isJa
                ? '職歴（関連分野の実務経験年数）'
                : 'Relevant Career Experience'}
            </label>
            <select
              id="hsp-experience"
              data-testid="hsp-experience"
              className="growth-select"
              value={input.experience}
              onChange={(e) =>
                updateField('experience', e.target.value as ExperienceTier)
              }
            >
              <option value="lt3">
                {isJa ? '3年未満（0点）' : 'Under 3 years (0 pts)'}
              </option>
              <option value="3_4">
                {isJa
                  ? `3年以上〜5年未満（${input.track === 'business' ? '10点' : '5点'}）`
                  : `3–4 years (${input.track === 'business' ? '10 pts' : '5 pts'})`}
              </option>
              <option value="5_6">
                {isJa
                  ? `5年以上〜7年未満（${input.track === 'business' ? '15点' : '10点'}）`
                  : `5–6 years (${input.track === 'business' ? '15 pts' : '10 pts'})`}
              </option>
              <option value="7_9">
                {isJa
                  ? `7年以上〜10年未満（${input.track === 'business' ? '20点' : '15点'}）`
                  : `7–9 years (${input.track === 'business' ? '20 pts' : '15 pts'})`}
              </option>
              <option value="10_plus">
                {isJa
                  ? `10年以上（${input.track === 'business' ? '25点' : input.track === 'technical' ? '20点' : '15点'}）`
                  : `10+ years (${input.track === 'business' ? '25 pts' : input.track === 'technical' ? '20 pts' : '15 pts'})`}
              </option>
            </select>
          </div>

          <div className="forecast-field">
            <label htmlFor="hsp-salary">
              {isJa
                ? '見込年収・税込総支給額（万円）'
                : 'Annual Gross Salary (万円 / 10k JPY)'}
            </label>
            <input
              id="hsp-salary"
              data-testid="hsp-salary"
              type="number"
              min={0}
              max={10000}
              step={50}
              className="growth-input"
              value={input.salaryManYen}
              onChange={(e) =>
                updateField('salaryManYen', Number(e.target.value) || 0)
              }
            />
            <span className="hsp-field-hint">
              {isJa
                ? `現在値：¥${(input.salaryManYen * 10000).toLocaleString()}（源泉徴収前の給与収入・確定賞与含む、手取りではありません）`
                : `¥${(input.salaryManYen * 10000).toLocaleString()}/yr gross pre-tax (kyuyo shunyu / 給与収入 — NOT net take-home or taxable income after deductions).`}
            </span>
          </div>

          <div className="forecast-field">
            <label htmlFor="hsp-age">
              {isJa ? '申請時点の年齢' : 'Age at Application'}
            </label>
            <select
              id="hsp-age"
              data-testid="hsp-age"
              className="growth-select"
              value={input.ageBracket}
              disabled={input.track === 'business'}
              onChange={(e) =>
                updateField('ageBracket', e.target.value as AgeBracket)
              }
            >
              <option value="under30">
                {isJa ? '30歳未満（15点）' : 'Under 30 (15 pts)'}
              </option>
              <option value="30_34">
                {isJa ? '30〜34歳（10点）' : '30–34 years old (10 pts)'}
              </option>
              <option value="35_39">
                {isJa ? '35〜39歳（5点）' : '35–39 years old (5 pts)'}
              </option>
              <option value="40_plus">
                {isJa ? '40歳以上（0点）' : '40 or older (0 pts)'}
              </option>
            </select>
            {input.track === 'business' && (
              <span className="hsp-field-hint">
                {isJa
                  ? '経営・管理トラックでは年齢ポイント・年齢別年収区分は適用されません。'
                  : 'Age points and age-tiered salary brackets do not apply to Business Management.'}
              </span>
            )}
          </div>

          <div className="forecast-field">
            <label htmlFor="hsp-japanese">
              {isJa
                ? '日本語能力（JLPT / BJT）'
                : 'Japanese Language Proficiency'}
            </label>
            <select
              id="hsp-japanese"
              data-testid="hsp-japanese"
              className="growth-select"
              value={input.japaneseProficiency}
              onChange={(e) =>
                updateField(
                  'japaneseProficiency',
                  e.target.value as JapaneseProficiency
                )
              }
            >
              <option value="none">
                {isJa ? 'なし / N3以下（0点）' : 'None / Below N2 (0 pts)'}
              </option>
              <option value="n2">
                {isJa
                  ? 'JLPT N2 / BJT 400点以上（10点）'
                  : 'JLPT N2 or BJT 400+ (10 pts)'}
              </option>
              <option value="n1">
                {isJa
                  ? 'JLPT N1 / BJT 480点以上 / 海外大学日本語専攻（15点）'
                  : 'JLPT N1, BJT 480+, or Japanese major degree (15 pts)'}
              </option>
            </select>
          </div>

          {input.track !== 'business' ? (
            <div className="forecast-field">
              <label htmlFor="hsp-research">
                {isJa
                  ? '研究実績（特許・査読論文3本以上・公的研究費など）'
                  : 'Research Achievements (Patents, 3+ Papers, Grants)'}
              </label>
              <select
                id="hsp-research"
                data-testid="hsp-research"
                className="growth-select"
                value={input.researchCount}
                onChange={(e) =>
                  updateField('researchCount', e.target.value as ResearchCount)
                }
              >
                <option value="0">
                  {isJa ? 'なし（0点）' : 'None (0 pts)'}
                </option>
                <option value="1">
                  {isJa
                    ? `1項目該当（${input.track === 'academic' ? '20点' : '15点'}）`
                    : `1 qualifying item (${input.track === 'academic' ? '20 pts' : '15 pts'})`}
                </option>
                <option value="2_plus">
                  {isJa
                    ? `2項目以上該当（${input.track === 'academic' ? '25点' : '15点'}）`
                    : `2+ qualifying items (${input.track === 'academic' ? '25 pts' : '15 pts'})`}
                </option>
              </select>
            </div>
          ) : (
            <div className="forecast-field">
              <label htmlFor="hsp-executive">
                {isJa ? '役職（経営・管理）' : 'Executive Position'}
              </label>
              <select
                id="hsp-executive"
                data-testid="hsp-executive"
                className="growth-select"
                value={input.executiveRole}
                onChange={(e) =>
                  updateField('executiveRole', e.target.value as ExecutiveRole)
                }
              >
                <option value="none">
                  {isJa ? '該当なし（0点）' : 'Other manager / none (0 pts)'}
                </option>
                <option value="director">
                  {isJa
                    ? '取締役・執行役（5点）'
                    : 'Director / Executive Officer (5 pts)'}
                </option>
                <option value="representative">
                  {isJa
                    ? '代表取締役・代表執行役（10点）'
                    : 'Representative Director / CEO (10 pts)'}
                </option>
              </select>
            </div>
          )}

          {input.track === 'technical' && (
            <div className="forecast-field">
              <label htmlFor="hsp-jp-licenses">
                {isJa
                  ? '日本の国家資格（業務関連）'
                  : 'Japanese National Licenses (Work-Related)'}
              </label>
              <select
                id="hsp-jp-licenses"
                data-testid="hsp-jp-licenses"
                className="growth-select"
                value={input.japaneseLicenses}
                onChange={(e) =>
                  updateField(
                    'japaneseLicenses',
                    e.target.value as JapaneseLicenseCount
                  )
                }
              >
                <option value="0">
                  {isJa ? 'なし（0点）' : 'None (0 pts)'}
                </option>
                <option value="1">
                  {isJa ? '1件保有（5点）' : '1 national license (5 pts)'}
                </option>
                <option value="2_plus">
                  {isJa
                    ? '2件以上保有（10点）'
                    : '2+ national licenses (10 pts)'}
                </option>
              </select>
            </div>
          )}
        </div>

        <fieldset className="hsp-bonus-group">
          <legend>
            {isJa
              ? '2. 特別加算項目（ボーナスポイント）'
              : '2. Special Bonus Points'}
          </legend>

          <label className="hsp-checkbox">
            <input
              type="checkbox"
              data-testid="hsp-bonus-japan-uni"
              checked={input.graduatedJapanUniversity}
              onChange={(e) =>
                updateField('graduatedJapanUniversity', e.target.checked)
              }
            />
            <span>
              {isJa
                ? '日本の大学・大学院を卒業・修了（+10点）'
                : 'Graduated from a Japanese university / graduate school (+10 pts)'}
            </span>
          </label>

          <label className="hsp-checkbox">
            <input
              type="checkbox"
              data-testid="hsp-bonus-top-uni"
              checked={input.graduatedTopUniversity}
              onChange={(e) =>
                updateField('graduatedTopUniversity', e.target.checked)
              }
            />
            <span>
              {isJa
                ? '法務大臣告示のトップ大学（世界ランク300位以内・スーパーグローバル大学・J-Find対象等）を卒業（+10点）'
                : 'Graduated from an ISA-designated Top Global University (QS/THE/ARWU Top 300 / J-Find list) (+10 pts)'}
            </span>
          </label>

          <label className="hsp-checkbox">
            <input
              type="checkbox"
              data-testid="hsp-bonus-dual-degree"
              disabled={!isGraduateDegree}
              checked={input.hasDualDegree && isGraduateDegree}
              onChange={(e) => updateField('hasDualDegree', e.target.checked)}
            />
            <span>
              {isJa
                ? '複数分野の博士・修士・専門職学位を保有（+5点）'
                : 'Multiple graduate degrees (PhD / Master / MBA) in different fields (+5 pts)'}
            </span>
          </label>

          <label className="hsp-checkbox">
            <input
              type="checkbox"
              data-testid="hsp-bonus-innovation"
              checked={input.innovationOrgBonus}
              onChange={(e) =>
                updateField('innovationOrgBonus', e.target.checked)
              }
            />
            <span>
              {isJa
                ? 'イノベーション促進支援措置を受ける機関に所属（+10点）'
                : 'Employed by an organization receiving government innovation support (+10 pts)'}
            </span>
          </label>

          <label className="hsp-checkbox">
            <input
              type="checkbox"
              data-testid="hsp-bonus-sme"
              checked={input.smeRdBonus}
              onChange={(e) => updateField('smeRdBonus', e.target.checked)}
            />
            <span>
              {isJa
                ? '試験研究費比率3%超の中小企業またはイノベーション中小企業に勤務（+5点）'
                : 'SME with R&D expenditure ≥ 3% of revenue or innovation SME bonus (+5 pts)'}
            </span>
          </label>

          {input.track === 'technical' && (
            <label className="hsp-checkbox">
              <input
                type="checkbox"
                data-testid="hsp-bonus-foreign-cert"
                checked={input.hasForeignQualification}
                onChange={(e) =>
                  updateField('hasForeignQualification', e.target.checked)
                }
              />
              <span>
                {isJa
                  ? '法務大臣告示の外国の業務関連資格・IT資格を保有（+5点）'
                  : 'Designated foreign work-related qualification or IT certification (+5 pts)'}
              </span>
            </label>
          )}

          {input.track === 'business' && (
            <label className="hsp-checkbox">
              <input
                type="checkbox"
                data-testid="hsp-bonus-investment"
                checked={input.investment100mBonus}
                onChange={(e) =>
                  updateField('investment100mBonus', e.target.checked)
                }
              />
              <span>
                {isJa
                  ? '事業に1億円以上の投資を実施（+5点）'
                  : 'Invested ¥100,000,000+ in the Japanese business (+5 pts)'}
              </span>
            </label>
          )}

          <label className="hsp-checkbox">
            <input
              type="checkbox"
              data-testid="hsp-bonus-growth"
              checked={input.growthFieldBonus}
              onChange={(e) =>
                updateField('growthFieldBonus', e.target.checked)
              }
            />
            <span>
              {isJa
                ? '成長分野・地方自治体支援対象プロジェクトに従事（+10点）'
                : 'Cutting-edge growth field / designated local-government support project (+10 pts)'}
            </span>
          </label>

          <label className="hsp-checkbox">
            <input
              type="checkbox"
              data-testid="hsp-bonus-jica"
              checked={input.jicaTrainingBonus}
              onChange={(e) =>
                updateField('jicaTrainingBonus', e.target.checked)
              }
            />
            <span>
              {isJa
                ? 'JICA等の法務大臣告示研修を修了（+5点・日本の大学卒業とは重複不可）'
                : 'Completed designated JICA/government training (+5 pts; does not stack with Japan university bonus)'}
            </span>
          </label>
        </fieldset>

        {result.n2SupersededByJapanUniversity && (
          <p className="growth-callout" data-testid="hsp-n2-rule-note">
            {isJa
              ? '注記：公式ルールにより、JLPT N2（+10点）と「日本の大学卒業」（+10点）は重複加算できません（N1の+15点は重複加算可能です）。'
              : 'ISA Rule Applied: JLPT N2 (+10 pts) cannot be stacked with the Japanese University graduation bonus (+10 pts). Only JLPT N1 (+15 pts) stacks with a Japan university degree.'}
          </p>
        )}

        {result.belowTechnicalSalaryFloor && (
          <p className="source-warning" data-testid="hsp-salary-floor-warning">
            {isJa
              ? '注意：高度専門・技術（1号ロ）はポイント合計に関わらず、年収300万円以上が必須要件です。'
              : 'Warning: Specialized / Technical HSP requires at least ¥3,000,000 annual gross salary regardless of total points.'}
          </p>
        )}
      </section>

      <aside className="workspace-panel hsp-summary-panel">
        <p className="growth-eyebrow">
          {isJa ? '試算結果（ライブ計算）' : 'Live Score Summary'}
        </p>

        <div className="hsp-score-hero">
          <div className="hsp-score-number" data-testid="hsp-total-score">
            {result.totalPoints}
          </div>
          <div className="hsp-score-unit">{isJa ? 'ポイント' : 'points'}</div>
        </div>

        <div
          className="hsp-eligibility-badge"
          data-tone={statusTone}
          data-testid="hsp-eligibility-badge"
        >
          {eligibilityHeadline}
        </div>

        <div
          className="hsp-jskip-box"
          data-eligible={result.jSkipEligible ? 'true' : 'false'}
          data-testid="hsp-jskip-badge"
        >
          <strong>
            {isJa ? 'J-Skip（特別高度人材）判定：' : 'J-Skip Eligibility: '}
            {result.jSkipEligible
              ? isJa
                ? '該当'
                : 'Eligible'
              : isJa
                ? '非該当'
                : 'Not met'}
          </strong>
          <p>{isJa ? result.jSkipReasonJa : result.jSkipReasonEn}</p>
        </div>

        <dl className="hsp-breakdown-list">
          <div>
            <dt>{isJa ? '学歴（＋複数学位）' : 'Education (+ Dual)'}</dt>
            <dd>{result.breakdown.education + result.breakdown.dualDegree}</dd>
          </div>
          <div>
            <dt>{isJa ? '職歴' : 'Career Experience'}</dt>
            <dd>{result.breakdown.experience}</dd>
          </div>
          <div>
            <dt>{isJa ? '年収' : 'Annual Gross Salary'}</dt>
            <dd>{result.breakdown.salary}</dd>
          </div>
          <div>
            <dt>{isJa ? '年齢' : 'Age Bracket'}</dt>
            <dd>{result.breakdown.age}</dd>
          </div>
          <div>
            <dt>{isJa ? '研究・役職・資格' : 'Research / Exec / Licenses'}</dt>
            <dd>
              {result.breakdown.research +
                result.breakdown.executive +
                result.breakdown.licensesAndCerts}
            </dd>
          </div>
          <div>
            <dt>{isJa ? '日本語・大学・特別加算' : 'Language & Bonuses'}</dt>
            <dd>
              {result.breakdown.japaneseLanguage +
                result.breakdown.universityBonuses +
                result.breakdown.specialBonuses}
            </dd>
          </div>
        </dl>

        <div className="hsp-fee-reminder">
          <strong>
            {isJa
              ? '2026年10月改定：永住許可手数料 ¥200,000'
              : 'Oct 2026 Reminder: ¥200,000 PR Approval Fee'}
          </strong>
          <p>
            {isJa
              ? '2026年10月1日より永住許可時の収入印紙代が20万円へ改定されました。高度専門職ルートで永住申請する際は「申請1年前（80点）／3年前（70点）時点」と「申請時点」の両方で基準点を証明する必要があります。'
              : 'As of October 1, 2026, Japan’s PR approval fee increased 20× to ¥200,000. Remember you must prove 80+ points (1 year prior) or 70+ points (3 years prior) AND still meet the threshold on your filing date.'}
          </p>
        </div>

        <div className="hsp-bureau-cta">
          <div className="forecast-field">
            <label htmlFor="hsp-bureau-select">
              {isJa
                ? '申請予定の管轄入管局を選択'
                : 'Select Your Regional Immigration Bureau'}
            </label>
            <select
              id="hsp-bureau-select"
              data-testid="hsp-bureau-select"
              className="growth-select"
              value={selectedBureau}
              onChange={(e) =>
                setSelectedBureau(e.target.value as OfficeLocationSlug)
              }
            >
              {bureauSelectSlugs.map((slug) => {
                const prof = OFFICE_PROFILES[slug]
                return (
                  <option key={slug} value={slug}>
                    {isJa
                      ? `${prof.bureauTitleJa}（永住許可率 ${prof.prApprovalRate12m.toFixed(1)}%）`
                      : `${prof.nameEn} (${prof.prApprovalRate12m.toFixed(1)}% PR approval)`}
                  </option>
                )
              })}
            </select>
          </div>

          <Link
            href={forecastHref}
            className="forecast-submit growth-cta-link"
            data-testid="hsp-forecast-deeplink"
          >
            {isJa
              ? `${bureauProfile.nameJa}の永住審査期間予測を確認 →`
              : `Check ${bureauProfile.nameEn} PR Processing Forecast →`}
          </Link>

          <Link href={bureauGuideHref} className="growth-secondary-btn">
            {isJa
              ? `${bureauProfile.nameJa}の永住ガイドを見る`
              : `Read ${bureauProfile.nameEn} PR Bureau Guide`}
          </Link>
        </div>
      </aside>
    </div>
  )
}
