'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { DateTime } from 'luxon'
import { applicationTypeOptions, locationOptions } from '@/utils/options'
import type { LatestMetadataResponse } from '@/utils/backendApi'
import type { ApplicationLocation, ApplicationType } from '@/utils/types'
import { parseForecastSearchParams } from '../seo/seoConfig'
import { shareForecast } from './shareForecast'
import {
  acknowledgeWatchlistSnapshot,
  buildWatchlistHref,
  buildWatchlistId,
  computeWatchlistDelta,
  formatSubmittedMonthLabel,
  normalizeSubmittedMonth,
  readWatchlist,
  removeWatchlistItem,
  upsertWatchlistItem,
  WATCHLIST_STORAGE_KEY,
  type WatchlistItem,
} from './watchlist'

type ActiveForecastState = {
  location: ApplicationLocation
  locationLabel: string
  application_type: ApplicationType
  applicationLabel: string
  submitted_from: string
  reportingMonth: string | null
  estimate: string | null
}

type CachedForecastData = {
  reportingMonth?: string
  predictedZeroMonthAverage?: DateTime | null
  predictedZeroMonthWeighted?: DateTime | null
}

type CachedFilters = {
  location?: string
  application_type?: string
  submitted_from?: string
}

const PLACEHOLDER_ESTIMATES = new Set([
  '',
  'In progress',
  'Awaiting forecast',
  'Unavailable',
])

const EMPTY_WATCHLIST: WatchlistItem[] = []
const watchlistListeners = new Set<() => void>()
let cachedWatchlistRaw: string | null | undefined = undefined
let cachedWatchlistSnapshot: WatchlistItem[] = EMPTY_WATCHLIST

function notifyWatchlistListeners() {
  cachedWatchlistRaw = undefined
  for (const listener of watchlistListeners) {
    listener()
  }
}

function subscribeWatchlist(listener: () => void) {
  watchlistListeners.add(listener)
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === WATCHLIST_STORAGE_KEY) {
      cachedWatchlistRaw = undefined
      listener()
    }
  }
  window.addEventListener('storage', handleStorage)
  return () => {
    watchlistListeners.delete(listener)
    window.removeEventListener('storage', handleStorage)
  }
}

function getWatchlistSnapshot(): WatchlistItem[] {
  if (typeof window === 'undefined') return EMPTY_WATCHLIST
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY)
  } catch {
    return EMPTY_WATCHLIST
  }
  if (raw === cachedWatchlistRaw) {
    return cachedWatchlistSnapshot
  }
  cachedWatchlistRaw = raw
  cachedWatchlistSnapshot = readWatchlist()
  return cachedWatchlistSnapshot
}

function getServerWatchlistSnapshot(): WatchlistItem[] {
  return EMPTY_WATCHLIST
}

function getLocationLabel(location: ApplicationLocation): string {
  return (
    locationOptions.find((option) => option.value === location)?.label ??
    location
  )
}

function getApplicationLabel(applicationType: ApplicationType): string {
  return (
    applicationTypeOptions.find((option) => option.value === applicationType)
      ?.label ?? applicationType
  )
}

function formatEstimateFromDates(
  average?: DateTime | null,
  weighted?: DateTime | null
): string | null {
  const validDates = [average, weighted]
    .filter((date): date is DateTime => Boolean(date?.isValid))
    .sort((a, b) => a.toMillis() - b.toMillis())
  if (validDates.length === 0) return null
  const months = new Set(validDates.map((date) => date.toFormat('MMMM yyyy')))
  return [...months].join(' - ')
}

function readDomEstimate(): string | null {
  if (typeof document === 'undefined') return null
  const el = document.querySelector(
    '[data-testid="prediction-estimation-value"]'
  )
  const text = el?.textContent?.trim() ?? ''
  if (!text || PLACEHOLDER_ESTIMATES.has(text)) {
    return null
  }
  return text
}

function readDomReportingMonth(): string | null {
  if (typeof document === 'undefined') return null
  const status = document
    .querySelector('[data-testid="publication-status"]')
    ?.textContent?.trim()
  const match = status?.match(/Data through ([A-Za-z]+ \d{4})/)
  return match?.[1] ?? null
}

function isValidLocation(value: unknown): value is ApplicationLocation {
  return locationOptions.some((option) => option.value === value)
}

function isValidApplicationType(value: unknown): value is ApplicationType {
  return applicationTypeOptions.some((option) => option.value === value)
}

function resolveActiveForecast(queryClient: QueryClient): ActiveForecastState {
  const search = typeof window !== 'undefined' ? window.location.search : ''
  const parsed = parseForecastSearchParams(search)
  const urlLocation = parsed.location?.value
  const urlAppType = parsed.applicationType?.value
  const urlSubmitted = parsed.submittedMonth
    ? parsed.submittedMonth.toFormat('yyyy-MM')
    : undefined

  const targetLocation: ApplicationLocation = urlLocation ?? 'tokyo'
  const targetAppType: ApplicationType = urlAppType ?? 'permanent_residence'

  const predictionQueries = queryClient
    .getQueryCache()
    .findAll({ queryKey: ['prediction'] })
    .filter((query) => {
      const key = query.queryKey
      return (
        Array.isArray(key) &&
        key.length >= 2 &&
        typeof key[1] === 'object' &&
        key[1] !== null &&
        Boolean(query.state.data)
      )
    })

  let bestQuery = predictionQueries
    .filter((query) => {
      const filters = query.queryKey[1] as CachedFilters
      if (filters.location !== targetLocation) return false
      if (filters.application_type !== targetAppType) return false
      if (
        urlSubmitted &&
        typeof filters.submitted_from === 'string' &&
        normalizeSubmittedMonth(filters.submitted_from) !== urlSubmitted
      ) {
        return false
      }
      return true
    })
    .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)[0]

  if (!bestQuery && !parsed.hasCustomParams) {
    bestQuery = [...predictionQueries].sort(
      (a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt
    )[0]
  }

  const matchedFilters = bestQuery?.queryKey[1] as CachedFilters | undefined
  const matchedData = bestQuery?.state.data as CachedForecastData | undefined

  const location: ApplicationLocation =
    urlLocation ??
    (isValidLocation(matchedFilters?.location)
      ? matchedFilters.location
      : 'tokyo')

  const applicationType: ApplicationType =
    urlAppType ??
    (isValidApplicationType(matchedFilters?.application_type)
      ? matchedFilters.application_type
      : 'permanent_residence')

  const latestMetadata = queryClient.getQueryData<LatestMetadataResponse>([
    'immigration stats',
    'latest',
  ])
  const latestMonthFromMeta = latestMetadata?.latest_month
    ? DateTime.fromISO(latestMetadata.latest_month)
    : null

  const submittedFrom =
    urlSubmitted ??
    (typeof matchedFilters?.submitted_from === 'string' &&
    matchedFilters.submitted_from.trim()
      ? normalizeSubmittedMonth(matchedFilters.submitted_from)
      : latestMonthFromMeta?.isValid
        ? DateTime.min(
            latestMonthFromMeta,
            DateTime.now().startOf('year')
          ).toFormat('yyyy-MM')
        : DateTime.now().startOf('year').toFormat('yyyy-MM'))

  const reportingMonth =
    matchedData?.reportingMonth ??
    (latestMonthFromMeta?.isValid
      ? latestMonthFromMeta.toFormat('MMMM yyyy')
      : readDomReportingMonth())

  const estimate =
    readDomEstimate() ??
    formatEstimateFromDates(
      matchedData?.predictedZeroMonthAverage,
      matchedData?.predictedZeroMonthWeighted
    )

  return {
    location,
    locationLabel: getLocationLabel(location),
    application_type: applicationType,
    applicationLabel: getApplicationLabel(applicationType),
    submitted_from: submittedFrom,
    reportingMonth,
    estimate,
  }
}

const DEFAULT_ACTIVE_FORECAST: ActiveForecastState = {
  location: 'tokyo',
  locationLabel: 'Tokyo',
  application_type: 'permanent_residence',
  applicationLabel: 'Permanent residence',
  submitted_from: DateTime.now().startOf('year').toFormat('yyyy-MM'),
  reportingMonth: null,
  estimate: null,
}

export function WatchlistBar() {
  const queryClient = useQueryClient()
  const items = useSyncExternalStore(
    subscribeWatchlist,
    getWatchlistSnapshot,
    getServerWatchlistSnapshot
  )
  const [activeForecast, setActiveForecast] = useState<ActiveForecastState>(
    DEFAULT_ACTIVE_FORECAST
  )
  const [shareFeedback, setShareFeedback] = useState<string | null>(null)
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null)
  const shareTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const syncActiveForecast = useCallback(() => {
    const next = resolveActiveForecast(queryClient)
    setActiveForecast((previous) => {
      if (
        previous.location === next.location &&
        previous.application_type === next.application_type &&
        previous.submitted_from === next.submitted_from &&
        previous.reportingMonth === next.reportingMonth &&
        previous.estimate === next.estimate
      ) {
        return previous
      }
      return next
    })
  }, [queryClient])

  useEffect(() => {
    let rafId = window.requestAnimationFrame(syncActiveForecast)
    const scheduleSync = () => {
      window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(syncActiveForecast)
    }

    const unsubscribeQuery = queryClient.getQueryCache().subscribe(scheduleSync)

    window.addEventListener('popstate', scheduleSync)
    window.addEventListener('jvp:forecast-loaded', scheduleSync)

    const estimateNode = document.querySelector(
      '[data-testid="prediction-estimation-value"]'
    )
    const observer =
      estimateNode && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(scheduleSync)
        : null
    if (estimateNode && observer) {
      observer.observe(estimateNode, {
        childList: true,
        characterData: true,
        subtree: true,
      })
    }

    return () => {
      window.cancelAnimationFrame(rafId)
      unsubscribeQuery()
      window.removeEventListener('popstate', scheduleSync)
      window.removeEventListener('jvp:forecast-loaded', scheduleSync)
      observer?.disconnect()
    }
  }, [queryClient, syncActiveForecast])

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current)
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    }
  }, [])

  const activeId = useMemo(
    () =>
      buildWatchlistId({
        location: activeForecast.location,
        application_type: activeForecast.application_type,
        submitted_from: activeForecast.submitted_from,
      }),
    [
      activeForecast.application_type,
      activeForecast.location,
      activeForecast.submitted_from,
    ]
  )

  const matchingSavedItem = useMemo(
    () => items.find((item) => item.id === activeId) ?? null,
    [items, activeId]
  )

  const activeDelta = useMemo(() => {
    if (!matchingSavedItem) return null
    return computeWatchlistDelta(matchingSavedItem, {
      reportingMonth: activeForecast.reportingMonth,
      estimate: activeForecast.estimate,
    })
  }, [
    activeForecast.estimate,
    activeForecast.reportingMonth,
    matchingSavedItem,
  ])

  const handleSaveCurrent = () => {
    const latest = resolveActiveForecast(queryClient)
    setActiveForecast(latest)
    upsertWatchlistItem({
      location: latest.location,
      locationLabel: latest.locationLabel,
      application_type: latest.application_type,
      applicationLabel: latest.applicationLabel,
      submitted_from: latest.submitted_from,
      lastSeenReportingMonth: latest.reportingMonth,
      lastSeenEstimate: latest.estimate,
    })
    notifyWatchlistListeners()
    setSaveFeedback(
      `Saved ${latest.locationLabel} ${latest.applicationLabel} (${formatSubmittedMonthLabel(latest.submitted_from)}).`
    )
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => setSaveFeedback(null), 2600)
  }

  const handleRemoveItem = (item: WatchlistItem) => {
    removeWatchlistItem(item.id)
    notifyWatchlistListeners()
    setSaveFeedback(
      `Removed ${item.locationLabel} ${item.applicationLabel} from saved filings.`
    )
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => setSaveFeedback(null), 2600)
  }

  const handleAcknowledgeDelta = () => {
    if (!matchingSavedItem) return
    acknowledgeWatchlistSnapshot(matchingSavedItem.id, {
      reportingMonth: activeForecast.reportingMonth,
      estimate: activeForecast.estimate,
    })
    notifyWatchlistListeners()
  }

  const handleShareCurrent = async () => {
    if (typeof window === 'undefined') return
    const latest = resolveActiveForecast(queryClient)
    setActiveForecast(latest)
    const shareHref = buildWatchlistHref(latest)
    const url = `${window.location.origin}${shareHref}`
    const title = `${latest.locationLabel} ${latest.applicationLabel} — Japan Visa Predictions`
    const submittedLabel = formatSubmittedMonthLabel(latest.submitted_from)
    const text = latest.estimate
      ? `${latest.locationLabel} ${latest.applicationLabel} (submitted ${submittedLabel}): estimated clearance ${latest.estimate}${latest.reportingMonth ? ` based on ${latest.reportingMonth} e-Stat data` : ''}.`
      : `Check ${latest.locationLabel} ${latest.applicationLabel} processing time forecasts on Japan Visa Predictions.`

    const result = await shareForecast({ title, text, url })
    if (!result.ok) {
      return
    }

    const message = result.method === 'native' ? 'Shared' : 'Link copied'
    setShareFeedback(message)
    if (shareTimerRef.current) clearTimeout(shareTimerRef.current)
    shareTimerRef.current = setTimeout(() => setShareFeedback(null), 2400)
  }

  const activeSummary = `${activeForecast.locationLabel} · ${activeForecast.applicationLabel} · ${formatSubmittedMonthLabel(activeForecast.submitted_from)}`

  return (
    <section
      className="workspace-panel pwa-watchlist-bar"
      aria-labelledby="pwa-watchlist-heading"
      data-testid="pwa-watchlist-bar"
    >
      <div className="pwa-watchlist-header">
        <div className="pwa-watchlist-heading-group">
          <h2 id="pwa-watchlist-heading" className="pwa-section-title">
            Saved filings
          </h2>
          <span
            className="pwa-watchlist-active-pill"
            data-testid="pwa-active-filing-summary"
          >
            {activeSummary}
          </span>
        </div>
        <div className="pwa-watchlist-actions">
          <button
            type="button"
            className="pwa-action-button pwa-action-button-primary"
            data-testid="pwa-save-filing"
            data-saved={matchingSavedItem ? 'true' : 'false'}
            onClick={handleSaveCurrent}
          >
            {matchingSavedItem
              ? activeDelta?.hasChanges
                ? 'Update saved snapshot'
                : 'Saved'
              : 'Save this filing'}
          </button>
          <button
            type="button"
            className="pwa-action-button"
            data-testid="pwa-share-forecast"
            data-shared={shareFeedback ? 'true' : 'false'}
            onClick={() => void handleShareCurrent()}
          >
            {shareFeedback ?? 'Share forecast'}
          </button>
        </div>
      </div>

      {matchingSavedItem && activeDelta?.hasChanges && activeDelta.summary && (
        <div
          className="pwa-watchlist-delta"
          role="status"
          data-testid="pwa-watchlist-delta"
        >
          <div className="pwa-watchlist-delta-copy">
            <span className="pwa-delta-badge">Since your last visit</span>
            <span>{activeDelta.summary}</span>
          </div>
          <button
            type="button"
            className="pwa-delta-ack"
            data-testid="pwa-acknowledge-delta"
            onClick={handleAcknowledgeDelta}
          >
            Mark seen
          </button>
        </div>
      )}

      {items.length > 0 ? (
        <ul className="pwa-watchlist-list" data-testid="pwa-watchlist-list">
          {items.map((item) => {
            const isActive = item.id === activeId
            const hasActiveDelta = Boolean(isActive && activeDelta?.hasChanges)
            return (
              <li
                key={item.id}
                className="pwa-watchlist-chip"
                data-testid="pwa-watchlist-chip"
                data-active={isActive ? 'true' : 'false'}
              >
                <a
                  href={buildWatchlistHref(item)}
                  className="pwa-watchlist-chip-link"
                  aria-current={isActive ? 'page' : undefined}
                  data-testid={`pwa-watchlist-link-${item.id}`}
                >
                  <span className="pwa-watchlist-chip-title">
                    {item.locationLabel} · {item.applicationLabel}
                  </span>
                  <span className="pwa-watchlist-chip-meta">
                    {formatSubmittedMonthLabel(item.submitted_from)}
                    {item.lastSeenEstimate ? ` · ${item.lastSeenEstimate}` : ''}
                  </span>
                  {hasActiveDelta && (
                    <span
                      className="pwa-chip-updated-dot"
                      aria-label="Updated since your last visit"
                    >
                      Updated
                    </span>
                  )}
                </a>
                <button
                  type="button"
                  className="pwa-watchlist-chip-remove"
                  aria-label={`Remove ${item.locationLabel} ${item.applicationLabel} (${item.submitted_from}) from saved filings`}
                  data-testid={`pwa-watchlist-remove-${item.id}`}
                  onClick={() => handleRemoveItem(item)}
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="pwa-watchlist-empty" data-testid="pwa-watchlist-empty">
          Save your immigration office and submission month to jump back in one
          tap and highlight forecast shifts since your last visit.
        </p>
      )}

      <span
        className="sr-only"
        aria-live="polite"
        data-testid="pwa-watchlist-live"
      >
        {shareFeedback ?? saveFeedback ?? ''}
      </span>
    </section>
  )
}
