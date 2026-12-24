/**
 * Frontend session contract consumed by route guards and layouts.
 *
 * This file intentionally defines only the minimum UI-facing shape needed by
 * routing and access guards. It is not a backend response schema: issue #7 owns
 * the real API client/session adapter and must map its approved API data into
 * this generic `SessionPrincipal` shape.
 *
 * Security rules:
 * - `adminAccess` is only trusted when the adapter sets it to `'confirmed'`
 *   from a server-confirmed session. Missing or unverifiable data must map to
 *   `'unknown'`, which guards deny safely.
 * - No token storage, refresh flow or authentication UI logic lives here.
 */
export interface SessionPrincipal {
  id: string
  displayName: string
  avatarUrl?: string | null
}

export type AdminAccess = 'confirmed' | 'denied' | 'unknown'

export type UnauthenticatedReason = 'anonymous' | 'signed-out' | 'expired'

export type SessionState =
  | { status: 'loading' }
  | { status: 'unauthenticated'; reason?: UnauthenticatedReason }
  | { status: 'authenticated'; principal: SessionPrincipal; adminAccess: AdminAccess }
  | { status: 'unavailable'; message?: string }

/**
 * Adapter injected by issue #7 (or a deterministic test adapter in tests).
 *
 * `getSnapshot` + `subscribe` follow the external-store contract so the
 * provider can subscribe with useSyncExternalStore. The adapter owns state
 * transitions for session bootstrap, logout and retry; the UI layer never
 * persists tokens or refreshes credentials itself.
 */
export interface SessionAdapter {
  getSnapshot(): SessionState
  subscribe(onStoreChange: () => void): () => void
  /** End the current session and update the snapshot to unauthenticated. */
  logout(): Promise<void>
  /**
   * Re-run the session bootstrap/verification step after a recoverable
   * unavailable/unknown state. Any transport or refresh mechanics belong to
   * the adapter owned by issue #7, not to this interface.
   */
  retry(): Promise<void>
}
