import { DateTime } from 'luxon'
import {
  ESTAT_DATASET_ID,
  getSiteUrl,
  SITE_NAME,
} from '@/app/_components/seo/seoConfig'

export const REPORT_MONTH_PATTERN = /^(20(?:2\d))-(0[1-9]|1[0-2])$/
export const EARLIEST_REPORT_MONTH = '2020-11'
export const LATEST_KNOWN_REPORT_MONTH = '2026-09'

export function isValidReportMonth(month: string): boolean {
  const trimmed = month.trim()
  if (!REPORT_MONTH_PATTERN.test(trimmed)) return false
  if (trimmed < EARLIEST_REPORT_MONTH) return false
  const nowJstMonth = DateTime.now().setZone('Asia/Tokyo').toFormat('yyyy-MM')
  const maxAllowedMonth =
    nowJstMonth > LATEST_KNOWN_REPORT_MONTH
      ? nowJstMonth
      : LATEST_KNOWN_REPORT_MONTH
  return trimmed <= maxAllowedMonth
}

export function formatReportMonthTitle(month: string): string {
  const dt = DateTime.fromISO(`${month}-01`, { zone: 'Asia/Tokyo' })
  if (!dt.isValid) return month
  return dt.setLocale('en').toFormat('MMMM yyyy')
}

export type ReportArchiveItem = {
  month: string
  headline: string
  summary: string
  prNewlyAccepted?: number | null
  prTotalProcessed?: number | null
  prApprovalRate12m?: number | null
  momPrChangePct?: number | null
  notableSurge?: boolean
}

export type ReportBureauHighlight = {
  location: string
  label: string
  prNewlyAccepted: number | null
  prTotalProcessed: number | null
  backlogRatioMonths: number | null
  approvalRate12m: number | null
  momSurgeNote: string
}

export type MonthlyReportDetail = {
  month: string
  headline: string
  executiveSummary: string
  nationwidePrNewlyAccepted: number | null
  nationwidePrProcessed: number | null
  nationwidePrApprovalRate: number | null
  nationwideExtensionApprovalRate: number | null
  nationwideStatusChangeApprovalRate: number | null
  momPrIntakeMultiplier: string | null
  editorialHighlights: string[]
  bureauHighlights: ReportBureauHighlight[]
  source: 'live' | 'baseline'
}

export const FALLBACK_REPORT_ARCHIVE: ReportArchiveItem[] = [
  {
    month: '2026-09',
    headline:
      'Nationwide PR Filings Surge 3.19× to 43,110 Ahead of October 1 ¥200,000 Fee Hike',
    summary:
      'Applicants across Japan rushed to submit Permanent Residence applications before the 20× approval fee increase on October 1, 2026. Tokyo alone accepted 24,239 PR filings (3.36× normal) while its 12-month PR approval rate stood at 45.1%.',
    prNewlyAccepted: 43110,
    prTotalProcessed: 7640,
    prApprovalRate12m: 53.2,
    momPrChangePct: 219.0,
    notableSurge: true,
  },
  {
    month: '2026-08',
    headline:
      'Pre-Fee-Hike Queue Expansion & Widening Tokyo vs. Regional PR Approval Gap',
    summary:
      'Summer filings accelerated across Kanto and Kansai ahead of announced fee revisions, while regional bureaus such as Hiroshima, Kobe, and Yokohama sustained 70%+ trailing PR approval rates.',
    prNewlyAccepted: 13514,
    prTotalProcessed: 7420,
    prApprovalRate12m: 54.0,
    momPrChangePct: 8.4,
  },
  {
    month: '2026-07',
    headline:
      'Post-June Extension Peak Recovery & Mid-Year Backlog Benchmark Across 11 Bureaus',
    summary:
      'Following June’s seasonal 1.22× visa extension wave, examiner capacity gradually rotated back toward multi-month Permanent Residence queues across Nagoya, Sapporo, and Fukuoka.',
    prNewlyAccepted: 12465,
    prTotalProcessed: 7190,
    prApprovalRate12m: 54.8,
    momPrChangePct: 3.1,
  },
]

const SEPTEMBER_2026_BASELINE: MonthlyReportDetail = {
  month: '2026-09',
  headline:
    'Japan Immigration Processing Report — September 2026: Nationwide PR Filings Surge 3.19× to 43,110 Ahead of ¥200,000 Fee Hike',
  executiveSummary:
    'September 2026 marked the largest single-month Permanent Residence filing wave in modern e-Stat 0003449073 history. Facing Japan’s October 1, 2026 fee overhaul — which raised PR approval fees 20× from ¥10,000 to ¥200,000 alongside tiered extension/change fees (¥10,000–¥75,000) — residents filed 43,110 PR applications nationwide (3.19× normal pace), including 24,239 filings at Tokyo Regional Immigration Bureau alone (3.36× normal).',
  nationwidePrNewlyAccepted: 43110,
  nationwidePrProcessed: 7640,
  nationwidePrApprovalRate: 53.2,
  nationwideExtensionApprovalRate: 99.8,
  nationwideStatusChangeApprovalRate: 99.2,
  momPrIntakeMultiplier: '3.19× normal (Tokyo 3.36×)',
  editorialHighlights: [
    'Fee-hike front-loading: Submitting on Day 1 vs Day 30 of September 2026 created a 7.04-month initial queue position gap in Tokyo PR and an 8.22-month gap in Osaka PR, making within-month submission timing critical for September 2026 cohorts.',
    'Stark regional approval divide: Trailing 12-month PR approval rates (Oct 2025 – Sep 2026) ranged from 45.1% in Tokyo (down from 78.5% in Feb 2025) to 70.7% in Yokohama, 71.1% in Kobe, and 72.9% in Hiroshima.',
    '2× regional backlog disparity: Backlog-to-throughput ratios reached ~28.7 months in Kobe, ~27.1 months in Osaka, and ~25.9 months in Tokyo, compared with ~12.7 months in Takamatsu and ~14.7 months in Nagoya.',
    'Elastic short-term queues held steady: Visa Extensions (~99.8% approval, r = +0.940 backlog elasticity) and Status Changes (~99.2% approval) continued clearing promptly inside the 2-month statutory grace period (特例期間).',
  ],
  bureauHighlights: [
    {
      location: 'tokyo',
      label: 'Tokyo Regional Bureau',
      prNewlyAccepted: 24239,
      prTotalProcessed: null,
      backlogRatioMonths: 25.9,
      approvalRate12m: 45.1,
      momSurgeNote: '3.36× normal PR intake; 7.04m within-month queue spread',
    },
    {
      location: 'osaka',
      label: 'Osaka Regional Bureau',
      prNewlyAccepted: null,
      prTotalProcessed: null,
      backlogRatioMonths: 27.1,
      approvalRate12m: 62.2,
      momSurgeNote: '8.22m within-month queue spread during Sep 2026 rush',
    },
    {
      location: 'kobe',
      label: 'Kobe District Office',
      prNewlyAccepted: null,
      prTotalProcessed: null,
      backlogRatioMonths: 28.7,
      approvalRate12m: 71.1,
      momSurgeNote:
        'Longest backlog ratio nationally, 2nd-highest approval rate',
    },
    {
      location: 'yokohama',
      label: 'Yokohama District Office',
      prNewlyAccepted: null,
      prTotalProcessed: null,
      backlogRatioMonths: 19.5,
      approvalRate12m: 70.7,
      momSurgeNote: '+25.6 pts higher PR approval rate than neighboring Tokyo',
    },
    {
      location: 'nagoya',
      label: 'Nagoya Regional Bureau',
      prNewlyAccepted: null,
      prTotalProcessed: null,
      backlogRatioMonths: 14.7,
      approvalRate12m: 65.2,
      momSurgeNote:
        'Nearly 1 full year shorter PR backlog ratio than Tokyo/Osaka',
    },
    {
      location: 'hiroshima',
      label: 'Hiroshima Regional Bureau',
      prNewlyAccepted: null,
      prTotalProcessed: null,
      backlogRatioMonths: 14.0,
      approvalRate12m: 72.9,
      momSurgeNote: 'Highest 12-month PR approval rate among all 11 bureaus',
    },
    {
      location: 'takamatsu',
      label: 'Takamatsu Regional Bureau',
      prNewlyAccepted: null,
      prTotalProcessed: null,
      backlogRatioMonths: 12.7,
      approvalRate12m: 63.7,
      momSurgeNote: 'Fastest PR backlog-to-throughput ratio nationwide',
    },
  ],
  source: 'baseline',
}

export function getBaselineReportDetail(month: string): MonthlyReportDetail {
  if (month === '2026-09') {
    return SEPTEMBER_2026_BASELINE
  }

  const label = formatReportMonthTitle(month)
  const archiveMatch = FALLBACK_REPORT_ARCHIVE.find(
    (entry) => entry.month === month
  )

  return {
    month,
    headline: archiveMatch
      ? `Japan Immigration Processing Report — ${label}: ${archiveMatch.headline}`
      : `Japan Immigration Processing Report — ${label}`,
    executiveSummary:
      archiveMatch?.summary ??
      `Monthly digest of official Japan Immigration Services Agency e-Stat (${ESTAT_DATASET_ID}) filings, processing completions, backlog ratios, and trailing approval rates across all 11 regional bureaus for ${label}.`,
    nationwidePrNewlyAccepted: archiveMatch?.prNewlyAccepted ?? null,
    nationwidePrProcessed: archiveMatch?.prTotalProcessed ?? null,
    nationwidePrApprovalRate: archiveMatch?.prApprovalRate12m ?? 53.2,
    nationwideExtensionApprovalRate: 99.8,
    nationwideStatusChangeApprovalRate: 99.2,
    momPrIntakeMultiplier:
      typeof archiveMatch?.momPrChangePct === 'number'
        ? `${archiveMatch.momPrChangePct >= 0 ? '+' : ''}${archiveMatch.momPrChangePct.toFixed(1)}% MoM`
        : null,
    editorialHighlights: [
      `Covers official e-Stat ${ESTAT_DATASET_ID} monthly counts across Permanent Residence, Extension of Period of Stay, and Change of Status of Residence for ${label}.`,
      'Regional queues diverge sharply between Kanto/Kansai (Tokyo, Osaka, Kobe) and faster regional offices (Takamatsu, Nagoya, Hiroshima, Sapporo).',
      'Use the interactive forecast workspace to inspect cohort burn-down trajectories and submission timing sensitivity for any regional bureau.',
    ],
    bureauHighlights: SEPTEMBER_2026_BASELINE.bureauHighlights.map((item) => ({
      ...item,
      prNewlyAccepted: null,
    })),
    source: 'baseline',
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  return null
}

function normalizeRatePercent(value: unknown): number | null {
  const n = asNumber(value)
  if (n === null) return null
  return n <= 1 ? Number((n * 100).toFixed(1)) : Number(n.toFixed(1))
}

const BUREAU_LABELS: Record<string, string> = {
  tokyo: 'Tokyo Regional Bureau',
  osaka: 'Osaka Regional Bureau',
  nagoya: 'Nagoya Regional Bureau',
  yokohama: 'Yokohama District Office',
  fukuoka: 'Fukuoka Regional Bureau',
  sapporo: 'Sapporo Regional Bureau',
  sendai: 'Sendai Regional Bureau',
  hiroshima: 'Hiroshima Regional Bureau',
  kobe: 'Kobe District Office',
  takamatsu: 'Takamatsu Regional Bureau',
  naha: 'Naha District Office',
}

function formatBureauLabel(location: string, explicitLabel?: unknown): string {
  if (typeof explicitLabel === 'string' && explicitLabel.trim()) {
    return explicitLabel.trim()
  }
  return (
    BUREAU_LABELS[location] ||
    `${location.charAt(0).toUpperCase()}${location.slice(1)}`
  )
}

export function normalizeArchivePayload(payload: unknown): ReportArchiveItem[] {
  const rec = asRecord(payload)
  const rawList = Array.isArray(payload)
    ? payload
    : Array.isArray(rec?.months)
      ? rec.months
      : Array.isArray(rec?.reports)
        ? rec.reports
        : Array.isArray(rec?.items)
          ? rec.items
          : []

  const parsed: ReportArchiveItem[] = []
  for (const entry of rawList) {
    if (typeof entry === 'string' && isValidReportMonth(entry)) {
      const fallback = FALLBACK_REPORT_ARCHIVE.find((f) => f.month === entry)
      parsed.push(
        fallback ?? {
          month: entry,
          headline: `${formatReportMonthTitle(entry)} Immigration Processing Digest`,
          summary: `Official e-Stat ${ESTAT_DATASET_ID} nationwide and regional bureau statistics for ${formatReportMonthTitle(entry)}.`,
        }
      )
      continue
    }

    const obj = asRecord(entry)
    const month = typeof obj?.month === 'string' ? obj.month : null
    if (!month || !isValidReportMonth(month)) continue

    const fallback = FALLBACK_REPORT_ARCHIVE.find((f) => f.month === month)
    const prNewlyAccepted =
      asNumber(obj?.pr_newly_accepted) ??
      asNumber(obj?.newly_accepted) ??
      fallback?.prNewlyAccepted ??
      null
    const prTotalProcessed =
      asNumber(obj?.pr_total_processed) ??
      asNumber(obj?.total_processed) ??
      fallback?.prTotalProcessed ??
      null
    const prApprovalRate12m =
      normalizeRatePercent(obj?.pr_approval_rate) ??
      normalizeRatePercent(obj?.pr_approval_rate_12m) ??
      normalizeRatePercent(obj?.approval_rate) ??
      fallback?.prApprovalRate12m ??
      null
    const notableSurge =
      typeof obj?.notable_surge === 'boolean'
        ? obj.notable_surge
        : fallback?.notableSurge

    const generatedSummary =
      prNewlyAccepted !== null && prTotalProcessed !== null
        ? `Official e-Stat ${ESTAT_DATASET_ID} snapshot for ${formatReportMonthTitle(month)}: ${prNewlyAccepted.toLocaleString()} new PR filings and ${prTotalProcessed.toLocaleString()} completed cases${prApprovalRate12m !== null ? ` (${prApprovalRate12m.toFixed(1)}% PR approval rate)` : ''}.`
        : `Official e-Stat ${ESTAT_DATASET_ID} monthly processing totals and bureau backlog highlights for ${formatReportMonthTitle(month)}.`

    parsed.push({
      month,
      headline:
        (typeof obj?.headline === 'string' && obj.headline) ||
        (typeof obj?.title === 'string' && obj.title) ||
        fallback?.headline ||
        `${formatReportMonthTitle(month)} Immigration Processing Digest`,
      summary:
        (typeof obj?.summary === 'string' && obj.summary) ||
        fallback?.summary ||
        generatedSummary,
      prNewlyAccepted,
      prTotalProcessed,
      prApprovalRate12m,
      momPrChangePct:
        asNumber(obj?.mom_pr_change_pct) ?? fallback?.momPrChangePct ?? null,
      notableSurge,
    })
  }

  return parsed.length > 0 ? parsed : FALLBACK_REPORT_ARCHIVE
}

export function normalizeReportDetailPayload(
  month: string,
  payload: unknown
): MonthlyReportDetail {
  const baseline = getBaselineReportDetail(month)
  const rec = asRecord(payload)
  if (!rec) return baseline

  // Verified backend schema (api-estimation-v2): national_by_type[]
  const nationalByType = Array.isArray(rec.national_by_type)
    ? rec.national_by_type
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => item !== null)
    : []
  const findNationalType = (typeKey: string): Record<string, unknown> | null =>
    nationalByType.find((item) => item.application_type === typeKey) ?? null

  const nationwide = asRecord(rec.nationwide) ?? asRecord(rec.totals) ?? rec
  const prBlock =
    findNationalType('permanent_residence') ??
    asRecord(nationwide.permanent_residence) ??
    asRecord(rec.permanent_residence)
  const extBlock =
    findNationalType('extension') ??
    asRecord(nationwide.extension) ??
    asRecord(rec.extension)
  const changeBlock =
    findNationalType('status_change') ??
    asRecord(nationwide.status_change) ??
    asRecord(rec.status_change)

  const momChanges = asRecord(rec.mom_changes)
  const approvalSnapshot = asRecord(rec.approval_rate_snapshot)

  const rawBureaus = Array.isArray(rec.pr_bureau_highlights)
    ? rec.pr_bureau_highlights
    : Array.isArray(rec.bureaus)
      ? rec.bureaus
      : Array.isArray(rec.office_highlights)
        ? rec.office_highlights
        : Array.isArray(rec.offices)
          ? rec.offices
          : Array.isArray(rec.top_backlog_bureaus)
            ? rec.top_backlog_bureaus
            : null

  const bureauHighlights: ReportBureauHighlight[] = rawBureaus
    ? rawBureaus
        .map((item): ReportBureauHighlight | null => {
          const b = asRecord(item)
          const location = typeof b?.location === 'string' ? b.location : null
          if (!location) return null
          const newlyAccepted =
            asNumber(b?.pr_newly_accepted) ?? asNumber(b?.newly_accepted)
          const totalProcessed =
            asNumber(b?.pr_total_processed) ?? asNumber(b?.total_processed)
          const momBacklogDelta = asNumber(b?.mom_backlog_delta)
          const backlogCount = asNumber(b?.backlog)

          let momSurgeNote = 'Live e-Stat bureau snapshot'
          if (typeof b?.mom_note === 'string' && b.mom_note) {
            momSurgeNote = b.mom_note
          } else if (typeof b?.mom_change_pct === 'number') {
            momSurgeNote = `${b.mom_change_pct >= 0 ? '+' : ''}${b.mom_change_pct.toFixed(1)}% MoM intake`
          } else if (momBacklogDelta !== null) {
            const sign = momBacklogDelta >= 0 ? '+' : ''
            const intakeSuffix =
              newlyAccepted !== null
                ? `; ${newlyAccepted.toLocaleString()} new PR filings`
                : ''
            momSurgeNote = `${sign}${momBacklogDelta.toLocaleString()} MoM PR backlog${intakeSuffix}`
          } else if (backlogCount !== null) {
            momSurgeNote = `${backlogCount.toLocaleString()} pending PR cases`
          }

          return {
            location,
            label: formatBureauLabel(location, b?.label),
            prNewlyAccepted: newlyAccepted,
            prTotalProcessed: totalProcessed,
            backlogRatioMonths:
              asNumber(b?.backlog_ratio_months) ?? asNumber(b?.backlog_months),
            approvalRate12m:
              normalizeRatePercent(b?.approval_rate_12m) ??
              normalizeRatePercent(b?.approval_rate),
            momSurgeNote,
          }
        })
        .filter((item): item is ReportBureauHighlight => item !== null)
    : baseline.bureauHighlights

  const explicitHighlights = Array.isArray(rec.highlights)
    ? rec.highlights.filter((item): item is string => typeof item === 'string')
    : []

  const synthesizedHighlights: string[] = []
  if (explicitHighlights.length === 0) {
    const momPct = asNumber(momChanges?.pr_newly_accepted_pct)
    const momDelta = asNumber(momChanges?.pr_newly_accepted_delta)
    const prevMonth =
      typeof momChanges?.previous_month === 'string'
        ? momChanges.previous_month
        : null
    if (momPct !== null && momDelta !== null) {
      const sign = momPct >= 0 ? '+' : ''
      const deltaSign = momDelta >= 0 ? '+' : ''
      synthesizedHighlights.push(
        `Month-over-month PR intake shifted ${sign}${momPct.toFixed(1)}% (${deltaSign}${momDelta.toLocaleString()} filings${prevMonth ? ` vs ${formatReportMonthTitle(prevMonth)}` : ''}).`
      )
    }

    const backlogDelta = asNumber(momChanges?.pr_backlog_delta)
    const backlogPct = asNumber(momChanges?.pr_backlog_pct)
    if (backlogDelta !== null) {
      const sign = backlogDelta >= 0 ? '+' : ''
      const pctSuffix =
        backlogPct !== null
          ? ` (${backlogPct >= 0 ? '+' : ''}${backlogPct.toFixed(1)}%)`
          : ''
      synthesizedHighlights.push(
        `National Permanent Residence backlog changed by ${sign}${backlogDelta.toLocaleString()} pending cases month-over-month${pctSuffix}.`
      )
    }

    const highest = asRecord(approvalSnapshot?.highest_bureau)
    const lowest = asRecord(approvalSnapshot?.lowest_bureau)
    const highestRate = normalizeRatePercent(highest?.approval_rate)
    const lowestRate = normalizeRatePercent(lowest?.approval_rate)
    if (
      typeof highest?.location === 'string' &&
      highestRate !== null &&
      typeof lowest?.location === 'string' &&
      lowestRate !== null
    ) {
      synthesizedHighlights.push(
        `Regional PR approval spread spanned from ${lowestRate.toFixed(1)}% (${formatBureauLabel(lowest.location)}) to ${highestRate.toFixed(1)}% (${formatBureauLabel(highest.location)}).`
      )
    }

    const topBacklogs = Array.isArray(rec.top_backlog_bureaus)
      ? rec.top_backlog_bureaus
          .map((item) => asRecord(item))
          .filter((item): item is Record<string, unknown> => item !== null)
      : []
    if (topBacklogs.length > 0) {
      const lead = topBacklogs[0]
      const leadLoc = typeof lead.location === 'string' ? lead.location : null
      const leadMonths = asNumber(lead.backlog_months)
      if (leadLoc && leadMonths !== null) {
        synthesizedHighlights.push(
          `Heaviest PR backlog-to-throughput ratio: ${formatBureauLabel(leadLoc)} at ~${leadMonths.toFixed(1)} months of trailing 12-month throughput.`
        )
      }
    }
  }

  const liveHighlights =
    explicitHighlights.length > 0 ? explicitHighlights : synthesizedHighlights

  const momPrPct = asNumber(momChanges?.pr_newly_accepted_pct)
  const momPrMultiplier =
    (typeof rec.mom_surge_label === 'string' && rec.mom_surge_label) ||
    (momPrPct !== null
      ? `${momPrPct >= 0 ? '+' : ''}${momPrPct.toFixed(1)}% MoM`
      : typeof prBlock?.mom_change_pct === 'number'
        ? `${prBlock.mom_change_pct >= 0 ? '+' : ''}${prBlock.mom_change_pct.toFixed(1)}% MoM`
        : baseline.momPrIntakeMultiplier)

  return {
    month,
    headline:
      (typeof rec.headline === 'string' && rec.headline) ||
      (typeof rec.title === 'string' && rec.title) ||
      baseline.headline,
    executiveSummary:
      (typeof rec.summary === 'string' && rec.summary) ||
      (typeof rec.executive_summary === 'string' && rec.executive_summary) ||
      baseline.executiveSummary,
    nationwidePrNewlyAccepted:
      asNumber(prBlock?.newly_accepted) ??
      asNumber(nationwide.pr_newly_accepted) ??
      baseline.nationwidePrNewlyAccepted,
    nationwidePrProcessed:
      asNumber(prBlock?.total_processed) ??
      asNumber(nationwide.pr_total_processed) ??
      baseline.nationwidePrProcessed,
    nationwidePrApprovalRate:
      normalizeRatePercent(approvalSnapshot?.national_12m_rate) ??
      normalizeRatePercent(approvalSnapshot?.national_month_rate) ??
      normalizeRatePercent(prBlock?.approval_rate_12m) ??
      normalizeRatePercent(prBlock?.approval_rate) ??
      normalizeRatePercent(nationwide.pr_approval_rate_12m) ??
      baseline.nationwidePrApprovalRate,
    nationwideExtensionApprovalRate:
      normalizeRatePercent(extBlock?.approval_rate_12m) ??
      normalizeRatePercent(extBlock?.approval_rate) ??
      baseline.nationwideExtensionApprovalRate,
    nationwideStatusChangeApprovalRate:
      normalizeRatePercent(changeBlock?.approval_rate_12m) ??
      normalizeRatePercent(changeBlock?.approval_rate) ??
      baseline.nationwideStatusChangeApprovalRate,
    momPrIntakeMultiplier: momPrMultiplier,
    editorialHighlights:
      liveHighlights.length > 0 ? liveHighlights : baseline.editorialHighlights,
    bureauHighlights:
      bureauHighlights.length > 0
        ? bureauHighlights
        : baseline.bureauHighlights,
    source: 'live',
  }
}

export function buildReportStructuredData(
  report: MonthlyReportDetail,
  siteUrl = getSiteUrl()
) {
  const normalizedUrl = getSiteUrl(siteUrl)
  const reportUrl = `${normalizedUrl}/reports/${report.month}`
  const publishedDate = `${report.month}-28`

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: report.headline,
        description: report.executiveSummary,
        url: reportUrl,
        datePublished: publishedDate,
        dateModified: publishedDate,
        inLanguage: 'en',
        author: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: normalizedUrl,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: normalizedUrl,
        },
      },
      {
        '@type': 'Dataset',
        name: `Japan Immigration Monthly Processing Statistics — ${formatReportMonthTitle(report.month)} (e-Stat ${ESTAT_DATASET_ID})`,
        description: `Monthly filing, completion, backlog, and approval figures across Japan's regional immigration bureaus for ${formatReportMonthTitle(report.month)}.`,
        url: reportUrl,
        identifier: `e-Stat-${ESTAT_DATASET_ID}-${report.month}`,
        temporalCoverage: report.month,
        spatialCoverage: 'Japan',
        isAccessibleForFree: true,
        creator: {
          '@type': 'GovernmentOrganization',
          name: 'Immigration Services Agency of Japan',
          url: 'https://www.moj.go.jp/isa/',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: SITE_NAME,
            item: `${normalizedUrl}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Monthly Processing Reports',
            item: `${normalizedUrl}/reports`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: formatReportMonthTitle(report.month),
            item: reportUrl,
          },
        ],
      },
    ],
  }
}
