import path from 'node:path'

import { describe, expect, it, vi } from 'vitest'

import {
  resolveServerEntry,
  shouldEnableNewRelic,
  startServer,
} from '@/scripts/start-server.mjs'

describe('start-server runtime entrypoint', () => {
  it('enables New Relic only when ENVIRONMENT=production and NEW_RELIC_LICENSE_KEY is set', () => {
    expect(
      shouldEnableNewRelic({
        ENVIRONMENT: 'production',
        NEW_RELIC_LICENSE_KEY: 'nr-key-123',
      })
    ).toBe(true)

    expect(
      shouldEnableNewRelic({
        ENVIRONMENT: 'production',
        NEW_RELIC_LICENSE_KEY: '',
      })
    ).toBe(false)

    expect(
      shouldEnableNewRelic({
        ENVIRONMENT: 'production',
        NEW_RELIC_LICENSE_KEY: '   ',
      })
    ).toBe(false)

    expect(
      shouldEnableNewRelic({
        ENVIRONMENT: 'production',
      })
    ).toBe(false)

    expect(
      shouldEnableNewRelic({
        ENVIRONMENT: 'development',
        NEW_RELIC_LICENSE_KEY: 'nr-key-123',
      })
    ).toBe(false)

    expect(
      shouldEnableNewRelic({
        NEW_RELIC_LICENSE_KEY: 'nr-key-123',
      })
    ).toBe(false)
  })

  it('resolves the default server.js or an explicit server path relative to cwd', () => {
    expect(resolveServerEntry([], '/app')).toBe(
      path.resolve('/app', 'server.js')
    )
    expect(
      resolveServerEntry(['.next/standalone/server.js'], '/workspace')
    ).toBe(path.resolve('/workspace', '.next/standalone/server.js'))
  })

  it('starts server.js directly without loading newrelic when disabled', () => {
    const loadModule = vi.fn()

    startServer({
      args: ['server.js'],
      cwd: '/app',
      env: { NODE_ENV: 'production' },
      loadModule,
    })

    expect(loadModule.mock.calls).toEqual([[path.resolve('/app', 'server.js')]])
  })

  it('loads newrelic before server.js when production and license key are set', () => {
    const loadModule = vi.fn()

    startServer({
      args: ['.next/standalone/server.js'],
      cwd: '/workspace',
      env: {
        ENVIRONMENT: 'production',
        NEW_RELIC_LICENSE_KEY: 'nr-key-123',
      },
      loadModule,
    })

    expect(loadModule.mock.calls).toEqual([
      ['newrelic'],
      [path.resolve('/workspace', '.next/standalone/server.js')],
    ])
  })
})
