import type { SessionAdapter, SessionState } from './sessionTypes'

const UNAVAILABLE_STATE: SessionState = {
  status: 'unavailable',
  message:
    'The authenticated session service is not connected yet. Issue #7 supplies the real session adapter.',
}

/**
 * Honest placeholder used until issue #7 provides the real session adapter.
 * It never fabricates a signed-in player or admin session. Public pages remain
 * available; guarded areas show the recoverable "session unavailable" state.
 */
export const unconfiguredSessionAdapter: SessionAdapter = {
  getSnapshot: () => UNAVAILABLE_STATE,
  subscribe: () => () => undefined,
  logout: () => Promise.resolve(),
  retry: () => Promise.resolve(),
}
