import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { PrimeEventAdapter } from '../../src/main/engine/prime/events'
import { internalQueueRows, onlyInboxNoticesQueued } from '../../src/main/engine/prime/queue-rows'
import { inboxNoticeText } from '../../src/renderer/features/chat/inbox-notice'
import { reduceAgentEvent } from '../../src/renderer/store/agent-reducer'
import { createAgentState, type AgentState } from '../../src/renderer/store/agent-state'
import type { EngineEvent } from '../../src/shared/engine-types'
import { check } from './harness'

// Engine 2 0.10.8's queue strip preview of an inbox arrival row (pa-daemon `worker/inbox_router.rs`).
const ARRIVAL = 'Agent inbox · 1 new message (bash-done)'

function session(): { adapter: PrimeEventAdapter; state: () => AgentState; settles: () => number } {
  let state = createAgentState({
    agentId: 'prime-inbox-queue',
    engine: 'prime',
    cwd: process.cwd(),
    status: 'ready',
    mock: true,
    busy: false,
    bridge: false,
    createdAt: Date.now(),
    args: { engine: 'prime', cwd: process.cwd() }
  })
  let settles = 0
  const adapter = new PrimeEventAdapter((event) => {
    if (event.type === 'agent_settled') settles++
    state = reduceAgentEvent(state, event)
  })
  return { adapter, state: () => state, settles: () => settles }
}

/** A daemon `session_action_update` for steering rows, `active` while a queued turn runs. */
function queued(
  adapter: PrimeEventAdapter,
  active: boolean,
  steering: string[],
  inboxNotice: number[]
): void {
  adapter.accept({
    type: 'session_action_update',
    actions: {
      queuedCount: steering.length,
      steering,
      followUps: [],
      inboxNotice: { steering: inboxNotice },
      ...(active ? { active: { kind: 'turn', phase: 'running' } } : {})
    }
  })
}

await check('Engine 2 queue marks: every internal class counts, in lane order, once each', () => {
  assert.deepEqual(
    internalQueueRows({
      rlmChildStatus: { steering: [2] },
      injectedPrompts: { followUp: [0] },
      inboxNotice: { steering: [0, 2], followUp: [-1, 1.5, 'x'] }
    }),
    { steering: [0, 2], followUp: [0] }
  )
  assert.deepEqual(internalQueueRows({}), { steering: [], followUp: [] })
  assert.equal(onlyInboxNoticesQueued({ queuedCount: 0 }), true)
  assert.equal(onlyInboxNoticesQueued({ queuedCount: 1, inboxNotice: { steering: [0] } }), true)
  assert.equal(
    onlyInboxNoticesQueued({ queuedCount: 2, inboxNotice: { steering: [0] } }),
    false,
    'a user row still waits'
  )
  assert.equal(
    onlyInboxNoticesQueued({ queuedCount: 1, injectedPrompts: { steering: [0] } }),
    false,
    'a continuation keeps the run going'
  )
})

await check('a run settles while only an inbox notice waits, which is no chip of yours', () => {
  const { adapter, state } = session()
  adapter.accept({ type: 'agent_start' })
  queued(adapter, true, [ARRIVAL], [0])
  assert.equal(state().phase, 'running', 'the turn is still active')
  assert.deepEqual(state().queue.internal, { steering: [0], followUp: [] })
  adapter.accept({ type: 'agent_end' })
  queued(adapter, false, ['check the logs', ARRIVAL], [1])
  assert.equal(state().phase, 'running', 'the user row starts the next run')
  adapter.accept({ type: 'agent_start' })
  adapter.accept({ type: 'agent_end' })
  queued(adapter, false, [ARRIVAL], [0])
  assert.equal(state().phase, 'idle', 'the engine wakes the agent for the notice itself')
})

await check('a queue edit never settles an open run, also one attached mid-run', () => {
  const opens: Array<(adapter: PrimeEventAdapter) => void> = [
    // A prompt sent while idle runs at once, and Engine 2 shows no active action for its turn.
    (adapter) => adapter.accept({ type: 'agent_start' }),
    (adapter) => adapter.restore({ isStreaming: true }, [])
  ]
  for (const open of opens) {
    const { adapter, settles } = session()
    open(adapter)
    queued(adapter, false, ['check the logs', ARRIVAL], [1])
    queued(adapter, false, [ARRIVAL], [0])
    assert.equal(settles(), 0, 'removing your row leaves the notice, and the run goes on')
    queued(adapter, false, [], [])
    assert.equal(settles(), 0, 'an emptied queue is no settle either')
    adapter.accept({ type: 'agent_end' })
    queued(adapter, false, [], [])
    assert.equal(settles(), 1)
  }
})

/** The draft fields these checks use (renderer/features/composer/drafts.ts pulls in the DOM-bound store). */
interface Draft {
  text: string
  images: Array<{ id: string; name: string; mimeType: string; data: string }>
  pending: unknown[]
}

interface RendererModules {
  useAgents: {
    getState(): {
      agents: Record<string, { queue: AgentState['queue'] }>
      createAgent(args: { cwd: string; engine: 'prime' }): Promise<string>
      disposeAgent(agentId: string): Promise<void>
      applyEvents(events: Map<string, EngineEvent[]>): void
    }
  }
  useDrafts: {
    getState(): {
      draftOf(agentId: string): Draft
      patch(agentId: string, patch: Partial<Draft>): void
      clear(agentId: string): void
    }
  }
  awaitAdmission(agentId: string, draft: Pick<Draft, 'text' | 'images'>): void
  drainQueue(agentId: string): Promise<Array<{ kind: string; text: string }>>
  engineQueuedCount(queue: AgentState['queue'] | undefined): number
  userQueueRows(queue: AgentState['queue'] | undefined): Array<{ kind: string; index: number }>
}

/** The renderer's agent store and composer modules in a context of their own, with main's replies stubbed. */
async function loadRenderer(
  primeCommand: (command: string, payload: Record<string, unknown>) => unknown = (command) => {
    throw new Error(`unexpected Engine 2 command ${command}`)
  }
): Promise<RendererModules> {
  const root = process.cwd()
  const esbuild: typeof import('esbuild') = createRequire(join(root, 'package.json'))('esbuild')
  const bundled = await esbuild.build({
    stdin: {
      contents: `
        export { useAgents } from './src/renderer/store/agents';
        export { awaitAdmission, useDrafts } from './src/renderer/features/composer/drafts';
        export { drainQueue, engineQueuedCount, userQueueRows }
          from './src/renderer/features/composer/queue';
      `,
      resolveDir: root,
      loader: 'ts'
    },
    bundle: true,
    format: 'cjs',
    platform: 'node',
    write: false,
    alias: { '@shared': resolve(root, 'src', 'shared') }
  })
  const module = { exports: {} }
  runInNewContext(bundled.outputFiles![0]!.text, {
    module,
    exports: module.exports,
    process: { env: { NODE_ENV: 'test' } },
    crypto: { randomUUID },
    Date,
    setTimeout,
    clearTimeout,
    window: {
      vengeance: {
        platform: 'win32',
        async invoke(channel: string, ...args: unknown[]) {
          if (channel === 'engine:dispose') return
          if (channel === 'prime:command') {
            const [, command, payload] = args as [string, string, Record<string, unknown>]
            return primeCommand(command, payload)
          }
          assert.equal(channel, 'engine:create')
          const [createArgs, agentId] = args as [{ cwd: string }, string]
          return {
            agentId,
            engine: 'prime',
            cwd: createArgs.cwd,
            status: 'starting',
            args: createArgs
          }
        }
      }
    }
  })
  return module.exports as RendererModules
}

await check('Engine 2 restores only your queued messages and keeps its own rows', async () => {
  const deleted: Array<{ lane: string; index: number; expectedText: string }> = []
  const api = await loadRenderer((command, payload) => {
    assert.equal(command, 'mutate_queued_message')
    assert.equal((payload.mutation as { type?: unknown }).type, 'delete')
    deleted.push({
      lane: payload.lane as string,
      index: payload.index as number,
      expectedText: payload.expectedText as string
    })
    return { status: 'applied' }
  })
  const agentId = await api.useAgents.getState().createAgent({ cwd: 'project', engine: 'prime' })
  api.useAgents.getState().applyEvents(
    new Map([
      [
        agentId,
        [
          { type: 'agent_start' },
          {
            type: 'queue_update',
            steering: ['first', ARRIVAL, 'second'],
            followUp: ['later'],
            internal: { steering: [1], followUp: [] }
          }
        ]
      ]
    ])
  )
  const queue = api.useAgents.getState().agents[agentId]!.queue
  assert.equal(api.engineQueuedCount(queue), 1)
  // The bundle runs in its own context: compare copies, not its arrays.
  assert.deepEqual(
    Array.from(api.userQueueRows(queue), (row) => `${row.kind}:${row.index}`),
    ['steering:0', 'steering:2', 'followUp:0']
  )
  const restored = await api.drainQueue(agentId)
  assert.deepEqual(
    Array.from(restored, (message) => `${message.kind}:${message.text}`),
    ['steering:first', 'steering:second', 'followUp:later']
  )
  assert.deepEqual(
    deleted.map((row) => `${row.lane}:${row.index}:${row.expectedText}`),
    ['followUp:0:later', 'steering:2:second', 'steering:0:first'],
    'later rows go first, so earlier positions hold; the notice stays'
  )
  await api.useAgents.getState().disposeAgent(agentId)
})


await check('a message Engine 2 refuses before recording it returns to the composer', async () => {
  const api = await loadRenderer()
  const agentId = await api.useAgents.getState().createAgent({ cwd: 'project', engine: 'prime' })
  const image = {
    id: 'red',
    name: 'red.png',
    mimeType: 'image/png',
    data: 'AA==',
    width: 1,
    height: 1,
    bytes: 1
  }
  const message = { text: 'Describe this image.', images: [image] }
  const settle: EngineEvent[] = [
    { type: 'agent_end', messages: [], willRetry: false },
    { type: 'agent_settled', aborted: false }
  ]
  const refusal: EngineEvent[] = [
    { type: 'agent_start' },
    {
      type: 'turn_failed',
      error: 'This turn attaches images, but the selected model (qa/text) does not accept image input.'
    },
    ...settle
  ]
  const run = (events: EngineEvent[]) =>
    api.useAgents.getState().applyEvents(new Map([[agentId, events]]))
  const draft = () => {
    const { text, images } = api.useDrafts.getState().draftOf(agentId)
    return `${text}|${images.map((attached) => attached.id).join(',')}`
  }

  api.awaitAdmission(agentId, message)
  run(refusal)
  assert.equal(draft(), 'Describe this image.|red', 'the refused message is back with its image')

  api.useDrafts.getState().clear(agentId)
  api.awaitAdmission(agentId, message)
  run([{ type: 'queue_update', steering: [], followUp: [] }])
  assert.equal(draft(), '|', 'the failure already shown is not this message’s')
  run([
    { type: 'agent_start' },
    {
      type: 'message_end',
      message: { role: 'user', content: [{ type: 'text', text: message.text }], timestamp: 0 }
    },
    ...settle
  ])
  assert.equal(draft(), '|', 'an admitted message stays sent')

  api.awaitAdmission(agentId, message)
  api.useDrafts.getState().patch(agentId, { text: 'Something else' })
  run(refusal)
  assert.equal(draft(), 'Something else|', 'what you typed meanwhile stays')
  await api.useAgents.getState().disposeAgent(agentId)
})

await check('an inbox notice reads as its summary, without the notice envelope', () => {
  const notice = inboxNoticeText(
    '<harness_notice kind="inbox" time="14:03 UTC">2 new messages (bash-done); ' +
      'shown below and marked read; total waiting: 0.\n\n- pid 41 exited 0\n</harness_notice>'
  )
  assert.equal(notice.summary, '2 new messages (bash-done)')
  assert.equal(
    notice.body,
    '2 new messages (bash-done); shown below and marked read; total waiting: 0.\n\n' +
      '- pid 41 exited 0'
  )
  assert.deepEqual(inboxNoticeText('3 unread messages'), {
    summary: '3 unread messages',
    body: '3 unread messages'
  })
})
