import type { ProviderInfo } from '@shared/api/settings'

/** How the app names a sign-in the provider refused to renew, and what to do about it. */
export const SIGN_IN_EXPIRED = {
  label: 'Sign-in expired',
  explanation: 'The provider rejected the saved sign-in. Sign in again to use its models.',
  action: 'Sign in again'
} as const

/**
 * The provider refused to renew the saved sign-in (the Engine's `refreshRejectedAt` mark): the Engine no longer uses
 * it until a new sign-in replaces it.
 */
export function signInExpired(p: Pick<ProviderInfo, 'stored'>): boolean {
  return p.stored?.type === 'oauth' && p.stored.refreshRejectedAt !== undefined
}

/** How the app names a saved key command that gave no key, and what to do about it. */
export const KEY_COMMAND_FAILED = {
  label: 'Key command failed',
  explanation:
    'The saved key command did not return a key. ' +
    'Fix the command or replace the key to use its models.'
} as const

/**
 * The saved key is a `!command` that gave no key: the engine reports the stored credential as not configured, and
 * requests fail until the command works or another key replaces it.
 */
export function keyCommandFailed(p: Pick<ProviderInfo, 'status' | 'stored'>): boolean {
  return (
    p.stored?.type === 'api_key' &&
    p.stored.command === true &&
    p.status.source === 'stored' &&
    !p.status.configured
  )
}

/** What keeps the saved credential from working, wherever the provider or its models are shown. */
export function credentialProblem(
  p: Pick<ProviderInfo, 'status' | 'stored'>
): { label: string; explanation: string } | null {
  return signInExpired(p) ? SIGN_IN_EXPIRED : keyCommandFailed(p) ? KEY_COMMAND_FAILED : null
}

/**
 * Whether the engine can use the provider now. With an expired sign-in it counts only while the engine reports
 * another credential (an environment key) that still offers the provider's models: the stored one is refused.
 */
export function providerUsable(
  p: Pick<ProviderInfo, 'status' | 'stored' | 'availableCount'>
): boolean {
  if (!p.status.configured) return false
  if (!signInExpired(p)) return true
  return p.status.source !== 'stored' && p.availableCount > 0
}

/** A credential is saved for the provider, working or not: Settings lists it with the connected ones. */
export function hasCredential(p: Pick<ProviderInfo, 'status' | 'stored'>): boolean {
  return p.status.configured || signInExpired(p) || keyCommandFailed(p)
}
