# Frontend Architecture

Status: **Accepted** for Phase 0 (PR [#9](https://github.com/jayeshjadhav5672-spec/Skillduels/pull/9), 2026-12-24); updated for Phase 1 design-system (**UI-ARCH-001**), routing/access guards (**FE-002**, PR #18 stacked on UI-ARCH-001/PR #13) and the **Arena game experience** (stacked on PR #18). Backend contract details remain subject to owner approval in #2, #3 and #4.

Owner: Shravan. This document covers the implemented and target architecture for the React + TypeScript frontend. As of the Arena game experience branch, the design system, responsive layouts (Public / Authenticated / Admin), route guards, safe return-path handling, interactive arena lobby (`/`), local 5-round Practice Arena (`/play`), game-style preview ladder (`/leaderboard`), toast provider and living design-system reference are implemented. The real auth/session adapter (#7/#8), REST/socket integration, TanStack Query and live product features remain planned in the issue sequence below.

Design-system reference: [`design-system.md`](design-system.md). Route guards and session boundary: [`route-guards-and-session.md`](route-guards-and-session.md).
Related decisions: [ADR-0001](adr/0001-monorepo-and-tech-stack.md), [ADR-0002](adr/0002-authoritative-match-state.md), [ADR-0003](adr/0003-frontend-application-architecture.md).

## 1. Goals

- Build a professional, competitive learning experience with consistent visual language.
- Make all user flows responsive on desktop, laptop and tablet (with mobile-friendly layouts where feasible) and fully keyboard accessible.
- Integrate REST and Socket.IO through typed, centralized layers without inventing contracts or duplicating backend logic.
- Handle loading, error, empty, reconnect and race-condition states explicitly.
- Keep the codebase modular, testable and easy for the team to review.

## 2. Technology choices (ADR-0003)

| Concern                              | Choice                                                                 | Status / notes                                                                                                                                                                                                                                                                                              |
| ------------------------------------ | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI runtime                           | React 19.3 + TypeScript 6 strict + Vite 8.4                            | Implemented (Phase 0). Three variable fonts (Bricolage Grotesque, Instrument Sans, JetBrains Mono) are self-hosted through `@fontsource-variable/*`; no runtime Google Fonts request.                                                                                                                       |
| Routing                              | React Router 8.5                                                       | Implemented in UI-ARCH-001 + FE-002: `createBrowserRouter`, lazy route modules, Public/Authenticated/Admin layouts, auth/admin guards, safe `/login?next=` handling, route titles, root error boundary and global main focus management.                                                                    |
| Server state                         | TanStack Query                                                         | Planned for #7; no server data is fetched yet.                                                                                                                                                                                                                                                              |
| Session / overlay / socket lifecycle | React Context + hooks                                                  | `ToastProvider`/`useToast` and `SessionProvider` with injectable `SessionAdapter` (FE-002) implemented. The real auth/session adapter is supplied by #7; Socket provider arrives in Phase 3. No Redux/Zustand.                                                                                              |
| Styling                              | CSS Modules + design tokens (CSS custom properties)                    | Implemented in UI-ARCH-001 (`styles/tokens.css`, `styles/base.css`, colocated `*.module.css`). No CSS framework or CSS-in-JS dependency.                                                                                                                                                                    |
| Gameplay UI                          | Presentational components + local Practice Arena                       | `features/gameplay/components` remain presentational (`DuelPreview` is the static state showcase). `features/arena` composes them into the interactive local Practice Arena at `/play` (timer, rival scoring, result review) and hero duel; no Socket.IO client, backend or live match engine is connected. |
| Realtime transport                   | Socket.IO client                                                       | Planned in Phase 3 against Roshan's approved contract (#3), behind a single managed reference from the provider.                                                                                                                                                                                            |
| Unit / component tests               | Vitest 5 + React Testing Library 16 + jest-dom + user-event (jsdom 29) | Implemented; 23 test files / 114 tests on the Arena game experience branch (primitives, feedback, layouts/guards/routing, gameplay components, static preview, hero duel, practice arena, ladder preview).                                                                                                  |
| Network mocking                      | MSW (Mock Service Worker)                                              | Planned for #7 API integration tests.                                                                                                                                                                                                                                                                       |
| End-to-end tests                     | Playwright (proposed)                                                  | Phase 4; two independent authenticated users for realtime flows.                                                                                                                                                                                                                                            |
| Validation                           | Shared contract schemas/types where feasible                           | Client validation mirrors, never replaces, server validation. Contracts #2/#3 are pending.                                                                                                                                                                                                                  |

## 3. Current folder structure

Implemented in `apps/web/src/` (folders are created only when there is a real implementation need):

```text
apps/web/src/
├─ app/
│  ├─ App.tsx                  # AppProviders + RouterProvider (optional sessionAdapter prop)
│  ├─ RouteFallback.tsx        # Suspense fallback for lazy pages
│  ├─ navigation.ts            # Public / authenticated / admin nav groups
│  ├─ guards/                  # AuthenticationGuard, AdminGuard
│  ├─ hooks/useRouteTitle.ts   # Route-handle document titles + title formatting
│  ├─ layouts/                 # PublicLayout, AuthenticatedLayout, AdminLayout, ConsoleLayout
│  ├─ states/                  # AccessStateScreen, session unavailable/forbidden/unknown screens
│  ├─ providers/AppProviders.tsx   # ToastProvider + SessionProvider (injectable SessionAdapter)
│  └─ router/                  # RootRoute, routes.tsx (lazy groups), returnPath.ts
├─ components/
│  ├─ ui/                      # Icon, Button, ButtonLink, IconButton, Input, Card, Badge, Avatar, Modal, Dropdown, Tabs, ProgressBar, PageContainer (+ CSS Modules + tests)
│  ├─ feedback/                # Alert, Spinner, Skeleton, EmptyState, ErrorState, ToastProvider/useToast (+ CSS + tests)
│  └─ layout/                  # BrandMark, SidebarNav, ShellHeader, MobileNavDrawer, ProfilePreview, AccountMenu (+ CSS Modules)
├─ features/
│  ├─ arena/                   # HeroDuel, interactive PracticeArena, arena practiceQuestions + tests
│  ├─ auth/session/            # Session types, context, SessionProvider, useSession, unconfigured adapter
│  ├─ design-system/           # FoundationsPanel, ComponentsPanel, FeedbackPanel (living reference)
│  └─ gameplay/
│     ├─ components/           # PlayerScoreCard, OpponentStatus, CountdownTimer, QuestionCard, AnswerOption, MatchStatusIndicator, ConnectionStatus, MatchResultCard
│     └─ preview/              # DuelPreview static assembly + tests (state reference)
├─ hooks/useFocusTrap.ts       # Drawer focus trap, Escape close, scroll lock, focus restore
├─ pages/                      # Overview, Play, Leaderboard, Profile, DesignSystem, Login, NotFound, RouteError + admin/* placeholders (+ CSS)
├─ styles/
│  ├─ tokens.css               # Primitive + semantic design tokens (single source of truth)
│  └─ base.css                 # Reset, document defaults, focus ring, skip link, reduced motion
├─ test/                       # setup.ts, TestSessionProvider, testSessionAdapter, renderTestApp
├─ utils/cx.ts                 # Conditional class-name helper
└─ main.tsx                    # Font imports, global CSS, React root
```

Planned additions, created with the issues that need them:

- `features/auth`, `features/dashboard`, `features/categories`, `features/matchmaking`, `features/leaderboard`, `features/profile`, `features/achievements`, `features/admin` — product slices in Phase 1-2. Realtime client/state lives alongside `features/gameplay` and a future `services/socket` layer in Phase 3.
- `services/`, `lib/`, `types/` — centralized API client, env parsing, formatting and frontend-only types (#7 and feature issues).
- `assets/` — only when real image/font/icon assets are added; icons currently live in `components/ui/Icon.tsx` as typed SVG glyphs.

Rules:

- `pages/` composes features and primitives; it contains no business logic. Placeholder pages render `EmptyState` only and clearly state what is not implemented.
- Feature-specific code stays inside `features/<name>/`; cross-feature reusable UI belongs in `components/ui` or `components/feedback`; shell pieces belong in `components/layout`.
- Presentational gameplay components accept static props and own no sockets, timers, scoring or API calls.
- Shared REST/socket access will live in `services/` and hooks; no component calls `fetch` or creates sockets directly.
- Do not create empty folders to mirror a diagram; add each folder with real code.
- The `@/` path alias maps to `apps/web/src/`.

## 4. Routing, layouts and access guards

Full route map, guard tables, session interface and return-path rules: [`route-guards-and-session.md`](route-guards-and-session.md).

### Implemented in UI-ARCH-001 + FE-002

- **Router:** `createBrowserRouter` + `RouterProvider` in `app/App.tsx`; root error boundary + focus manager in `app/router/RootRoute.tsx`; route groups in `app/router/routes.tsx`.
- **Public routes (`PublicLayout`):** `/` (Arena lobby with interactive hero duel, battle rhythm, disciplines and arena code), `/play` (interactive local Practice Arena — choose category, 5 timed rounds vs Nova, instant explanations, round review, rematch), `/leaderboard` (Arena Ladder preview with clearly labelled sample standings), `/design` (living design-system reference), `/login` (authentication placeholder — no form/token logic yet), `*` (accessible not-found). Header navigation is game-focused (`Lobby`, `Practice arena`, `Leaderboard`, `Design system`) with `Sign in` + `Play now` (or `Enter arena` when authenticated); footer provides recovery/explore links.
- **Authenticated player routes (`AuthenticationGuard` → `AuthenticatedLayout`):** `/profile` (session principal shown; profile data arrives with #7/#11). Unauthenticated visitors replace-redirect to `/login?next=<safe encoded path>`; `unavailable` shows a recoverable session error; loading shows an accessible status screen.
- **Admin routes (`AdminGuard` → `AdminLayout`):** `/admin`, `/admin/users`, `/admin/content` placeholders. Only `adminAccess === 'confirmed'` mounts the dedicated admin navigation; `denied` shows forbidden; `unknown` fails closed with a recoverable verification error; anonymous redirects to login preserving the destination.
- **Layouts:** `PublicLayout` (top header/footer + mobile drawer), `ConsoleLayout` (shared skip link/sidebar/header/main/mobile drawer), `AuthenticatedLayout` (player nav, session profile preview, account menu/logout), `AdminLayout` (dedicated admin nav, admin context, confirmed badge). `ProfilePreview` and `AccountMenu` are driven only by injected session data.
- **Session boundary:** `SessionProvider` consumes an injected `SessionAdapter` (loading / unauthenticated / authenticated + server-confirmed `adminAccess` / unavailable; `logout` and `retry`). Production currently uses an honest unconfigured adapter that reports `unavailable`; issue #7 supplies the real adapter. No tokens, refresh logic or backend response schemas enter guards/layouts.
- **Safe return paths:** only same-origin absolute internal paths with query/hash are accepted; external/protocol-relative/`javascript:`/backslash/malformed/overlong/login-loop destinations are rejected. Authenticated `/login?next=...` resolves safely to a non-login path.
- **Code splitting:** every page module (including admin and login placeholders) is a `React.lazy` module; layouts render `RouteFallback` inside `Suspense`.
- **Titles & focus:** `useRouteTitle` derives `document.title` from route handles; `RootRoute` moves focus to `<main id="main-content" tabIndex={-1}>` after client-side pathname transitions (not initial load), including cross-layout navigation/redirects. `NavLink` sets `aria-current="page"`.
- **Overlays/toasts:** `ToastProvider` wraps the router in `AppProviders`; mobile drawers reuse `useFocusTrap` (Escape/backdrop/nav close, scroll lock, focus restoration).

### Planned in later issues

- Real login/register/onboarding forms and API integration (#7/#8) replacing the `/login` placeholder and unconfigured session adapter.
- Product pages for profile stats, leaderboards, dashboard and admin content/user management against approved contracts (Phase 2 / SD-109).

## 5. State management

Current state: local component state (including the local-only Practice Arena timer/scoring state), route location, the toast context, SessionProvider state and drawer/modal focus state. No server data, live authentication or socket state exists yet. Target approach:

| State type                                                    | Approach                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server data (profiles, categories, leaderboards, admin lists) | TanStack Query with a query-key factory; explicit stale times; invalidation after mutations.                                                                                                                                                                                                                               |
| Auth/session                                                  | `SessionProvider` exposes `{ state, logout, retry }` over an injected `SessionAdapter` (FE-002). Issue #7 supplies the real adapter and maps approved auth contract data into `SessionPrincipal`/`adminAccess`; tokens never enter guards/layouts or URLs. See [route-guards-and-session.md](route-guards-and-session.md). |
| Live match                                                    | Feature reducer/state machine fed by server-authoritative socket events (`connecting`, `waiting`, `in_progress`, `reconnecting`, `completed`, `error`).                                                                                                                                                                    |
| Local UI state                                                | Component state; lift only when shared.                                                                                                                                                                                                                                                                                    |
| Forms                                                         | Controlled forms or small typed form hooks; server field errors mapped to fields; passwords kept only as long as needed.                                                                                                                                                                                                   |

Do not copy query data into a global store. Logout clears query caches and disconnects authenticated sockets.

## 6. REST API integration layer

Planned modules in `services/`:

- `apiClient.ts`: base URL from public `VITE_` environment config, headers, JSON handling, timeout/abort support, normalized errors, retry policy and 401 handling.
- `authService.ts`, `profileService.ts`, `categoryService.ts`, `leaderboardService.ts`, `achievementService.ts`, `adminService.ts`, `matchService.ts` (only for approved REST capabilities).
- `lib/apiError.ts`: normalized `ApiError` type with status, code, message, field errors and request id when provided by the backend.

Required behavior:

1. **No invented endpoints.** Implement only against the approved REST contract version in [`docs/api/rest-contracts.md`](../api/rest-contracts.md).
2. **Typed end to end.** Request/response types come from `packages/contracts` once available.
3. **Errors are visible.** Normalize validation, auth, forbidden, not-found, rate-limit, server and network errors; never swallow failures.
4. **Cancellation.** Pass `AbortSignal` for route/search-driven requests and cancel obsolete queries.
5. **Bounded retries.** Retry only safe/idempotent requests with a small attempt limit and backoff; never blindly retry auth or mutations.
6. **Auth handling.** Attach credentials exactly as agreed; on 401 clear the invalid session and redirect to login with feedback; on 403 show forbidden state without hiding the reason.
7. **No secrets.** Only `VITE_`-prefixed public configuration; no passwords, tokens or sensitive data in logs, URLs or persistent storage beyond the approved auth design.
8. **Server-driven validation.** Client-side checks improve UX; server validation and errors are authoritative.

## 7. Socket.IO integration architecture

Status: **planned — not yet connected.** Presentational gameplay components and the static `/play` preview exist from UI-ARCH-001, but there is no Socket.IO client, match state machine, timer or scoring logic in the app yet.

The frontend does not contain a game engine. It renders authoritative server state. ADR-0002 records these principles; the concrete events come from Roshan's Socket.IO contract (#3).

### 7.1 Connection and lifecycle

- A single socket connection is managed by a `SocketProvider`/service; components never instantiate sockets directly.
- Connect with the agreed JWT handshake only when a valid authenticated session exists; disconnect and remove listeners on logout.
- Use `autoConnect: false` and explicit lifecycle control. Avoid duplicate connections in React StrictMode and across route changes.
- One connection per browser tab/session unless the contract defines multi-tab behavior.

### 7.2 Typed subscriptions and cleanup

- Define a typed event map from `packages/contracts` (server-to-client and client-to-server events, acknowledgement payloads, error shapes).
- Subscribe through a hook such as `useSocketEvent(event, handler)` that registers once per relevant dependency and removes the exact listener on unmount.
- Never register listeners in render or in effects without cleanup. Do not re-register all handlers on every state change.
- Avoid stale state in callbacks by using `useReducer`, functional updates, or refs for latest state; effects depend only on stable identifiers (match id, socket instance).

### 7.3 Authoritative match state

Model live match state explicitly, for example:

```text
idle -> joining -> waiting_for_opponent -> starting -> question_active
     -> answer_submitted -> question_resolved -> ... -> completed
     \-> reconnecting -> (snapshot) -> previous authoritative state
     \-> error (recoverable or terminal)
```

- Server events drive transitions. Do not advance phases optimistically as if they were official.
- Display both player identities, scores, question number/total, current question, answer options, submission feedback, opponent status/progress (where the contract exposes it), connection status and match status.
- Guard against duplicate/out-of-order events using server sequence/version fields or idempotent transitions once defined in the contract.
- After submitting an answer, show pending state until the server acknowledgement arrives; disable duplicate submissions while pending (server must still enforce idempotency).
- If an acknowledgement times out or the socket disconnects, show a recoverable state and resynchronize rather than assuming success/failure.

### 7.4 Reconnection and resync

- The client detects disconnect/reconnect through socket events and shows a clear, accessible connection banner.
- On reconnect during a match, the client rejoins/resumes per the contract and replaces local match state with the full authoritative snapshot.
- Never rely on patched local state or missed events to reconstruct the match.
- If the contract defines a reconnect grace window and forfeit/abandonment outcome, render the server outcome only.

### 7.5 Timers and deadlines

- The server provides authoritative timing (start/deadline timestamps or remaining time plus server clock reference).
- The UI may run a local interval solely to render remaining time smoothly. It derives display from server timestamps and a measured server clock offset where provided.
- When the display reaches zero, show "Time's up - awaiting server" and wait for the server's resolve/expire event. Never treat client time as the official deadline.
- Keep high-frequency timer updates isolated to a small component/hook to avoid re-rendering the whole match view.

### 7.6 Match completion

- Render the official result only from the server's completion event/snapshot.
- Never calculate official scores, winners, draws or XP on the client.
- After completion, refresh profile/leaderboards/achievements through the approved interface from the match-completion integration contract (#4); handle eventual consistency with loading/refresh states.
- Duplicate completion events must be idempotent in the UI.

### 7.7 Required UI states

The live match experience must render: loading/joining, waiting for opponent, match starting, question active, answer selected/submitting, answer accepted/rejected/expired feedback, opponent disconnected, reconnecting, question expired, match completed and server/recoverable error. Each state has visible text (not color alone) and appropriate assistive announcements.

## 8. Styling and design system

Implemented in UI-ARCH-001; the complete specification (palette, contrast pairs, typography scale, spacing, radii, shadows, motion, component inventory and gameplay rules) lives in [`design-system.md`](design-system.md).

- **Direction — "The Duel Ledger":** dark-first ink navy surfaces, Arc Blue primary actions, Laurel Gold for focus/achievement/XP and Rally Teal for live/progress. A split-axis brand mark and mirrored score plates provide the signature; no neon glow, heavy glassmorphism or excessive gradients.
- **Typography:** Bricolage Grotesque (display/headings), Instrument Sans (body/controls), JetBrains Mono (scores, timers, labels, ledger indices). Base body 16px; labels/captions 12px minimum.
- **Tokens:** all values live in `styles/tokens.css` as primitive palette values mapped to semantic roles. Components consume semantic tokens only; raw hex values in component CSS are not allowed.
- **Styling:** CSS Modules per component; `styles/base.css` holds reset, focus ring, skip link and reduced-motion defaults. No Tailwind, CSS-in-JS or global utility bloat.
- **Focus:** a single 2px Laurel Gold `:focus-visible` outline with 2px offset (≥ 10:1 contrast on all surfaces) plus focus-within treatment on the input wrapper.
- **Feedback:** buttons (primary/secondary/ghost/danger, 3 sizes, loading), fields (label/hint/error/disabled/compact), badges, avatars, cards, progress bars, modal, dropdown, tabs, spinner, skeleton, empty/error states and toast notifications.
- **Gameplay UI:** eight presentational components under `features/gameplay/components` and a static assembly at `/play`; they cover score plates, opponent phase, countdown urgency, question card, answer feedback states, match phase, connection status and official result variants. They do not calculate scores, winners, XP or deadlines.

## 9. Accessibility checklist

- Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page and logical heading order.
- Skip-to-content link; full keyboard operation for navigation, forms, modals, answer options and timer-independent controls.
- Visible focus indicators with sufficient contrast; focus trap and Escape handling in modal dialogs.
- Form labels, `aria-describedby` for hints/errors, `aria-invalid` on erroneous fields, inline error summary where helpful.
- Live regions for submission feedback, score changes, connection status and match phase changes, used sparingly to avoid noise.
- Answer options are native buttons (`AnswerOption`) with visible text tags for Selected/Correct/Incorrect, `aria-pressed` on selection and native Enter/Space activation; they never rely on color alone.
- Color is never the only indicator; contrast meets WCAG AA; zoom up to 200% remains usable.
- Countdown announcements are throttled (do not announce every second); urgent expiry can use an appropriate alert.
- Respect `prefers-reduced-motion`.

## 10. Performance guidelines

- Lazy-load route groups and heavy admin features.
- Use TanStack Query caching/stale times to avoid redundant calls; deduplicate in-flight requests.
- Paginate leaderboards, match history and admin lists.
- Select narrow query results and memoize expensive derived lists only when profiling shows need.
- Isolate timer ticks and socket-driven score updates to the smallest components; avoid putting high-frequency values in broad context providers.
- Optimize fonts/images/SVGs; keep the production bundle reviewed in PRs.

## 11. Testing strategy

| Level                      | Tooling                                                                       | Coverage focus                                                                                                           |
| -------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Unit/component             | Vitest + React Testing Library + jest-dom + user-event (jsdom)                | Primitives, feedback, modal/dropdown/tab keyboard behavior, gameplay components, static preview, shell/routing.          |
| Routing                    | Vitest + RTL                                                                  | Public/protected/admin routes, redirects, not-found/forbidden.                                                           |
| API integration (frontend) | Vitest + MSW                                                                  | Request shapes, success/error envelopes, validation errors, 401/403, retries/cancellation.                               |
| Socket integration         | Vitest with mock socket server/event fixtures; real backend integration later | Subscription cleanup, duplicate/out-of-order events, reconnect snapshot, timer display behavior, completion handling.    |
| End-to-end                 | Playwright (Phase 4)                                                          | Register/login, category selection, two-user match, live score, reconnect, results, progression and leaderboard updates. |
| Accessibility/responsive   | Automated checks + manual keyboard/contrast/viewport review                   | WCAG AA target, desktop/laptop/tablet and mobile-friendly widths.                                                        |

Current automated gate (Arena game experience branch): `npm run check` (format check, ESLint with zero warnings, `tsc -b`, **23 test files / 114 tests**, production build) executed locally; CI job `Web quality gates` runs when a PR targets `main`. Vitest runs with bounded workers (`maxWorkers: 4`) and 4s async-query timeout so jsdom suites remain deterministic on small runners. Tests cover guards/return paths/layouts (FE-002) plus hero duel, practice lobby/category/timer/keyboard/feedback/result review/rematch and ladder preview. Browser QA (Chrome DevTools Protocol, 20/20 checks, zero console errors, zero horizontal overflow at 1440×1000 and 390×844) is captured in [`docs/project-management/evidence/arena-experience/`](../project-management/evidence/arena-experience/).

## 12. Environment configuration

Planned public frontend variables (names confirmed when contracts are approved):

- `VITE_API_BASE_URL` - base URL for REST API.
- `VITE_SOCKET_URL` - Socket.IO server URL.

Rules:

- Parse and validate environment values in one module; fail clearly on missing required values.
- Never place secrets, database URLs, JWT signing keys or admin credentials in `VITE_` variables.
- Commit `.env.example` when variables are introduced; document local and deployment values.

## 13. Implementation sequence

1. **Phase 0 (complete, PR #9):** workspace tooling, scaffold, CI gate, architecture and contract governance.
2. **Phase 1 (in progress):**
   - **UI-ARCH-001:** design tokens, fonts, 17 reusable primitives (all 15 required components plus `IconButton` and `Alert`), app shell with responsive navigation, app router with lazy placeholders, living `/design` reference, presentational gameplay components + `/play` static preview, component/shell tests and documentation. Closes issue #5 and establishes the shell portion of #6.
   - **FE-002 / #6 routing, layouts and access guards:** Public/Authenticated/Admin layouts, `AuthenticationGuard`/`AdminGuard`, safe return-path validation, route-level loading/forbidden/not-found/error states, injectable session interface + deterministic test provider, login/admin placeholders, accessibility/focus/mobile navigation and tests. Implemented on a branch stacked on PR #13; real session adapter and login UI remain #7/#8.
   - **Arena game experience (stacked on PR #18):** interactive game-focused public experience — Duel Stage hero preview, local 5-round Practice Arena with 20s timer, rival Nova, speed scoring, explanations, round review/rematch, category links, Arena Ladder preview and game-focused public navigation/CTA. Local practice is explicitly labelled; no backend/live match/XP claims.
   - **#7 (blocked by #2):** API client, TanStack Query, MSW, real `SessionAdapter`/session services (replaces the unconfigured placeholder).
   - **#8 (blocked by #2/#7):** registration/login/onboarding wired to the approved auth API (replaces the `/login` placeholder).
   - **#10/#11 (Prashik) and #3/#4/#12 (Roshan):** backend scaffold, auth APIs and gameplay contracts/implementation in parallel.
3. **Phase 2:** dashboard, profile, categories, leaderboards, achievements, admin UI against approved APIs.
4. **Phase 3:** Socket.IO client/state layer, matchmaking, live duel wiring, official results and progression refresh.
5. **Phase 4:** integration, E2E (two users), responsive, accessibility, error and reconnection testing.
6. **Phase 5:** deployment, production verification, documentation, demo.

Detailed tasks are in [`docs/project-management/backlog.md`](../project-management/backlog.md).
