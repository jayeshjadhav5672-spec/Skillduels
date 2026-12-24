import { describe, expect, it } from 'vitest'
import {
  LOGIN_PATH,
  buildLoginPath,
  currentLocationPath,
  resolveReturnPath,
  sanitizeReturnPath,
} from './returnPath'

describe('safe return-path handling', () => {
  it('accepts safe internal destinations with query and hash fragments', () => {
    expect(sanitizeReturnPath('/profile')).toBe('/profile')
    expect(sanitizeReturnPath('/profile?tab=history#recent')).toBe('/profile?tab=history#recent')
    expect(sanitizeReturnPath('/leaderboard?page=2&sort=weekly#top')).toBe(
      '/leaderboard?page=2&sort=weekly#top',
    )
    expect(sanitizeReturnPath('/profile?name=John%20Doe')).toBe('/profile?name=John%20Doe')
    expect(sanitizeReturnPath('/admin/users?page=2#list')).toBe('/admin/users?page=2#list')
  })

  it.each([
    ['external https URL', 'https://evil.example/profile'],
    ['external http URL', 'http://evil.example/profile'],
    ['protocol-relative URL', '//evil.example/profile'],
    ['triple-slash URL', '///evil.example/profile'],
    ['raw backslash trick', '/\\evil.example/profile'],
    ['leading backslash', '\\evil.example'],
    ['javascript scheme', 'javascript:alert(1)'],
    ['data scheme', 'data:text/html,<script>alert(1)</script>'],
    ['mailto scheme', 'mailto:user@example.com'],
    ['relative path without slash', 'profile'],
    ['empty path', ''],
    ['login path', '/login'],
    ['login path with query', '/login?next=/profile'],
    ['nested login path', '/login/nested'],
    ['raw space', '/profile with space'],
    ['leading whitespace', ' /profile'],
    ['trailing whitespace', '/profile '],
    ['newline character', '/profile\n'],
    ['null character', '/profile\u0000'],
    ['encoded backslash', '/%5cevil.example'],
    ['malformed percent encoding', '/%E0%A4%A'],
    ['dot-segment normalization to protocol-relative path', '/..//evil.example'],
    ['encoded dot-segment normalization', '/%2e%2e//evil.example'],
  ])('rejects %s', (_label, value) => {
    expect(sanitizeReturnPath(value)).toBeNull()
  })

  it('rejects non-string and overlong values', () => {
    expect(sanitizeReturnPath(null)).toBeNull()
    expect(sanitizeReturnPath(undefined)).toBeNull()
    expect(sanitizeReturnPath(42)).toBeNull()
    expect(sanitizeReturnPath(`/${'a'.repeat(2048)}`)).toBeNull()
  })

  it('returns the supplied fallback for rejected values', () => {
    expect(sanitizeReturnPath('https://evil.example', '/')).toBe('/')
    expect(sanitizeReturnPath('/login', '/')).toBe('/')
  })

  it('builds encoded login paths preserving safe return destinations', () => {
    expect(buildLoginPath()).toBe(LOGIN_PATH)

    const url = new URL(
      buildLoginPath({ returnTo: '/profile?tab=history#recent' }),
      'https://skillduels.invalid',
    )
    expect(url.pathname).toBe('/login')
    expect(url.searchParams.get('next')).toBe('/profile?tab=history#recent')
    expect(url.searchParams.has('reason')).toBe(false)

    const expiredUrl = new URL(
      buildLoginPath({ returnTo: '/admin', reason: 'expired' }),
      'https://skillduels.invalid',
    )
    expect(expiredUrl.searchParams.get('next')).toBe('/admin')
    expect(expiredUrl.searchParams.get('reason')).toBe('expired')
  })

  it('drops invalid and login-loop destinations when building the login path', () => {
    expect(buildLoginPath({ returnTo: 'https://evil.example' })).toBe('/login')
    expect(buildLoginPath({ returnTo: '//evil.example/admin' })).toBe('/login')
    expect(buildLoginPath({ returnTo: '/login' })).toBe('/login')
    expect(buildLoginPath({ returnTo: '/login?next=/profile' })).toBe('/login')
  })

  it('resolves valid return paths and rejects login destinations', () => {
    expect(resolveReturnPath('/profile?tab=history#recent')).toBe('/profile?tab=history#recent')
    expect(resolveReturnPath('https://evil.example')).toBe('/')
    expect(resolveReturnPath('/login')).toBe('/')
    expect(resolveReturnPath('/login?next=/profile', '/design')).toBe('/design')
    expect(resolveReturnPath(null, '/design')).toBe('/design')
    expect(resolveReturnPath(null, '/login')).toBe('/')
  })

  it('serializes the current location including query and hash', () => {
    expect(
      currentLocationPath({ pathname: '/profile', search: '?tab=history', hash: '#recent' }),
    ).toBe('/profile?tab=history#recent')
  })
})
