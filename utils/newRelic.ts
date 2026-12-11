import { PHASE_PRODUCTION_BUILD } from 'next/constants'

type NewRelicAgent = {
  collector?: {
    isConnected?: () => boolean
  }
}

type NewRelicRuntime = {
  agent?: NewRelicAgent
  getBrowserTimingHeader: (options: {
    hasToRemoveScriptWrapper: boolean
    allowTransactionlessInjection: boolean
  }) => string
}

export const isNewRelicBrowserTimingEnabled =
  process.env.NODE_ENV === 'production' &&
  process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD &&
  Boolean(process.env.NEW_RELIC_LICENSE_KEY && process.env.NEW_RELIC_APP_NAME)

const loadNewRelic = async () => {
  const newrelic = await import('newrelic')
  return newrelic.default as unknown as NewRelicRuntime
}

export const getNewRelicBrowserTimingHeader = async () => {
  if (!isNewRelicBrowserTimingEnabled) return ''

  const newrelic = await loadNewRelic()
  if (newrelic.agent?.collector?.isConnected?.() === false) {
    return ''
  }

  return newrelic.getBrowserTimingHeader({
    hasToRemoveScriptWrapper: true,
    allowTransactionlessInjection: true,
  })
}
