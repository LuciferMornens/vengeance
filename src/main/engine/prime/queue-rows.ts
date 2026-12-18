import type { QueueRowIndices } from '@shared/engine-types'
import { asRecord, type PrimeRecord } from './transport'

/** One provenance mark of a session action snapshot (pa-daemon `QueueLaneIndices`): parked rows by lane index. */
function markedRows(value: unknown): QueueRowIndices {
  const mark = asRecord(value)
  const indices = (lane: unknown) =>
    Array.isArray(lane) ? lane.filter((index) => Number.isInteger(index) && index >= 0) : []
  return { steering: indices(mark.steering), followUp: indices(mark.followUp) }
}

/**
 * The rows Engine 2 queued itself: subagent status notices, internal continuations and agent inbox notices. Its
 * own terminal client folds them into a count and never offers them for editing.
 */
export function internalQueueRows(actions: PrimeRecord): QueueRowIndices {
  const marks = [actions.rlmChildStatus, actions.injectedPrompts, actions.inboxNotice].map(
    markedRows
  )
  const lane = (key: keyof QueueRowIndices) =>
    [...new Set(marks.flatMap((mark) => mark[key]))].sort((a, b) => a - b)
  return { steering: lane('steering'), followUp: lane('followUp') }
}

/**
 * Whether nothing but agent inbox notices waits in the queue. The engine wakes the agent for them itself, after a
 * short hold for a finished background command, so they do not keep the run that queued them going.
 */
export function onlyInboxNoticesQueued(actions: PrimeRecord): boolean {
  const notices = markedRows(actions.inboxNotice)
  const queued = typeof actions.queuedCount === 'number' ? actions.queuedCount : 0
  return queued === new Set(notices.steering).size + new Set(notices.followUp).size
}
