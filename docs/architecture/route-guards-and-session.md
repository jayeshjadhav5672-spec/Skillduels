# Route Guards, Layouts and Session Interface (FE-002 / Issue #6)

Status: **Implemented (FE-002 on `feature/6-routing-access-guards` / PR #18 stacked on UI-ARCH-001 / PR #13); the Arena game experience branch adds the interactive public experience on top).**
Owner: Shravan. Scope: frontend routing, layouts, access guards and the injectable session boundary for issue #6.

Route guards are a **user-experience control only**. The backend remains the source of truth for authentication and authorization on every REST endpoint and Socket.IO event.

Related documents: [Frontend architecture](frontend-architecture.md), [Design system](design-system.md), [ADR-0003](adr/0003-frontend-application-architecture.md).

## 1. Route map

| Group            | Paths                                      | Layout / guard                                | Notes                                                                                                               |
| ---------------- | ------------------------------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Public           | `/`, `/play`, `/leaderboard`, `/design`    | `PublicLayout`                                | Arena lobby + interactive hero duel, local Practice Arena, preview Arena Ladder and living design-system reference. |
| Public (auth UI) | `/login`                                   | `PublicLayout` → `LoginPage` placeholder      | No form/token logic; real sign-in ships with #7/#8. Safe `next` handling only.                                      |
| Not found        | `*`                                        | `PublicLayout` → `NotFoundPage`               | Accessible recovery links.                                                                                          |
| Authenticated    | `/profile`                                 | `AuthenticationGuard` → `AuthenticatedLayout` | Player profile placeholder backed by the real session principal when present.                                       |
| Administration   | `/admin`, `/admin/users`, `/admin/content` | `AdminGuard` → `AdminLayout`                  | Placeholders until SD-109; admin navigation exists only after confirmed access.                                     |

All page modules are lazy-loaded with `React.lazy`. Layouts, guards and the root error boundary load synchronously so loading, redirect and error states render immediately. `RootRoute` provides a single route-level error element (`RouteErrorPage`) and moves focus to `#main-content` after pathname transitions, including cross-layout navigation and redirects. `useRouteTitle` maps route `handle.title` values to document titles (`Overview` → `SkillDuels — Competitive learning arena`, others → `<Title> · SkillDuels`).

## 2. Layouts

- **`PublicLayout` (`app/layouts/PublicLayout.tsx`)**: sticky top header with Duel Ledger `BrandMark`, responsive public navigation (`Lobby`, `Practice arena`, `Leaderboard`, `Design system`), session-aware `Sign in` + `Play now` (or `Enter arena` when authenticated) CTA, `<main id="main-content">`, accessible footer and focus-trapped mobile navigation drawer.
- **`AuthenticatedLayout` (`app/layouts/AuthenticatedLayout.tsx`)**: shared console shell (`ConsoleLayout`) with player navigation, session-driven `ProfilePreview`, account menu, injected logout action, responsive sidebar/mobile drawer and guarded-context note.
- **`AdminLayout` (`app/layouts/AdminLayout.tsx`)**: dedicated admin navigation, clear "Administration console" context, server-confirmed admin badge/profile preview, account menu/mobile drawer and backend-authority notice. Fails closed (renders nothing) if mounted without `adminAccess === 'confirmed'`.
- **`AccessStateScreen` (`app/states/AccessStateScreen.tsx`)**: full-page accessible loading, error, forbidden and route-error state with skip link, header/main landmarks and recovery actions; used by guards and `RouteErrorPage`.
- **`LoginPage`** is intentionally a placeholder. It contains no credential fields, API calls or token storage; authenticated visitors are redirected to a sanitized `next` destination or `/`.

## 3. Session interface and integration boundary (#7)

Defined in `apps/web/src/features/auth/session/sessionTypes.ts`:

```ts
export interface SessionPrincipal {
  id: string
  displayName: string
  avatarUrl?: string | null
}

export type AdminAccess = 'confirmed' | 'denied' | 'unknown'

export type SessionState =
  | { status: 'loading' }
  | { status: 'unauthenticated'; reason?: 'anonymous' | 'signed-out' | 'expired' }
  | { status: 'authenticated'; principal: SessionPrincipal; adminAccess: AdminAccess }
  | { status: 'unavailable'; message?: string }

export interface SessionAdapter {
  getSnapshot(): SessionState
  subscribe(onStoreChange: () => void): () => void
  logout(): Promise<void>
  retry(): Promise<void>
}
```

`SessionProvider` connects an adapter to React context with `useSyncExternalStore` and exposes `{ state, logout, retry }` through `useSession()`. **No token storage, refresh mechanics or backend response types live in the provider, guards or layouts.**

### State semantics

| State             | Meaning and UI consequence                                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `loading`         | Session bootstrap/verification in progress → accessible loading screen.                                                                  |
| `unauthenticated` | No valid session. `reason: 'expired'` adds `reason=expired` to the login redirect so the placeholder can show a session-ended alert.     |
| `authenticated`   | `principal` is the current user summary. `adminAccess` is the server-confirmed admin decision: `'confirmed'`, `'denied'` or `'unknown'`. |
| `unavailable`     | Session cannot be checked (service/transport failure) → recoverable error screen with `retry()` and a public overview link.              |

### Integration steps for issue #7

1. Implement `SessionAdapter` around the real auth store/API client from #7. `getSnapshot`/`subscribe` must return stable snapshots until state changes; `logout()` resolves after the snapshot reflects sign-out; `retry()` re-runs session bootstrap/verification (any refresh mechanics remain adapter-owned).
2. Map the approved REST session/user payload into `SessionPrincipal` (`id`, `displayName`, optional `avatarUrl`). Do not widen guards/layouts to raw backend schemas.
3. Set `adminAccess` **only** from a server-confirmed role/permission response. Missing, stale or unverifiable data must map to `'unknown'`; guards fail closed. Never derive it from URL params, user input or local role flags.
4. Replace the default `unconfiguredSessionAdapter` in `AppProviders` (`sessionAdapter` prop, also accepted by `App`) with the real adapter. Until then the default honestly reports `unavailable` and never fabricates a signed-in player or admin session.
5. Keep login/register forms and API calls in #8; the `/login` placeholder and guard redirect contract (`/login?next=...`) are already ready.
6. Tests use `TestSessionProvider` with `createTestSessionAdapter()` (`src/test/`) to drive deterministic states; no backend is mocked for guards.

## 4. Guard behaviour

### AuthenticationGuard

| Session state                                  | Behaviour                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| `loading`                                      | Accessible loading screen (`Checking your session`, status announcement).            |
| `unauthenticated` (`anonymous` / `signed-out`) | Replace-redirect to `/login?next=<encoded safe internal path+query+hash>`.           |
| `unauthenticated` (`expired`)                  | Same redirect with `&reason=expired`; login placeholder announces the ended session. |
| `authenticated`                                | Renders child routes inside `AuthenticatedLayout`.                                   |
| `unavailable`                                  | Recoverable error screen with `Try again` (calls adapter `retry`) and overview link. |

### AdminGuard

| Session state                                                       | Behaviour                                                                                      |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `loading`                                                           | Accessible loading screen (`Checking admin access`).                                           |
| `unauthenticated`                                                   | Replace-redirect to login preserving the admin destination.                                    |
| `unavailable`                                                       | Recoverable session error screen; never renders admin navigation.                              |
| `authenticated`, `adminAccess: 'denied'`                            | Accessible forbidden screen; no admin layout/navigation mounted.                               |
| `authenticated`, `adminAccess: 'confirmed'`                         | Renders the admin group inside `AdminLayout`.                                                  |
| `authenticated`, `adminAccess: 'unknown'` (or any unexpected value) | Fail closed with recoverable verification error (`Try again` calls `retry`); no admin content. |

## 5. Return-path security

`apps/web/src/app/router/returnPath.ts` provides `sanitizeReturnPath`, `buildLoginPath`, `resolveReturnPath` and `currentLocationPath`.

- Only same-origin **absolute internal paths** starting with a single `/` are accepted, with query and hash fragments preserved (normalized via `URL`).
- Rejected: external `http(s)://` URLs, protocol-relative `//` URLs, `javascript:`/`data:`/`mailto:` schemes, relative paths, raw/encoded backslashes (`\`, `%5c`), control characters/raw whitespace, malformed percent-encoding, overlong values, dot-segment normalization to `//...`, and `/login` (or nested `/login/...`) destinations to prevent redirect loops.
- `buildLoginPath` URL-encodes `next` and drops invalid/login-loop values. `resolveReturnPath` falls back to `/` (or a safe supplied fallback) and never returns a login path, so authenticated visitors to `/login?next=...` cannot loop.

## 6. Accessibility and keyboard behaviour

- Every layout/status screen has a skip link, banner/header landmark, navigation with `aria-current="page"`, one `<main id="main-content" tabIndex={-1}>` and footer where applicable.
- `RootRoute` focuses `<main>` after client-side pathname transitions; initial page load does not steal focus.
- Mobile drawers reuse `useFocusTrap`: focus moves into the dialog, Tab stays trapped, Escape/backdrop/nav click closes, body scroll locks and focus returns to the trigger.
- Loading uses `role="status"` via `Spinner`; unavailable/forbidden/unknown/error states use `role="alert"` with recovery actions.
- Account menu reuses the accessible `Dropdown` keyboard model; logout shows an alert toast if the adapter rejects.
- Existing tokens and CSS Module conventions are preserved; no new visual theme was introduced.

## 7. Test coverage (FE-002)

23 test files / 114 tests pass on this branch (previous 19 files / 55 UI-ARCH-001 tests preserved plus FE-002 guard/routing suites and the Arena experience suite):

- `app/router/returnPath.test.ts`: safe paths with query/hash, external/protocol-relative/javascript/backslash/malformed/loop rejection.
- `app/guards/AuthenticationGuard.test.tsx`: loading, anonymous redirect with query+hash return path, authenticated access, session unavailable + retry, expired session, login loop break, malformed next rejection.
- `app/guards/AdminGuard.test.tsx`: loading, anonymous redirect, non-admin forbidden, confirmed admin layout/routes, unknown access fail-closed + retry, unavailable state.
- `app/router/routes.test.tsx`: public layout landmarks/footer/nav/CTA, existing routes (`/play`, `/leaderboard`, `/design`), not-found, title/focus transitions, public/authenticated/admin mobile drawers + Escape focus restoration, authenticated logout via injected interface, logout failure alert, route error boundary.

## 8. Browser QA evidence

Chrome DevTools Protocol QA against the Vite dev server with a temporary test-session harness (not committed to production) verified 1440×1000 desktop and 390×844 mobile layouts across anonymous, player, admin, forbidden, loading and guard-redirect states:

- **41 / 41 checks passed**, **0 console errors**, no horizontal overflow (including while the account menu or mobile drawers are open).
- Verified landmarks/skip links, keyboard navigation (Enter activates nav and focus moves to `<main>`), route titles, focus-trapped mobile drawers with Escape focus restoration, session-driven profile/account menu, logout failure alert, admin confirmed/denied/unknown guard states, forbidden/unknown screens and loading/unavailable/expired states.
- Screenshots saved under [`docs/project-management/evidence/fe-002/`](../project-management/evidence/fe-002/): `public-overview-desktop.png`, `public-overview-mobile.png`, `public-navigation-drawer-mobile.png`, `login-placeholder-desktop.png`, `player-profile-desktop.png`, `player-profile-account-menu-desktop.png`, `player-profile-mobile.png`, `player-navigation-drawer-mobile.png`, `admin-overview-desktop.png`, `admin-overview-mobile.png`, `admin-navigation-drawer-mobile.png`, `admin-forbidden-desktop.png`, `session-loading-mobile.png`.

## 9. Explicitly out of scope

No REST API calls, JWT issuance/refresh, token storage, Socket.IO, gameplay/scoring, backend changes or role-name inventions. Guard visibility is not authorization; every admin/player action must be authorized by the backend.
