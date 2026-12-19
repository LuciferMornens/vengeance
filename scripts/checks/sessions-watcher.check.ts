import { strict as assert } from 'node:assert'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { check } from './harness'

interface SessionsWatcher {
  watch(requested: string | string[]): void
  close(): void
}

type SessionsWatcherClass = new (onChange: (root: string) => void) => SessionsWatcher

/** Longest wait the bundled watcher sees, so its debounce and poll interval pass in a check. */
const FAST_TIMER_MS = 25

async function loadSessionsWatcher(): Promise<SessionsWatcherClass> {
  const root = process.cwd()
  const require = createRequire(join(root, 'package.json'))
  const esbuild: typeof import('esbuild') = require('esbuild')
  const bundled = await esbuild.build({
    entryPoints: [join(root, 'src', 'main', 'features', 'sessions', 'service.ts')],
    bundle: true,
    format: 'cjs',
    platform: 'node',
    write: false,
    external: ['electron'],
    alias: { '@shared': resolve(root, 'src', 'shared') }
  })
  const module = { exports: {} }
  runInNewContext(bundled.outputFiles[0]!.text, {
    module,
    exports: module.exports,
    require: (specifier: string) => (specifier === 'electron' ? {} : require(specifier)),
    process,
    console,
    Buffer,
    setTimeout: (run: () => void, ms: number) => setTimeout(run, Math.min(ms, FAST_TIMER_MS)),
    clearTimeout
  })
  return (module.exports as { SessionsWatcher: SessionsWatcherClass }).SessionsWatcher
}

async function until(condition: () => boolean, label: string): Promise<void> {
  const deadline = Date.now() + 5_000
  while (!condition()) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}`)
    await new Promise((settle) => setTimeout(settle, 10))
  }
}

await check('a sessions folder the engine creates later is followed once it is there', async () => {
  const SessionsWatcher = await loadSessionsWatcher()
  const dir = await mkdtemp(join(tmpdir(), 'vengeance-sessions-watcher-'))
  const root = join(dir, 'sessions')
  let changes = 0
  const watcher = new SessionsWatcher(() => changes++)
  try {
    // The engine creates its sessions folder with its first session file, not when a workspace opens.
    watcher.watch(root)
    await new Promise((settle) => setTimeout(settle, FAST_TIMER_MS * 8))
    assert.equal(changes, 0, 'nothing changes while the folder is missing')
    const folder = join(root, '--workspace--')
    await mkdir(folder, { recursive: true })
    await writeFile(join(folder, 'first.jsonl'), '{"type":"session"}\n')
    await until(() => changes > 0, 'the new folder and its first session')
    const seen = changes
    await writeFile(join(folder, 'second.jsonl'), '{"type":"session"}\n')
    await until(() => changes > seen, 'a later session in the folder')
  } finally {
    watcher.close()
    await rm(dir, { recursive: true, force: true })
  }
})
