import { strict as assert } from 'node:assert'
import { execSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { watchablePath, watchTree } from '../../src/main/watch-tree'
import { check } from './harness'

/** The 8.3 short form of an existing Windows path (cmd's `%~s`); the path itself on a volume without short names. */
function shortPath(path: string): string {
  return execSync(`for %I in ("${path}") do @echo %~sI`, { encoding: 'utf8' }).trim()
}

await check('a folder written in 8.3 short names is watched by its long path', async () => {
  if (process.platform !== 'win32') return
  const dir = await mkdtemp(join(tmpdir(), 'vengeance-watch-tree-'))
  try {
    const written = shortPath(dir)
    assert.equal(watchablePath(written), realpathSync.native(dir))
    // Watched as written, the first change under such a folder aborted the whole process inside libuv.
    let changed = false
    const watcher = watchTree(
      written,
      () => true,
      () => {
        changed = true
      }
    )
    try {
      await writeFile(join(dir, 'first.jsonl'), '{}\n')
      const deadline = Date.now() + 5_000
      while (!changed) {
        if (Date.now() > deadline) throw new Error('Timed out waiting for a change in the folder')
        await new Promise((settle) => setTimeout(settle, 10))
      }
    } finally {
      watcher.close()
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
