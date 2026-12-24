import type { SessionAdapter, SessionState } from '@/features/auth/session/sessionTypes'

export interface TestSessionAdapterOptions {
  logoutError?: Error
  onRetry?: (adapter: TestSessionAdapter) => void | Promise<void>
}

export interface TestSessionAdapter extends SessionAdapter {
  setState(next: SessionState | ((current: SessionState) => SessionState)): void
  readonly logoutCalls: number
  readonly retryCalls: number
}

/**
 * Deterministic in-memory SessionAdapter for tests. It lets suites drive
 * loading/anonymous/authenticated/unavailable transitions and verify calls to
 * logout/retry without mocking a backend.
 */
export function createTestSessionAdapter(
  initialState: SessionState = { status: 'unauthenticated' },
  options: TestSessionAdapterOptions = {},
): TestSessionAdapter {
  let state = initialState
  let logoutCalls = 0
  let retryCalls = 0
  const listeners = new Set<() => void>()

  const emit = () => {
    for (const listener of listeners) {
      listener()
    }
  }

  const adapter: TestSessionAdapter = {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    logout: () => {
      logoutCalls += 1
      if (options.logoutError) {
        return Promise.reject(options.logoutError)
      }
      state = { status: 'unauthenticated', reason: 'signed-out' }
      emit()
      return Promise.resolve()
    },
    retry: () => {
      retryCalls += 1
      return Promise.resolve(options.onRetry?.(adapter))
    },
    setState: (next) => {
      state = typeof next === 'function' ? next(state) : next
      emit()
    },
    get logoutCalls() {
      return logoutCalls
    },
    get retryCalls() {
      return retryCalls
    },
  }

  return adapter
}
