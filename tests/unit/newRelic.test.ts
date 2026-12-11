import { PHASE_PRODUCTION_BUILD } from 'next/constants'
import { afterEach, describe, expect, it, vi } from 'vitest'

const originalEnv = process.env

const importNewRelicHelper = async () => {
  vi.resetModules()
  return import('@/utils/newRelic')
}

afterEach(() => {
  process.env = originalEnv
  vi.doUnmock('newrelic')
  vi.useRealTimers()
})

describe('getNewRelicBrowserTimingHeader', () => {
  it('returns an empty string without loading newrelic when disabled', async () => {
    process.env = {
      ...originalEnv,
      NODE_ENV: 'production',
      NEW_RELIC_LICENSE_KEY: '',
      NEW_RELIC_APP_NAME: 'jp-visa-front',
    }
    const loadSpy = vi.fn()
    vi.doMock('newrelic', () => {
      loadSpy()
      return { default: { getBrowserTimingHeader: vi.fn() } }
    })

    const { getNewRelicBrowserTimingHeader, isNewRelicBrowserTimingEnabled } =
      await importNewRelicHelper()

    expect(isNewRelicBrowserTimingEnabled).toBe(false)
    await expect(getNewRelicBrowserTimingHeader()).resolves.toBe('')
    expect(loadSpy).not.toHaveBeenCalled()
  })

  it('stays disabled during the Next.js production build phase', async () => {
    process.env = {
      ...originalEnv,
      NODE_ENV: 'production',
      NEXT_PHASE: PHASE_PRODUCTION_BUILD,
      NEW_RELIC_LICENSE_KEY: 'test-license-key',
      NEW_RELIC_APP_NAME: 'jp-visa-front',
    }

    const { getNewRelicBrowserTimingHeader, isNewRelicBrowserTimingEnabled } =
      await importNewRelicHelper()

    expect(isNewRelicBrowserTimingEnabled).toBe(false)
    await expect(getNewRelicBrowserTimingHeader()).resolves.toBe('')
  })

  it('returns an empty string immediately when the collector is not connected yet', async () => {
    process.env = {
      ...originalEnv,
      NODE_ENV: 'production',
      NEXT_PHASE: '',
      NEW_RELIC_LICENSE_KEY: 'test-license-key',
      NEW_RELIC_APP_NAME: 'jp-visa-front',
    }
    const getBrowserTimingHeader = vi.fn(() => '<nr-script />')
    const on = vi.fn()
    vi.doMock('newrelic', () => ({
      default: {
        agent: {
          collector: { isConnected: () => false },
          on,
        },
        getBrowserTimingHeader,
      },
    }))

    vi.useFakeTimers()
    const { getNewRelicBrowserTimingHeader, isNewRelicBrowserTimingEnabled } =
      await importNewRelicHelper()

    expect(isNewRelicBrowserTimingEnabled).toBe(true)
    await expect(getNewRelicBrowserTimingHeader()).resolves.toBe('')
    expect(vi.getTimerCount()).toBe(0)
    expect(on).not.toHaveBeenCalled()
    expect(getBrowserTimingHeader).not.toHaveBeenCalled()
  })

  it('returns the browser timing header when the collector is connected', async () => {
    process.env = {
      ...originalEnv,
      NODE_ENV: 'production',
      NEXT_PHASE: '',
      NEW_RELIC_LICENSE_KEY: 'test-license-key',
      NEW_RELIC_APP_NAME: 'jp-visa-front',
    }
    const getBrowserTimingHeader = vi.fn(() => 'window.NREUM={};')
    vi.doMock('newrelic', () => ({
      default: {
        agent: {
          collector: { isConnected: () => true },
        },
        getBrowserTimingHeader,
      },
    }))

    const { getNewRelicBrowserTimingHeader, isNewRelicBrowserTimingEnabled } =
      await importNewRelicHelper()

    expect(isNewRelicBrowserTimingEnabled).toBe(true)
    await expect(getNewRelicBrowserTimingHeader()).resolves.toBe(
      'window.NREUM={};'
    )
    expect(getBrowserTimingHeader).toHaveBeenCalledWith({
      hasToRemoveScriptWrapper: true,
      allowTransactionlessInjection: true,
    })
  })

  it('returns the browser timing header when agent connection state is unavailable', async () => {
    process.env = {
      ...originalEnv,
      NODE_ENV: 'production',
      NEXT_PHASE: '',
      NEW_RELIC_LICENSE_KEY: 'test-license-key',
      NEW_RELIC_APP_NAME: 'jp-visa-front',
    }
    const getBrowserTimingHeader = vi.fn(() => 'window.NREUM={};')
    vi.doMock('newrelic', () => ({
      default: {
        getBrowserTimingHeader,
      },
    }))

    const { getNewRelicBrowserTimingHeader } = await importNewRelicHelper()

    await expect(getNewRelicBrowserTimingHeader()).resolves.toBe(
      'window.NREUM={};'
    )
    expect(getBrowserTimingHeader).toHaveBeenCalledOnce()
  })
})
