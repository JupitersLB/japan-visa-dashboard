import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

// Next traces static imports. New Relic discovers instrumentation modules at runtime,
// so add its complete production dependency tree to the traced standalone server.
const [project] = JSON.parse(
  execFileSync('pnpm', ['list', '--prod', '--json', '--depth', 'Infinity'], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  })
)
const modules = 'node_modules'
const store = path.resolve(modules, '.pnpm')
const output = path.resolve('.next/standalone', modules)
const packages = new Set()

function collect(dependency) {
  const directory = path.relative(store, dependency.path).split(path.sep)[0]
  if (!directory || directory === '..') {
    throw new Error(`Unexpected pnpm package path: ${dependency.path}`)
  }
  packages.add(path.join(store, directory))
  const children = {
    ...dependency.dependencies,
    ...dependency.optionalDependencies,
  }
  for (const child of Object.values(children)) collect(child)
}

collect(project.dependencies.newrelic)
mkdirSync(path.join(output, '.pnpm'), { recursive: true })
execFileSync('cp', ['-a', ...packages, path.join(output, '.pnpm')])
execFileSync('cp', ['-a', path.join(modules, 'newrelic'), output])
