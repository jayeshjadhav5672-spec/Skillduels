# Frontend Architecture

Status: **Accepted** for Phase 0 (PR [#9](https://github.com/jayeshjadhav5672-spec/Skillduels/pull/9), 2026-12-24); updated for the Phase 1 design-system implementation (**UI-ARCH-001**). Backend contract details remain subject to owner approval in #2, #3 and #4.

Owner: Shravan. This document covers the implemented and target architecture for the React + TypeScript frontend. As of UI-ARCH-001, the design system, responsive application shell, routing foundation, toast provider, living design-system reference and static gameplay preview are implemented. REST/socket integration, route guards, TanStack Query and product features remain planned in the issue sequence below.

Design-system reference: [`design-system.md`](design-system.md).
Related decisions: [ADR-0001](adr/0001-monorepo-and-tech-stack.md), [ADR-0002](adr/0002-authoritative-match-state.md), [ADR-0003](adr/0003-frontend-application-architecture.md).

## 1. Goals

- Build a professional, competitive learning experience with consistent visual language.
- Make all user flows responsive on desktop, laptop and tablet (with mobile-friendly layouts where feasible) and fully keyboard accessible.
- Integrate REST and Socket.IO through typed, centralized layers without inventing contracts or duplicating backend logic.
- Handle loading, error, empty, reconnect and race-condition states explicitly.
- Keep the codebase modular, testable and easy for the team to review.

## 2. Technology choices (ADR-0003)

| Concern                              | Choice                                                                 | Status / notes                                                                                                                                                                                     |
| ------------------------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI runtime                           | React 19.3 + TypeScript 6 strict + Vite 8.4                            | Implemented (Phase 0). Three variable fonts (Bricolage Grotesque, Instrument Sans, JetBrains Mono) are self-hosted through `@fontsource-variable/*`; no runtime Google Fonts request.              |
| Routing                              | React Router 8.5                                                       | Implemented in UI-ARCH-001: `createBrowserRouter`, lazy page modules, route titles, error element, shell layout routes. Guards and authenticated/admin groups land in #6 once #2 defines sessions. |
| Server state                         | TanStack Query                                                         | Planned for #7; no server data is fetched yet.                                                                                                                                                     |
| Session / overlay / socket lifecycle | React Context + hooks                                                  | `ToastProvider`/`useToast` implemented. Query, Auth and Socket providers are added in #7 and Phase 3; no Redux/Zustand.                                                                            |
| Styling                              | CSS Modules + design tokens (CSS custom properties)                    | Implemented in UI-ARCH-001 (`styles/tokens.css`, `styles/base.css`, colocated `*.module.css`). No CSS framework or CSS-in-JS dependency.                                                           |
| Gameplay UI                          | Presentational components                                              | Implemented in UI-ARCH-001 under `features/gameplay/components`; assembled statically at `/play`. No Socket.IO client, timers, scoring or game engine.                                             |
| Realtime transport                   | Socket.IO client                                                       | Planned in Phase 3 against Roshan's approved contract (#3), behind a single managed reference from the provider.                                                                                   |
| Unit / component tests               | Vitest 5 + React Testing Library 16 + jest-dom + user-event (jsdom 29) | Implemented; 19 test files / 55 tests at UI-ARCH-001 (primitives, feedback, shell/routing, gameplay components, static preview).                                                                   |
| Network mocking                      | MSW (Mock Service Worker)                                              | Planned for #7 API integration tests.                                                                                                                                                              |
| End-to-end tests                     | Playwright (proposed)                                                  | Phase 4; two independent authenticated users for realtime flows.                                                                                                                                   |
| Validation                           | Shared contract schemas/types where feasible                           | Client validation mirrors, never replaces, server validation. Contracts #2/#3 are pending.                                                                                                         |

## 3. Current folder structure

Implemented in `apps/web/src/` (folders are created only when there is a real implementation need):

```text
apps/web/src/
├─ app/
│  ├─ App.tsx                  # AppProviders + RouterProvider
│  ├─ AppShell.tsx             # Skip link, sidebar/header/main shell, title + focus management
│  ├─ RouteFallback.tsx        # Suspense fallback for lazy pages
│  ├─ navigation.ts            # Typed sidebar navigation groups
│  ├─ providers/AppProviders.tsx   # ToastProvider now; Query/Auth/Socket later
│  └─ router/routes.tsx        # Lazy route tree, handle titles, errorElement
├─ components/
│  ├─ ui/                      # Icon, Button, ButtonLink, IconButton, Input, Card, Badge, Avatar, Modal, Dropdown, Tabs, ProgressBar, PageContainer (+ CSS Modules + tests)
│  ├─ feedback/                # Alert, Spinner, Skeleton, EmptyState, ErrorState, ToastProvider/useToast (+ CSS + tests)
│  └─ layout/                  # BrandMark, SidebarNav, ShellHeader, MobileNavDrawer, ProfilePreview (+ CSS Modules)
├─ features/
│  ├─ design-system/           # FoundationsPanel, ComponentsPanel, FeedbackPanel (living reference)
│  └─ gameplay/
│     ├─ components/           # PlayerScoreCard, OpponentStatus, CountdownTimer, QuestionCard, AnswerOption, MatchStatusIndicator, ConnectionStatus, MatchResultCard
│     └─ preview/              # DuelPreview static assembly + tests
├─ hooks/useFocusTrap.ts       # Drawer focus trap, Escape close, scroll lock, focus restore
├─ pages/                      # OverviewPage, PlayPage, LeaderboardPage, ProfilePage, DesignSystemPage, NotFoundPage, RouteErrorPage (+ CSS)
├─ styles/
│  ├─ tokens.css               # Primitive + semantic design tokens (single source of truth)
│  └─ base.css                 # Reset, document defaults, focus ring, skip link, reduced motion
├─ test/setup.ts               # jest-dom, RTL cleanup, async timeout, test utilities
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

## 4. Routing, shell and layouts

### Implemented in UI-ARCH-001

- **Router:** `createBrowserRouter` + `RouterProvider` in `app/App.tsx`; route tree in `app/router/routes.tsx` wrapped by `AppShell`.
- **Routes (placeholders contain no business logic):**
  - `/` — Overview (foundation narrative, design pillars, static scoreboard teaser).
  - `/play` — static duel interface preview built from gameplay components (sample data, labeled "Preview data").
  - `/leaderboard`, `/profile` — accessible placeholder pages explaining what arrives with Phase 2 and the approved REST contract.
  - `/design` — living design-system reference (Foundations, Components, Feedback tabs).
  - `*` — not-found page with recovery links; route-level error element with reload + overview actions.
- **Code splitting:** every page is a `React.lazy` module; `AppShell` wraps `<Outlet />` in `Suspense` with `RouteFallback` (`Spinner` with a status label).
- **Layout (`AppShell`):**
  - Skip link to `#main-content`.
  - Desktop/laptop (≥ 1024px): persistent left sidebar (`SidebarNav`) with brand, typed nav groups, active gold marker and build-status card.
  - Tablet/mobile (< 1024px): sticky header with menu button + brand; opening navigation renders `MobileNavDrawer` via portal with `role="dialog"`, focus trap, Escape/backdrop/nav-click dismissal, scroll lock and focus restoration.
  - Header on desktop shows section context, "Foundation preview" badge and compact `ProfilePreview`; on tablet shows brand + compact profile; on small mobile the profile area lives in the drawer.
- **Titles & focus:** route `handle.title` drives `document.title` (`Overview` → "SkillDuels — Competitive learning arena"; others → "<Title> · SkillDuels"). On client-side pathname change (not initial load) focus moves to `<main id="main-content" tabIndex={-1}>`. `NavLink` marks the current page with `aria-current="page"`.
- **Toast region:** `ToastProvider` wraps the router in `AppProviders`; notifications render in a fixed viewport outside page flow.

### Planned in #6 and later

- Public, authenticated and admin route groups plus guards once the REST contract (#2) defines session shape, token lifecycle and roles.
- Unauthenticated users redirect to login with a safe return path; non-admin users see a forbidden state; backend authorization remains authoritative.
- Final `PublicLayout`, `AuthenticatedLayout` and `AdminLayout` variants as landing/auth/dashboard/admin screens are implemented.
- Sidebar navigation items for admin/dashboard are added only when those routes have real content.

## 5. State management

Current state (UI-ARCH-001): local component state, route location, the toast context and drawer/modal focus state only. No server data, authentication or socket state exists yet. Target approach:

| State type                                                    | Approach                                                                                                                                                                     |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server data (profiles, categories, leaderboards, admin lists) | TanStack Query with a query-key factory; explicit stale times; invalidation after mutations.                                                                                 |
| Auth/session                                                  | Small `AuthProvider` exposing `user`, `status`, `login`, `register`, `logout`; tokens handled exactly as agreed in the REST contract (#2) and never exposed in logs or URLs. |
| Live match                                                    | Feature reducer/state machine fed by server-authoritative socket events (`connecting`, `waiting`, `in_progress`, `reconnecting`, `completed`, `error`).                      |
| Local UI state                                                | Component state; lift only when shared.                                                                                                                                      |
| Forms                                                         | Controlled forms or small typed form hooks; server field errors mapped to fields; passwords kept only as long as needed.                                                     |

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

Current automated gate (UI-ARCH-001): `npm run check` (format check, ESLint with zero warnings, `tsc -b`, **19 test files / 55 tests**, production build) executed in CI job `Web quality gates`. Vitest runs with bounded workers (`maxWorkers: 4`) and 4s async-query timeout so jsdom suites remain deterministic on small runners.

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
   - **UI-ARCH-001 (this task):** design tokens, fonts, 17 reusable primitives (all 15 required components plus `IconButton` and `Alert`), app shell with responsive navigation, app router with lazy placeholders, living `/design` reference, presentational gameplay components + `/play` static preview, component/shell tests and documentation. Closes issue #5 and establishes the shell portion of #6.
   - **#6 remainder:** route guards, authenticated/admin route groups once #2 is approved.
   - **#7 (blocked by #2):** API client, TanStack Query, MSW, auth/session services.
   - **#8 (blocked by #2/#7):** registration/login/onboarding wired to the approved auth API.
   - **#10/#11 (Prashik) and #3/#4/#12 (Roshan):** backend scaffold, auth APIs and gameplay contracts/implementation in parallel.
3. **Phase 2:** dashboard, profile, categories, leaderboards, achievements, admin UI against approved APIs.
4. **Phase 3:** Socket.IO client/state layer, matchmaking, live duel wiring, official results and progression refresh.
5. **Phase 4:** integration, E2E (two users), responsive, accessibility, error and reconnection testing.
6. **Phase 5:** deployment, production verification, documentation, demo.

Detailed tasks are in [`docs/project-management/backlog.md`](../project-management/backlog.md).
