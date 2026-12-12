import { DateTime } from 'luxon'
import { applicationTypeOptions, locationOptions } from '@/utils/options'
import type { ApplicationLocation, ApplicationType } from '@/utils/types'

export const WATCHLIST_STORAGE_KEY = 'jvp:watchlist:v1'
export const MAX_WATCHLIST_ITEMS = 12

export type WatchlistItem = {
  id: string
  location: ApplicationLocation
  locationLabel: string
  application_type: ApplicationType
  applicationLabel: string
  submitted_from: string
  lastSeenReportingMonth: string | null
  lastSeenEstimate: string | null
  savedAt: string
}

export type SaveWatchlistInput = {
  location: ApplicationLocation
  locationLabel?: string
  application_type: ApplicationType
  applicationLabel?: string
  submitted_from: string
  lastSeenReportingMonth?: string | null
  lastSeenEstimate?: string | null
  savedAt?: string
}

export type WatchlistSnapshot = {
  reportingMonth: string | null
  estimate: string | null
}

export type WatchlistDelta = {
  hasChanges: boolean
  reportingMonthChanged: boolean
  estimateChanged: boolean
  summary: string | null
  previousReportingMonth: string | null
  currentReportingMonth: string | null
  previousEstimate: string | null
  currentEstimate: string | null
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>
type PersistNavigatorLike = {
  storage?: {
    persist?: () => Promise<boolean>
  }
}

const MONTH_PATTERN = /^\d{4}-\d{2}$/

const locationLabelMap = new Map<ApplicationLocation, string>(
  locationOptions.map((option) => [option.value, option.label])
)

const applicationLabelMap = new Map<ApplicationType, string>(
  applicationTypeOptions.map((option) => [option.value, option.label])
)

export function normalizeSubmittedMonth(raw: string): string {
  const trimmed = raw.trim()
  if (MONTH_PATTERN.test(trimmed)) {
    return trimmed
  }
  const parsed = DateTime.fromISO(trimmed, { zone: 'Asia/Tokyo' })
  if (parsed.isValid) {
    return parsed.toFormat('yyyy-MM')
  }
  return trimmed
}

export function formatSubmittedMonthLabel(submittedFrom: string): string {
  const normalized = normalizeSubmittedMonth(submittedFrom)
  const parsed = DateTime.fromFormat(normalized, 'yyyy-MM', { locale: 'en' })
  return parsed.isValid ? parsed.toFormat('MMM yyyy') : normalized
}

export function buildWatchlistId({
  location,
  application_type,
  submitted_from,
}: {
  location: ApplicationLocation
  application_type: ApplicationType
  submitted_from: string
}): string {
  return `${location}::${application_type}::${normalizeSubmittedMonth(submitted_from)}`
}

export function buildWatchlistHref({
  location,
  application_type,
  submitted_from,
}: {
  location: ApplicationLocation
  application_type: ApplicationType
  submitted_from: string
}): string {
  const params = new URLSearchParams({
    location,
    application_type,
    submitted_from: normalizeSubmittedMonth(submitted_from),
  })
  return `/?${params.toString()}`
}

function getBrowserStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) {
    return storage
  }
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function sanitizeOptionalText(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function normalizeStoredItem(candidate: unknown): WatchlistItem | null {
  if (!candidate || typeof candidate !== 'object') {
    return null
  }

  const record = candidate as Record<string, unknown>
  const location = record.location as ApplicationLocation
  const applicationType = record.application_type as ApplicationType

  if (
    !locationLabelMap.has(location) ||
    !applicationLabelMap.has(applicationType)
  ) {
    return null
  }

  if (
    typeof record.submitted_from !== 'string' ||
    !record.submitted_from.trim()
  ) {
    return null
  }

  const submittedFrom = normalizeSubmittedMonth(record.submitted_from)
  if (!MONTH_PATTERN.test(submittedFrom)) {
    return null
  }

  const id = buildWatchlistId({
    location,
    application_type: applicationType,
    submitted_from: submittedFrom,
  })

  return {
    id,
    location,
    locationLabel:
      sanitizeOptionalText(record.locationLabel) ??
      locationLabelMap.get(location) ??
      location,
    application_type: applicationType,
    applicationLabel:
      sanitizeOptionalText(record.applicationLabel) ??
      applicationLabelMap.get(applicationType) ??
      applicationType,
    submitted_from: submittedFrom,
    lastSeenReportingMonth: sanitizeOptionalText(record.lastSeenReportingMonth),
    lastSeenEstimate: sanitizeOptionalText(record.lastSeenEstimate),
    savedAt: sanitizeOptionalText(record.savedAt) ?? new Date(0).toISOString(),
  }
}

export function readWatchlist(storage?: StorageLike | null): WatchlistItem[] {
  const target = getBrowserStorage(storage)
  if (!target) return []

  try {
    const raw = target.getItem(WATCHLIST_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    const seen = new Set<string>()
    const validItems: WatchlistItem[] = []
    for (const entry of parsed) {
      const normalized = normalizeStoredItem(entry)
      if (normalized && !seen.has(normalized.id)) {
        seen.add(normalized.id)
        validItems.push(normalized)
      }
      if (validItems.length >= MAX_WATCHLIST_ITEMS) {
        break
      }
    }
    return validItems
  } catch {
    return []
  }
}

export function writeWatchlist(
  items: WatchlistItem[],
  storage?: StorageLike | null
): boolean {
  const target = getBrowserStorage(storage)
  if (!target) return false

  try {
    target.setItem(
      WATCHLIST_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_WATCHLIST_ITEMS))
    )
    return true
  } catch {
    return false
  }
}

export async function requestPersistentStorage(
  nav?: PersistNavigatorLike | null
): Promise<boolean> {
  const target =
    nav !== undefined
      ? nav
      : typeof navigator !== 'undefined'
        ? (navigator as PersistNavigatorLike)
        : null

  if (!target?.storage || typeof target.storage.persist !== 'function') {
    return false
  }

  try {
    return Boolean(await target.storage.persist())
  } catch {
    return false
  }
}

export function upsertWatchlistItem(
  input: SaveWatchlistInput,
  storage?: StorageLike | null,
  nav?: PersistNavigatorLike | null
): WatchlistItem[] {
  const submittedFrom = normalizeSubmittedMonth(input.submitted_from)
  const id = buildWatchlistId({
    location: input.location,
    application_type: input.application_type,
    submitted_from: submittedFrom,
  })
  const existing = readWatchlist(storage)
  const previous = existing.find((item) => item.id === id)

  const nextItem: WatchlistItem = {
    id,
    location: input.location,
    locationLabel:
      input.locationLabel?.trim() ||
      locationLabelMap.get(input.location) ||
      input.location,
    application_type: input.application_type,
    applicationLabel:
      input.applicationLabel?.trim() ||
      applicationLabelMap.get(input.application_type) ||
      input.application_type,
    submitted_from: submittedFrom,
    lastSeenReportingMonth:
      input.lastSeenReportingMonth !== undefined
        ? sanitizeOptionalText(input.lastSeenReportingMonth)
        : (previous?.lastSeenReportingMonth ?? null),
    lastSeenEstimate:
      input.lastSeenEstimate !== undefined
        ? sanitizeOptionalText(input.lastSeenEstimate)
        : (previous?.lastSeenEstimate ?? null),
    savedAt: input.savedAt ?? new Date().toISOString(),
  }

  const nextList = [
    nextItem,
    ...existing.filter((item) => item.id !== id),
  ].slice(0, MAX_WATCHLIST_ITEMS)

  writeWatchlist(nextList, storage)
  void requestPersistentStorage(nav)
  return nextList
}

export function removeWatchlistItem(
  id: string,
  storage?: StorageLike | null
): WatchlistItem[] {
  const existing = readWatchlist(storage)
  const nextList = existing.filter((item) => item.id !== id)
  writeWatchlist(nextList, storage)
  return nextList
}

export function acknowledgeWatchlistSnapshot(
  id: string,
  snapshot: WatchlistSnapshot,
  storage?: StorageLike | null
): WatchlistItem[] {
  const existing = readWatchlist(storage)
  const nextList = existing.map((item) =>
    item.id === id
      ? {
          ...item,
          lastSeenReportingMonth:
            sanitizeOptionalText(snapshot.reportingMonth) ??
            item.lastSeenReportingMonth,
          lastSeenEstimate:
            sanitizeOptionalText(snapshot.estimate) ?? item.lastSeenEstimate,
        }
      : item
  )
  writeWatchlist(nextList, storage)
  return nextList
}

export function computeWatchlistDelta(
  item: Pick<WatchlistItem, 'lastSeenReportingMonth' | 'lastSeenEstimate'>,
  current: WatchlistSnapshot
): WatchlistDelta {
  const previousReportingMonth = sanitizeOptionalText(
    item.lastSeenReportingMonth
  )
  const currentReportingMonth = sanitizeOptionalText(current.reportingMonth)
  const previousEstimate = sanitizeOptionalText(item.lastSeenEstimate)
  const currentEstimate = sanitizeOptionalText(current.estimate)

  const reportingMonthChanged = Boolean(
    previousReportingMonth &&
      currentReportingMonth &&
      previousReportingMonth !== currentReportingMonth
  )
  const estimateChanged = Boolean(
    previousEstimate && currentEstimate && previousEstimate !== currentEstimate
  )
  const hasChanges = reportingMonthChanged || estimateChanged

  let summary: string | null = null
  if (estimateChanged && reportingMonthChanged) {
    summary = `Estimate moved from ${previousEstimate} to ${currentEstimate} (${currentReportingMonth} data)`
  } else if (estimateChanged) {
    summary = `Estimate moved from ${previousEstimate} to ${currentEstimate}`
  } else if (reportingMonthChanged) {
    summary = `New e-Stat release: ${currentReportingMonth} (was ${previousReportingMonth})`
  }

  return {
    hasChanges,
    reportingMonthChanged,
    estimateChanged,
    summary,
    previousReportingMonth,
    currentReportingMonth,
    previousEstimate,
    currentEstimate,
  }
}
