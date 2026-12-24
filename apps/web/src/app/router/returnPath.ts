export const LOGIN_PATH = '/login'

const INTERNAL_ORIGIN = 'https://skillduels.invalid'
const INTERNAL_HOST = 'skillduels.invalid'
const MAX_RETURN_PATH_LENGTH = 2048

export interface LocationParts {
  pathname: string
  search: string
  hash: string
}

function hasControlCharacters(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0
    if (code <= 0x1f || code === 0x7f) {
      return true
    }
  }
  return false
}

/**
 * Accepts only safe, same-origin absolute paths (plus query and hash).
 *
 * Rejected: external URLs, protocol-relative URLs, javascript:/data: schemes,
 * raw or percent-encoded backslashes, control/whitespace characters, malformed
 * encodings, paths that normalize to protocol-relative URLs, and login routes
 * (prevents redirect loops).
 *
 * Returns the normalized internal path, or `fallback` (null by default).
 */
export function sanitizeReturnPath(value: unknown, fallback: string | null = null): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_RETURN_PATH_LENGTH) {
    return fallback
  }
  if (value.trim() !== value) {
    return fallback
  }
  // Reject control characters, whitespace, raw backslashes and encoded backslashes.
  if (
    hasControlCharacters(value) ||
    /\s/.test(value) ||
    value.includes('\\') ||
    /%5c/i.test(value)
  ) {
    return fallback
  }
  if (!value.startsWith('/') || value.startsWith('//')) {
    return fallback
  }

  let decoded: string
  try {
    decoded = decodeURIComponent(value)
  } catch {
    return fallback
  }
  // Allow percent-encoded spaces inside query values, but never decoded control
  // characters or backslashes.
  if (hasControlCharacters(decoded) || decoded.includes('\\')) {
    return fallback
  }

  let parsed: URL
  try {
    parsed = new URL(value, INTERNAL_ORIGIN)
  } catch {
    return fallback
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== INTERNAL_HOST) {
    return fallback
  }
  if (parsed.origin !== INTERNAL_ORIGIN || parsed.username || parsed.password) {
    return fallback
  }
  if (parsed.pathname.startsWith('//')) {
    return fallback
  }
  if (isLoginPathname(parsed.pathname)) {
    return fallback
  }

  const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`

  let normalizedDecoded: string
  try {
    normalizedDecoded = decodeURIComponent(normalized)
  } catch {
    return fallback
  }
  if (normalizedDecoded.includes('\\') || normalizedDecoded.startsWith('//')) {
    return fallback
  }

  return normalized
}

function isLoginPathname(pathname: string): boolean {
  return pathname === LOGIN_PATH || pathname.startsWith(`${LOGIN_PATH}/`)
}

export function currentLocationPath(location: LocationParts): string {
  return `${location.pathname}${location.search}${location.hash}`
}

export interface LoginPathOptions {
  returnTo?: string | null
  reason?: 'expired'
}

export function buildLoginPath({ returnTo, reason }: LoginPathOptions = {}): string {
  const safeReturnTo = sanitizeReturnPath(returnTo)
  const params = new URLSearchParams()
  if (safeReturnTo && !isLoginPathname(new URL(safeReturnTo, INTERNAL_ORIGIN).pathname)) {
    params.set('next', safeReturnTo)
  }
  if (reason) {
    params.set('reason', reason)
  }
  const query = params.toString()
  return query ? `${LOGIN_PATH}?${query}` : LOGIN_PATH
}

/**
 * Resolves a `next` parameter for post-login navigation. Invalid/malformed
 * values fall back to the supplied internal destination (default `/`), and a
 * login destination is never returned.
 */
export function resolveReturnPath(value: unknown, fallback = '/'): string {
  const safeFallback = sanitizeReturnPath(fallback) ?? '/'
  const candidate = sanitizeReturnPath(value)
  if (!candidate) {
    return safeFallback
  }
  const pathname = new URL(candidate, INTERNAL_ORIGIN).pathname
  return isLoginPathname(pathname) ? safeFallback : candidate
}
