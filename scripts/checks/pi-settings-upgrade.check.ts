import { strict as assert } from 'node:assert'
import type { JsonObject, SettingsSnapshot } from '@shared/api/settings'
import { legacySettingValue, migrateLegacySettings } from '@shared/api/settings-schema'
import { validateSettings } from '../../src/main/features/settings/validate'
import { changedSettings } from '../../src/renderer/features/settings/values'
import { check } from './harness'

const NOTICES = ['cacheMisses', 'cacheWarming', 'compactionCosts', 'reasoningDrops']

function snapshot(global: JsonObject): SettingsSnapshot {
  return {
    agentDir: 'C:/agent',
    global: { path: 'settings.json', exists: true, data: global, text: JSON.stringify(global) },
    project: null,
    isolated: true,
    envOverrides: {}
  }
}

await check(
  'Engine sharing preferences accept native destinations in either settings scope',
  () => {
    for (const scope of ['global', 'project'] as const) {
      for (const destination of ['auto', 'gist', 'radius']) {
        assert.deepEqual(validateSettings({ sessionShareDestination: destination }, scope), [])
      }
    }
  }
)

await check(
  'Engine sharing preferences reject unsupported destinations before writing settings',
  () => {
    const issues = validateSettings({ sessionShareDestination: 'public' }, 'global')
    assert.equal(issues.length, 1)
    assert.equal(issues[0]?.severity, 'error')
    assert.equal(issues[0]?.key, 'sessionShareDestination')
  }
)

await check('showCacheMissNotices moves into notices on write, and notices already set win', () => {
  assert.deepEqual(
    migrateLegacySettings({
      showCacheMissNotices: true,
      notices: { cacheWarming: false },
      theme: 'dark'
    }),
    {
      notices: {
        cacheWarming: false,
        cacheMisses: true,
        compactionCosts: true,
        reasoningDrops: true
      },
      theme: 'dark'
    }
  )
  // The Engine drops a legacy value it cannot read without moving it.
  assert.deepEqual(migrateLegacySettings({ showCacheMissNotices: 'yes' }), {})
  const current = { notices: { cacheMisses: true } }
  assert.deepEqual(migrateLegacySettings(current), current)
})

await check('showCacheMissNotices is read for the notices a file does not set', () => {
  const data = { showCacheMissNotices: true, notices: { cacheWarming: false } }
  for (const key of NOTICES) assert.equal(legacySettingValue(data, `notices.${key}`), true)
  assert.equal(legacySettingValue(data, 'theme'), undefined)
  assert.equal(legacySettingValue({ showCacheMissNotices: 1 }, 'notices.cacheMisses'), undefined)
  // Switching one notice after the move changes only that notice.
  const after = migrateLegacySettings(data)
  ;(after.notices as JsonObject).cacheMisses = false
  assert.deepEqual(
    changedSettings(snapshot(data), snapshot(after)).map((def) => def.key),
    ['notices.cacheMisses']
  )
})

await check('a legacy showCacheMissNotices validates with a note naming its replacements', () => {
  const issues = validateSettings({ showCacheMissNotices: false }, 'global')
  assert.equal(issues.length, 1)
  assert.equal(issues[0]?.severity, 'info')
  assert.equal(issues[0]?.key, 'showCacheMissNotices')
  for (const key of NOTICES) assert.match(issues[0]?.message ?? '', new RegExp(`notices\\.${key}`))
})
