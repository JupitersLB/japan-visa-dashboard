'use client'

export const RetryButton = () => (
  <button
    type="button"
    className="forecast-submit pwa-offline-retry"
    onClick={() => window.location.reload()}
  >
    Try again
  </button>
)
