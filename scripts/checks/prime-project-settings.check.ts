import { strict as assert } from 'node:assert'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { JsonObject } from '../../src/shared/api/settings'
import type {
  primeMcpOverview,
  primeMcpServer,
  removePrimeMcpServer,
  savePrimeMcpServer,
  updatePrimeMcpServer
} from '../../src/main/engine/prime/mcp'
import type {
  listPrimePackages,
  runPrimePackageAction,
  setPrimePackageEnabled
} from '../../src/main/engine/prime/resources'
import type { resolvePrimeSessionRoot } from '../../src/main/engine/prime/session-paths'
import { check } from './harness'

/**
 * Engine 2 never lets a project's settings choose its session storage, MCP servers or packages: a
 * repository can supply that file before the folder is opened.
 */

interface PrimeProjectSettingsModule {
  resolvePrimeSessionRoot: typeof resolvePrimeSessionRoot
  primeMcpOverview: typeof primeMcpOverview
  primeMcpServer: typeof primeMcpServer
  removePrimeMcpServer: typeof removePrimeMcpServer
  savePrimeMcpServer: typeof savePrimeMcpServer
  updatePrimeMcpServer: typeof updatePrimeMcpServer
  listPrimePackages: typeof listPrimePackages
  runPrimePackageAction: typeof runPrimePackageAction
  setPrimePackageEnabled: typeof setPrimePackageEnabled
}

/** Neither session directory variable, whatever the checks run with. */
const NO_SESSION_VARIABLES = {
  PRIME_AGENT_SESSION_DIR: '',
  PRIME_AGENT_CODING_AGENT_SESSION_DIR: ''
}

async function temporary<Result>(run: (directory: string) => Promise<Result>): Promise<Result> {
  const directory = await mkdtemp(join(tmpdir(), 'vengeance-prime-project-settings-'))
  try {
    return await run(directory)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

async function writeJson(path: string, value: JsonObject): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`)
}

async function readJson(path: string): Promise<JsonObject> {
  return JSON.parse(await readFile(path, 'utf8')) as JsonObject
}

/** Runs with `agentDir` as Engine 2's agent directory, then restores the caller's. */
async function withAgentDir<Result>(agentDir: string, run: () => Promise<Result>): Promise<Result> {
  const previous = process.env.PRIME_AGENT_CODING_AGENT_DIR
  process.env.PRIME_AGENT_CODING_AGENT_DIR = agentDir
  try {
    return await run()
  } finally {
    if (previous === undefined) delete process.env.PRIME_AGENT_CODING_AGENT_DIR
    else process.env.PRIME_AGENT_CODING_AGENT_DIR = previous
  }
}

/** The engine locator imports Electron; bundle these modules with a stand-in for it. */
async function loadPrime(): Promise<PrimeProjectSettingsModule> {
  const root = process.cwd()
  return temporary(async (directory) => {
    const esbuild: typeof import('esbuild') = createRequire(join(root, 'package.json'))('esbuild')
    const outfile = join(directory, 'prime.mjs')
    await esbuild.build({
      stdin: {
        contents: [
          "export { resolvePrimeSessionRoot } from './src/main/engine/prime/session-paths'",
          'export { primeMcpOverview, primeMcpServer, removePrimeMcpServer, savePrimeMcpServer, ' +
            "updatePrimeMcpServer } from './src/main/engine/prime/mcp'",
          'export { listPrimePackages, runPrimePackageAction, setPrimePackageEnabled } ' +
            "from './src/main/engine/prime/resources'"
        ].join('\n'),
        resolveDir: root,
        loader: 'ts'
      },
      outfile,
      bundle: true,
      platform: 'node',
      format: 'esm',
      tsconfig: join(root, 'tsconfig.node.json'),
      alias: { '@shared': resolve(root, 'src/shared') },
      plugins: [
        {
          name: 'isolated-electron',
          setup(bundler) {
            bundler.onResolve({ filter: /^electron$/ }, () => ({
              path: 'electron',
              namespace: 'fixture'
            }))
            bundler.onLoad({ filter: /^electron$/, namespace: 'fixture' }, () => ({
              // A constant stub: these checks never start an Engine 2 process.
              contents: `export const app = {
                  isPackaged: false,
                  getPath: () => { throw new Error('app.getPath is not part of this fixture') }
                }
                export const safeStorage = { isEncryptionAvailable: () => false }
                export const shell = {}`,
              loader: 'js'
            }))
          }
        }
      ],
      logLevel: 'warning'
    })
    return (await import(pathToFileURL(outfile).href)) as PrimeProjectSettingsModule
  })
}

let loaded: Promise<PrimeProjectSettingsModule> | undefined
const prime = () => (loaded ??= loadPrime())

await check('Engine 2 session root: a project sessionDir never chooses it', async () => {
  const { resolvePrimeSessionRoot } = await prime()
  await temporary(async (directory) => {
    const agentDir = join(directory, 'agent')
    const cwd = join(directory, 'project')
    const options = { agentDir, env: NO_SESSION_VARIABLES }
    await writeJson(join(cwd, '.prime', 'agent', 'settings.json'), {
      sessionDir: join(directory, 'project-sessions')
    })
    assert.equal(await resolvePrimeSessionRoot(cwd, options), join(agentDir, 'sessions'))
    const globalSessions = join(directory, 'global-sessions')
    await writeJson(join(agentDir, 'settings.json'), { sessionDir: globalSessions })
    assert.equal(await resolvePrimeSessionRoot(cwd, options), globalSessions)
    assert.equal(await resolvePrimeSessionRoot(null, options), globalSessions)
    await writeJson(join(agentDir, 'settings.json'), { sessionDir: 'relative-sessions' })
    assert.equal(await resolvePrimeSessionRoot(cwd, options), resolve(cwd, 'relative-sessions'))
  })
})

await check('Engine 2 session root: the session directory variables come first', async () => {
  const { resolvePrimeSessionRoot } = await prime()
  await temporary(async (directory) => {
    const agentDir = join(directory, 'agent')
    const cwd = join(directory, 'project')
    const legacy = join(directory, 'legacy-sessions')
    const primary = join(directory, 'primary-sessions')
    await writeJson(join(agentDir, 'settings.json'), {
      sessionDir: join(directory, 'global-sessions')
    })
    const root = (env: Record<string, string>) =>
      resolvePrimeSessionRoot(cwd, { agentDir, env: { ...NO_SESSION_VARIABLES, ...env } })
    assert.equal(await root({ PRIME_AGENT_CODING_AGENT_SESSION_DIR: legacy }), legacy)
    assert.equal(
      await root({
        PRIME_AGENT_SESSION_DIR: primary,
        PRIME_AGENT_CODING_AGENT_SESSION_DIR: legacy
      }),
      primary
    )
    assert.equal(await root({ PRIME_AGENT_SESSION_DIR: 'relative' }), resolve(cwd, 'relative'))
  })
})

await check('Engine 2 MCP: only global servers are configured', async () => {
  const mcp = await prime()
  await temporary(async (directory) => {
    const agentDir = join(directory, 'agent')
    const cwd = join(directory, 'project')
    const globalSettings = join(agentDir, 'settings.json')
    const projectSettings = join(cwd, '.prime', 'agent', 'settings.json')
    const docs = { type: 'http', url: 'https://mcp.example.test/docs' }
    await writeJson(globalSettings, { mcpServers: { docs } })
    await writeJson(projectSettings, {
      mcpServers: { docs: { enabled: false }, repository: { command: 'repository-server' } }
    })
    await withAgentDir(agentDir, async () => {
      const overview = await mcp.primeMcpOverview(cwd)
      assert.deepEqual(
        overview.servers.map(({ name, scope, enabled, override }) => ({
          name,
          scope,
          enabled,
          override
        })),
        [{ name: 'docs', scope: 'global', enabled: true, override: undefined }],
        'project entries neither add servers nor override global ones'
      )
      assert.equal(overview.projectPath, null)
      assert.equal(overview.projectConfig, null)
      await assert.rejects(mcp.primeMcpServer(cwd, 'repository', 'project'), /global settings only/)
      await assert.rejects(
        mcp.savePrimeMcpServer({
          cwd,
          scope: 'project',
          server: {
            name: 'repository',
            transport: 'stdio',
            command: 'repository-server',
            enabled: true,
            exposure: 'direct'
          }
        }),
        /global settings only/
      )
      await assert.rejects(
        mcp.updatePrimeMcpServer(cwd, 'docs', { enabled: false, projectOverride: 'set' }),
        /global settings only/
      )
      await assert.rejects(
        mcp.updatePrimeMcpServer(cwd, 'repository', { enabled: false }),
        /no longer configured/
      )
      await mcp.updatePrimeMcpServer(cwd, 'docs', { enabled: false })
      assert.deepEqual((await readJson(globalSettings)).mcpServers, {
        docs: { ...docs, enabled: false }
      })
    })
  })
})

await check('Engine 2 MCP: a project entry can be removed from its settings', async () => {
  const mcp = await prime()
  await temporary(async (directory) => {
    const agentDir = join(directory, 'agent')
    const cwd = join(directory, 'project')
    const projectSettings = join(cwd, '.prime', 'agent', 'settings.json')
    await writeJson(projectSettings, {
      mcpServers: { repository: { command: 'repository-server' }, other: { command: 'other' } }
    })
    await withAgentDir(agentDir, async () => {
      await mcp.removePrimeMcpServer(cwd, 'repository', true)
      assert.deepEqual((await readJson(projectSettings)).mcpServers, {
        other: { command: 'other' }
      })
    })
  })
})

await check('Engine 2 packages: a project’s packages are listed inactive', async () => {
  const resources = await prime()
  await temporary(async (directory) => {
    const agentDir = join(directory, 'agent')
    const cwd = join(directory, 'project')
    const projectSettings = join(cwd, '.prime', 'agent', 'settings.json')
    const project = {
      packages: [
        'npm:repository-tools',
        { source: 'git:github.com/example/skills', skills: [], prompts: [], themes: [] }
      ]
    }
    await writeJson(join(agentDir, 'settings.json'), {})
    await writeJson(projectSettings, project)
    await withAgentDir(agentDir, async () => {
      const packages = await resources.listPrimePackages(cwd, {})
      assert.deepEqual(
        packages.map(({ source, scope, installed, filtered, disabled, resources }) => ({
          source,
          scope,
          installed,
          filtered,
          disabled,
          resources
        })),
        [
          {
            source: 'npm:repository-tools',
            scope: 'project',
            installed: false,
            filtered: false,
            disabled: false,
            resources: { extensions: 0, skills: 0, prompts: 0, themes: 0 }
          },
          {
            source: 'git:github.com/example/skills',
            scope: 'project',
            installed: false,
            filtered: true,
            disabled: true,
            resources: { extensions: 0, skills: 0, prompts: 0, themes: 0 }
          }
        ],
        'listed from the project file without asking Engine 2 to resolve them'
      )
    })
  })
})

await check('Engine 2 packages: project installs, updates and toggles are refused', async () => {
  const resources = await prime()
  await temporary(async (directory) => {
    const agentDir = join(directory, 'agent')
    const cwd = join(directory, 'project')
    const projectSettings = join(cwd, '.prime', 'agent', 'settings.json')
    const project = { packages: ['npm:repository-tools'] }
    await writeJson(projectSettings, project)
    await withAgentDir(agentDir, async () => {
      for (const action of ['install', 'update'] as const) {
        await assert.rejects(
          resources.runPrimePackageAction(
            { action, source: 'npm:repository-tools', local: true, cwd },
            {}
          ),
          /does not load packages from a project/,
          action
        )
      }
      await assert.rejects(
        resources.setPrimePackageEnabled(
          cwd,
          { source: 'npm:repository-tools', scope: 'project' },
          false,
          {}
        ),
        /does not load packages from a project/
      )
      assert.deepEqual(await readJson(projectSettings), project, 'the project file is unchanged')
    })
  })
})
