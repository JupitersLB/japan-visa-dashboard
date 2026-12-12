'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { parseForecastSearchParams } from '../seo/seoConfig'

export type PushStatusPayload = {
  enabled: boolean
  vapid_public_key: string | null
  subscription_count: number
}

type BrowserPushCapabilities = {
  hydrated: boolean
  iosNonStandalone: boolean
  pushSupported: boolean
  permission: NotificationPermission
}

type CapabilityWindow = {
  Notification?: typeof Notification
  PushManager?: unknown
  matchMedia?: (query: string) => { matches: boolean }
}

type CapabilityNavigator = {
  userAgent?: string
  maxTouchPoints?: number
  standalone?: boolean
  serviceWorker?: unknown
}

const SERVER_CAPABILITIES: BrowserPushCapabilities = {
  hydrated: false,
  iosNonStandalone: false,
  pushSupported: false,
  permission: 'default',
}

let cachedCapabilities: BrowserPushCapabilities | null = null

export function isPushSupported(
  win?: CapabilityWindow | null,
  nav?: CapabilityNavigator | null
): boolean {
  const targetWin =
    win !== undefined
      ? win
      : typeof window !== 'undefined'
        ? (window as unknown as CapabilityWindow)
        : null
  const targetNav =
    nav !== undefined
      ? nav
      : typeof navigator !== 'undefined'
        ? (navigator as unknown as CapabilityNavigator)
        : null

  if (!targetWin || !targetNav) return false

  return Boolean(
    'Notification' in targetWin &&
      'PushManager' in targetWin &&
      'serviceWorker' in targetNav &&
      targetWin.Notification &&
      targetWin.PushManager &&
      targetNav.serviceWorker
  )
}

export function isIosNonStandalone(
  win?: CapabilityWindow | null,
  nav?: CapabilityNavigator | null
): boolean {
  const targetWin =
    win !== undefined
      ? win
      : typeof window !== 'undefined'
        ? (window as unknown as CapabilityWindow)
        : null
  const targetNav =
    nav !== undefined
      ? nav
      : typeof navigator !== 'undefined'
        ? (navigator as unknown as CapabilityNavigator)
        : null

  if (!targetWin || !targetNav) return false

  const ua = targetNav.userAgent ?? ''
  const isIosDevice =
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && (targetNav.maxTouchPoints ?? 0) > 1)

  if (!isIosDevice) return false

  const standaloneMedia = Boolean(
    typeof targetWin.matchMedia === 'function' &&
      targetWin.matchMedia('(display-mode: standalone)').matches
  )
  const standaloneNavigator = Boolean(targetNav.standalone)

  return !(standaloneMedia || standaloneNavigator)
}

export function urlBase64ToUint8Array(
  base64String: string
): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData =
    typeof atob === 'function'
      ? atob(base64)
      : Buffer.from(base64, 'base64').toString('binary')
  const buffer = new ArrayBuffer(rawData.length)
  const outputArray = new Uint8Array(buffer)
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

function subscribeCapabilities(callback: () => void) {
  const mediaQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)')
      : null
  mediaQuery?.addEventListener?.('change', callback)
  return () => {
    mediaQuery?.removeEventListener?.('change', callback)
  }
}

function getCapabilitiesSnapshot(): BrowserPushCapabilities {
  if (typeof window === 'undefined') return SERVER_CAPABILITIES
  const iosNonStandalone = isIosNonStandalone()
  const pushSupported = isPushSupported()
  const permission: NotificationPermission =
    'Notification' in window && window.Notification
      ? window.Notification.permission
      : 'default'

  if (
    cachedCapabilities &&
    cachedCapabilities.hydrated &&
    cachedCapabilities.iosNonStandalone === iosNonStandalone &&
    cachedCapabilities.pushSupported === pushSupported &&
    cachedCapabilities.permission === permission
  ) {
    return cachedCapabilities
  }

  cachedCapabilities = {
    hydrated: true,
    iosNonStandalone,
    pushSupported,
    permission,
  }
  return cachedCapabilities
}

function getServerCapabilitiesSnapshot(): BrowserPushCapabilities {
  return SERVER_CAPABILITIES
}

const DEFAULT_STATUS: PushStatusPayload = {
  enabled: false,
  vapid_public_key: null,
  subscription_count: 0,
}

export function PushAlertsCard() {
  const capabilities = useSyncExternalStore(
    subscribeCapabilities,
    getCapabilitiesSnapshot,
    getServerCapabilitiesSnapshot
  )
  const [status, setStatus] = useState<PushStatusPayload>(DEFAULT_STATUS)
  const [statusLoaded, setStatusLoaded] = useState(false)
  const [subscriptionEndpoint, setSubscriptionEndpoint] = useState<
    string | null
  >(null)
  const [permissionOverride, setPermissionOverride] =
    useState<NotificationPermission | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const permission = permissionOverride ?? capabilities.permission

  useEffect(() => {
    if (typeof window === 'undefined') return
    let cancelled = false
    const controller = new AbortController()

    const loadState = async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (!cancelled) setStatusLoaded(true)
        return
      }

      try {
        const response = await fetch('/api/push/status', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (response.ok) {
          const data = (await response.json()) as Partial<PushStatusPayload>
          if (!cancelled) {
            setStatus({
              enabled: Boolean(data.enabled),
              vapid_public_key:
                typeof data.vapid_public_key === 'string' &&
                data.vapid_public_key
                  ? data.vapid_public_key
                  : null,
              subscription_count:
                typeof data.subscription_count === 'number'
                  ? data.subscription_count
                  : 0,
            })
          }
        }
      } catch {
        // Keep disabled fallback cleanly when offline or unreachable.
      } finally {
        if (!cancelled) {
          setStatusLoaded(true)
        }
      }

      if (isPushSupported()) {
        try {
          const registration =
            await navigator.serviceWorker.getRegistration('/')
          const existing = await registration?.pushManager?.getSubscription()
          if (!cancelled && existing?.endpoint) {
            setSubscriptionEndpoint(existing.endpoint)
          }
        } catch {
          // Ignore service worker lookup errors in restricted browser contexts.
        }
      }
    }

    void loadState()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [])

  const handleEnableAlerts = async () => {
    if (
      isWorking ||
      !status.enabled ||
      !status.vapid_public_key ||
      !capabilities.pushSupported ||
      capabilities.iosNonStandalone
    ) {
      return
    }

    setIsWorking(true)
    setFeedback(null)

    try {
      const nextPermission = await Notification.requestPermission()
      setPermissionOverride(nextPermission)

      if (nextPermission !== 'granted') {
        setFeedback(
          nextPermission === 'denied'
            ? 'Notifications are blocked in your browser settings.'
            : 'Notification permission was dismissed.'
        )
        return
      }

      const registration = await navigator.serviceWorker.ready
      const existing = await registration.pushManager.getSubscription()
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(status.vapid_public_key),
        }))

      const serialized = subscription.toJSON()
      const endpoint = serialized.endpoint ?? subscription.endpoint
      const p256dh = serialized.keys?.p256dh
      const auth = serialized.keys?.auth

      if (!endpoint || !p256dh || !auth) {
        setFeedback('Could not read push subscription keys from this browser.')
        return
      }

      const parsedParams = parseForecastSearchParams(window.location.search)
      const response = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint,
          keys: { p256dh, auth },
          location: parsedParams.location?.value ?? 'tokyo',
          application_type:
            parsedParams.applicationType?.value ?? 'permanent_residence',
        }),
      })

      if (!response.ok) {
        setFeedback('Unable to register monthly alerts right now.')
        return
      }

      setSubscriptionEndpoint(endpoint)
      setFeedback('Monthly e-Stat alerts enabled for this device.')
    } catch {
      setFeedback('Unable to enable monthly alerts in this browser.')
    } finally {
      setIsWorking(false)
    }
  }

  const handleDisableAlerts = async () => {
    if (isWorking) return
    setIsWorking(true)
    setFeedback(null)

    try {
      let endpoint = subscriptionEndpoint
      if (capabilities.pushSupported) {
        const registration = await navigator.serviceWorker.getRegistration('/')
        const existing = await registration?.pushManager?.getSubscription()
        if (existing) {
          endpoint = existing.endpoint
          await existing.unsubscribe().catch(() => false)
        }
      }

      if (endpoint) {
        await fetch('/api/push/subscribe', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint }),
        })
      }

      setSubscriptionEndpoint(null)
      setFeedback('Monthly alerts disabled.')
    } catch {
      setFeedback('Unable to disable alerts right now.')
    } finally {
      setIsWorking(false)
    }
  }

  const isSubscribed = Boolean(subscriptionEndpoint)
  const canSubscribe = Boolean(
    capabilities.hydrated &&
      !capabilities.iosNonStandalone &&
      capabilities.pushSupported &&
      statusLoaded &&
      status.enabled &&
      status.vapid_public_key
  )

  return (
    <section
      className="workspace-panel pwa-push-card"
      aria-labelledby="pwa-push-heading"
      data-testid="pwa-push-card"
    >
      <div className="pwa-push-content">
        <div className="pwa-push-copy">
          <h2 id="pwa-push-heading" className="pwa-section-title">
            Monthly e-Stat Release Alerts
          </h2>
          <p className="pwa-push-description">
            Get one notification each month when the Immigration Services Agency
            publishes new e-Stat processing statistics.
          </p>
        </div>

        <div className="pwa-push-controls">
          {capabilities.hydrated && capabilities.iosNonStandalone ? (
            <p className="pwa-push-note" data-testid="pwa-push-ios-hint">
              Add to Home Screen first to enable monthly alerts on iOS.
            </p>
          ) : capabilities.hydrated && !capabilities.pushSupported ? (
            <p className="pwa-push-note" data-testid="pwa-push-unsupported">
              Web push alerts are not supported in this browser.
            </p>
          ) : !statusLoaded ? (
            <p className="pwa-push-note" data-testid="pwa-push-loading">
              Checking monthly alert availability…
            </p>
          ) : !status.enabled || !status.vapid_public_key ? (
            <p className="pwa-push-note" data-testid="pwa-push-unavailable">
              Monthly push alerts activate automatically once VAPID keys are
              configured.
            </p>
          ) : isSubscribed ? (
            <div className="pwa-push-active-group">
              <span
                className="pwa-push-status-pill"
                data-testid="pwa-push-subscribed-badge"
              >
                Alerts enabled
              </span>
              <button
                type="button"
                className="pwa-action-button"
                data-testid="pwa-push-disable"
                disabled={isWorking}
                onClick={() => void handleDisableAlerts()}
              >
                {isWorking ? 'Updating…' : 'Disable alerts'}
              </button>
            </div>
          ) : permission === 'denied' ? (
            <p className="pwa-push-note" data-testid="pwa-push-denied">
              Notifications are blocked in your browser settings. Allow
              notifications for this site to enable monthly alerts.
            </p>
          ) : (
            <button
              type="button"
              className="pwa-action-button pwa-action-button-primary"
              data-testid="pwa-push-enable"
              disabled={isWorking || !canSubscribe}
              onClick={() => void handleEnableAlerts()}
            >
              {isWorking ? 'Enabling…' : 'Enable monthly alerts'}
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <p
          className="pwa-push-feedback"
          role="status"
          aria-live="polite"
          data-testid="pwa-push-feedback"
        >
          {feedback}
        </p>
      )}
    </section>
  )
}
