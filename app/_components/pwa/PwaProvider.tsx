'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { OfflineBanner } from './OfflineBanner'

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

interface PwaContextValue {
  canInstall: boolean
  isInstalled: boolean
  isOffline: boolean
  isPrompting: boolean
  promptInstall: () => Promise<void>
}

const defaultPwaContext: PwaContextValue = {
  canInstall: false,
  isInstalled: false,
  isOffline: false,
  isPrompting: false,
  promptInstall: async () => {},
}

const PwaContext = createContext<PwaContextValue>(defaultPwaContext)

export const usePwa = () => useContext(PwaContext)

const subscribeOnlineStatus = (callback: () => void) => {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

const getOfflineSnapshot = () => !window.navigator.onLine
const getServerFalseSnapshot = () => false

const isRunningStandalone = () => {
  const standaloneMedia =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches
  const navigatorStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone
  )
  return standaloneMedia || navigatorStandalone
}

const subscribeStandaloneMode = (callback: () => void) => {
  window.addEventListener('appinstalled', callback)
  const mediaQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)')
      : null
  mediaQuery?.addEventListener?.('change', callback)
  return () => {
    window.removeEventListener('appinstalled', callback)
    mediaQuery?.removeEventListener?.('change', callback)
  }
}

export const PwaProvider = ({ children }: { children: ReactNode }) => {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [installedInSession, setInstalledInSession] = useState(false)
  const [isPrompting, setIsPrompting] = useState(false)

  const isOffline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOfflineSnapshot,
    getServerFalseSnapshot
  )
  const isStandalone = useSyncExternalStore(
    subscribeStandaloneMode,
    isRunningStandalone,
    getServerFalseSnapshot
  )
  const isInstalled = isStandalone || installedInSession

  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
    }
    const handleAppInstalled = () => {
      setInstallPrompt(null)
      setInstalledInSession(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    const registerServiceWorker = () => {
      if (!('serviceWorker' in window.navigator)) return
      window.navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .catch(() => {
          // Ignore registration errors in unsupported or restricted environments.
        })
    }

    let loadListenerAttached = false
    if ('serviceWorker' in window.navigator) {
      if (document.readyState === 'complete') {
        registerServiceWorker()
      } else {
        loadListenerAttached = true
        window.addEventListener('load', registerServiceWorker, { once: true })
      }
    }

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      )
      window.removeEventListener('appinstalled', handleAppInstalled)
      if (loadListenerAttached) {
        window.removeEventListener('load', registerServiceWorker)
      }
    }
  }, [])

  const promptInstall = useCallback(async () => {
    if (!installPrompt || isPrompting) return
    setIsPrompting(true)
    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice.outcome === 'accepted') {
        setInstalledInSession(true)
      }
    } catch {
      // Ignore cancelled or unavailable install prompts.
    } finally {
      setInstallPrompt(null)
      setIsPrompting(false)
    }
  }, [installPrompt, isPrompting])

  const value = useMemo<PwaContextValue>(
    () => ({
      canInstall: Boolean(installPrompt) && !isInstalled,
      isInstalled,
      isOffline,
      isPrompting,
      promptInstall,
    }),
    [installPrompt, isInstalled, isOffline, isPrompting, promptInstall]
  )

  return (
    <PwaContext.Provider value={value}>
      <OfflineBanner isOffline={isOffline} />
      {children}
    </PwaContext.Provider>
  )
}
