/** Engine 2's agent inbox notice rows: the inbox telling the agent that messages are waiting (pa-types `inbox_notice`). */
export const INBOX_NOTICE_TYPE = 'inbox_notice'

/**
 * A notice's text without its `<harness_notice …>` envelope, and its first clause as the summary ("2 new messages
 * (bash-done)"), as Engine 2's terminal client heads the row.
 */
export function inboxNoticeText(text: string): { summary: string; body: string } {
  const envelope = /^\s*<harness_notice\b[^>]*>([\s\S]*?)<\/harness_notice>\s*$/.exec(text)
  const body = (envelope ? envelope[1]! : text).trim()
  const summary = (body.split('\n', 1)[0] ?? '').split(';', 1)[0]!.trim()
  return { summary: summary || 'New messages', body }
}
