'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { DateTime } from 'luxon'
import type { ApplicationLocation, ApplicationType } from '@/utils/types'
import type { SupportedLocale } from './officeContent'

type LivePredictionPayload = {
  predicted_zero_month_average?: string | null
  predicted_zero_month_weighted?: string | null
  monthly_average?: number
  monthly_weighted?: number
  latest?: {
    latest_month?: string
  }
  forecast_v2?: {
    p20_month?: string | null
    p50_month?: string | null
    p80_month?: string | null
    regime_volatility_alert?:
      | string
      | { active?: boolean; code?: string | null; message?: string | null }
      | null
  }
  approval_stats?: {
    approval_rate?: number | null
    approval_rate_12m?: number | null
    approved?: number
    approved_12m?: number
    not_approved?: number
    not_approved_12m?: number
  }
}

type OfficeBureauSnapshotProps = {
  location: ApplicationLocation
  applicationType: ApplicationType
  officeName: string
  applicationLabel: string
  fallbackBacklogHint: string
  fallbackApprovalRate: string
  locale: SupportedLocale
}

function formatMonthLabel(
  raw: string | null | undefined,
  locale: SupportedLocale
): string | null {
  if (!raw) return null
  const iso = DateTime.fromISO(raw)
  const dt = iso.isValid
    ? iso
    : DateTime.fromFormat(raw, 'LLL yyyy', { locale: 'en' })
  if (!dt.isValid) return raw
  return locale === 'ja'
    ? dt.setLocale('ja').toFormat('yyyy年M月')
    : dt.setLocale('en').toFormat('MMMM yyyy')
}

export function OfficeBureauSnapshot({
  location,
  applicationType,
  officeName,
  applicationLabel,
  fallbackBacklogHint,
  fallbackApprovalRate,
  locale,
}: OfficeBureauSnapshotProps) {
  const isJa = locale === 'ja'
  const [data, setData] = useState<LivePredictionPayload | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>(
    'loading'
  )

  useEffect(() => {
    let active = true
    const params = new URLSearchParams({
      location,
      application_type: applicationType,
    })

    fetch(`/api/predictions?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return (await res.json()) as LivePredictionPayload
      })
      .then((json) => {
        if (!active) return
        setData(json)
        setStatus('ready')
      })
      .catch(() => {
        if (!active) return
        setStatus('fallback')
      })

    return () => {
      active = false
    }
  }, [location, applicationType])

  const forecastHref = `/?location=${encodeURIComponent(location)}&application_type=${encodeURIComponent(applicationType)}`

  const p20 = formatMonthLabel(data?.forecast_v2?.p20_month, locale)
  const p50 = formatMonthLabel(data?.forecast_v2?.p50_month, locale)
  const p80 = formatMonthLabel(data?.forecast_v2?.p80_month, locale)
  const avgMonth = formatMonthLabel(data?.predicted_zero_month_average, locale)
  const weightedMonth = formatMonthLabel(
    data?.predicted_zero_month_weighted,
    locale
  )

  let forecastWindowLabel = isJa
    ? `参考滞留目安：${fallbackBacklogHint}`
    : `Benchmark ratio: ${fallbackBacklogHint}`
  if (p20 && p80) {
    forecastWindowLabel = p20 === p80 ? p20 : `${p20} – ${p80}`
  } else if (p50) {
    forecastWindowLabel = p50
  } else if (avgMonth && weightedMonth) {
    forecastWindowLabel =
      avgMonth === weightedMonth ? avgMonth : `${weightedMonth} – ${avgMonth}`
  } else if (avgMonth || weightedMonth) {
    forecastWindowLabel = avgMonth || weightedMonth || forecastWindowLabel
  }

  const latestMonthFormatted = formatMonthLabel(
    data?.latest?.latest_month,
    locale
  )
  const monthlyPace =
    typeof data?.monthly_average === 'number' && data.monthly_average > 0
      ? `${Math.round(data.monthly_average).toLocaleString()} ${isJa ? '件/月' : 'cases/mo'}`
      : isJa
        ? 'ライブデータ取得時に表示'
        : 'Shown with live API'

  const rawApprovalRate =
    typeof data?.approval_stats?.approval_rate === 'number'
      ? data.approval_stats.approval_rate
      : typeof data?.approval_stats?.approval_rate_12m === 'number'
        ? data.approval_stats.approval_rate_12m
        : null

  const liveApprovalRate =
    rawApprovalRate !== null
      ? `${(rawApprovalRate <= 1
          ? rawApprovalRate * 100
          : rawApprovalRate
        ).toFixed(1)}%`
      : fallbackApprovalRate

  return (
    <section
      className="workspace-panel growth-snapshot-panel"
      data-testid="office-live-snapshot"
    >
      <div className="growth-snapshot-header">
        <div>
          <p className="growth-eyebrow">
            {isJa ? 'ライブ局別スナップショット' : 'Live Bureau Snapshot'}
          </p>
          <h2>
            {isJa
              ? `${officeName}・${applicationLabel}の最新見込み`
              : `${officeName} ${applicationLabel} Forecast Snapshot`}
          </h2>
        </div>
        <Link
          href={forecastHref}
          className="forecast-submit growth-cta-link"
          data-testid="office-open-forecast-link"
        >
          {isJa
            ? 'インタラクティブ予測を開く →'
            : 'Open full interactive forecast →'}
        </Link>
      </div>

      <dl className="office-metrics growth-metrics-grid">
        <div>
          <dt>
            {isJa ? '直近申請グループの完了目安' : 'Estimated Clearance Window'}
          </dt>
          <dd data-testid="office-snapshot-window">
            {status === 'loading'
              ? isJa
                ? '読み込み中…'
                : 'Loading…'
              : forecastWindowLabel}
          </dd>
          {p50 && (
            <p className="office-metric-note">
              {isJa
                ? `中央値予測 (P50)：${p50}`
                : `Expected median (P50): ${p50}`}
            </p>
          )}
        </div>

        <div>
          <dt>{isJa ? '月平均処理ペース' : 'Monthly Processing Pace'}</dt>
          <dd data-testid="office-snapshot-pace">
            {status === 'loading' ? '—' : monthlyPace}
          </dd>
          <p className="office-metric-note">
            {latestMonthFormatted
              ? isJa
                ? `最新統計月：${latestMonthFormatted}`
                : `Latest e-Stat month: ${latestMonthFormatted}`
              : isJa
                ? 'e-Stat月次統計（0003449073）'
                : 'Official e-Stat 0003449073'}
          </p>
        </div>

        <div>
          <dt>{isJa ? '許可率（直近12か月参考）' : 'Approval Rate (12m)'}</dt>
          <dd data-testid="office-snapshot-approval">{liveApprovalRate}</dd>
          <p className="office-metric-note">
            {isJa
              ? '許可 ÷（許可＋不許可）基準'
              : 'Approved / (Approved + Not Approved)'}
          </p>
        </div>

        <div>
          <dt>{isJa ? '滞留比率ベンチマーク' : 'Backlog Ratio Benchmark'}</dt>
          <dd>{fallbackBacklogHint}</dd>
          <p className="office-metric-note">
            {status === 'fallback'
              ? isJa
                ? '基準スナップショット表示中（ライブ予測から詳細確認可能）'
                : 'Showing verified baseline; open forecast for custom months'
              : isJa
                ? '申請月別のバーンダウン曲線を確認可能'
                : 'Customize submission month in the live forecast'}
          </p>
        </div>
      </dl>
    </section>
  )
}
