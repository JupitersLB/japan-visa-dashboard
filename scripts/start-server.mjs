import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const shouldEnableNewRelic = (env = process.env) =>
  env.ENVIRONMENT === 'production' && Boolean(env.NEW_RELIC_LICENSE_KEY?.trim())

export const resolveServerEntry = (
  args = process.argv.slice(2),
  cwd = process.cwd()
) => path.resolve(cwd, args[0] || 'server.js')

export const startServer = ({
  args = process.argv.slice(2),
  cwd = process.cwd(),
  env = process.env,
  loadModule,
} = {}) => {
  const serverEntry = resolveServerEntry(args, cwd)
  const load = loadModule ?? createRequire(serverEntry)

  if (shouldEnableNewRelic(env)) {
    load('newrelic')
  }

  return load(serverEntry)
}

const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isMainModule) {
  startServer()
}
