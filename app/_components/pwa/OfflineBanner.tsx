'use client'

export const OfflineBanner = ({ isOffline }: { isOffline: boolean }) => {
  if (!isOffline) return null

  return (
    <div
      className="pwa-offline-banner"
      role="status"
      aria-live="polite"
      data-testid="pwa-offline-banner"
    >
      <div className="forecast-container pwa-offline-banner-inner">
        <span className="pwa-offline-dot" aria-hidden="true" />
        <span>
          You are offline. Cached forecasts remain viewable where available.
        </span>
      </div>
    </div>
  )
}
