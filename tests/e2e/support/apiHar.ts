import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type Page } from '@playwright/test'

const apiHarPattern = /\/api\/(?:meta\/latest|predictions)(?:\?|$)/
const recordedOrigin = 'http://127.0.0.1:3100'

type HarMode = 'record' | 'update' | undefined

const harPath = (name: string) =>
  join(process.cwd(), 'tests/e2e/hars', `${name}.har`)

const replayHarPath = (name: string) => {
  const sourcePath = harPath(name)
  const port = process.env.PLAYWRIGHT_PORT || '3100'
  if (port === '3100') return sourcePath

  const targetOrigin = `http://127.0.0.1:${port}`
  const rewrittenPath = join(
    tmpdir(),
    `jp-visa-${name}-${port}-${process.pid}.har`
  )
  const rewrittenContent = readFileSync(sourcePath, 'utf8').replaceAll(
    recordedOrigin,
    targetOrigin
  )
  writeFileSync(rewrittenPath, rewrittenContent, 'utf8')
  return rewrittenPath
}

const validateHarMode = (name: string, path: string, mode: HarMode) => {
  if (
    process.env.PLAYWRIGHT_HAR_NAME &&
    process.env.PLAYWRIGHT_HAR_NAME !== name
  ) {
    throw new Error(
      `HAR test "${name}" cannot run while PLAYWRIGHT_HAR_NAME=${process.env.PLAYWRIGHT_HAR_NAME}`
    )
  }

  if (mode === 'record' && existsSync(path)) {
    throw new Error(`${path} already exists. Use e2e-har-update to refresh it.`)
  }

  if (mode === 'update' && !existsSync(path)) {
    throw new Error(`${path} does not exist. Use e2e-har-record to create it.`)
  }

  if (!mode && !existsSync(path)) {
    throw new Error(`${path} does not exist. Run make e2e-har-record first.`)
  }
}

export const applyApiHar = async (
  page: Page,
  name: string,
  startupHar?: string
) => {
  const mode = process.env.PLAYWRIGHT_HAR_MODE as HarMode
  const path = harPath(name)

  validateHarMode(name, path, mode)

  if (!mode && startupHar) {
    const startupPath = harPath(startupHar)
    if (!existsSync(startupPath))
      throw new Error(`Missing startup HAR ${startupPath}`)
    await page.routeFromHAR(replayHarPath(startupHar), { url: apiHarPattern })
  }

  await page.routeFromHAR(mode ? path : replayHarPath(name), {
    notFound: mode || startupHar ? 'fallback' : 'abort',
    update: Boolean(mode),
    updateContent: 'embed',
    updateMode: 'minimal',
    url: apiHarPattern,
  })
}
