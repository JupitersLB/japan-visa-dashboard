'use client'

import { usePwa } from './PwaProvider'

export const PwaInstallButton = () => {
  const { canInstall, isPrompting, promptInstall } = usePwa()

  if (!canInstall) return null

  return (
    <button
      type="button"
      className="pwa-install-button"
      onClick={() => void promptInstall()}
      disabled={isPrompting}
      aria-label="Install Japan Visa Predictions app"
      data-testid="pwa-install-button"
    >
      <svg
        className="pwa-install-icon"
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8 2.25v7.5m0 0 3-3m-3 3-3-3M3 12.75h10"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>Install app</span>
    </button>
  )
}
