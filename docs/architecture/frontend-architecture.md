# Frontend Architecture

Status: **Accepted** for Phase 0 (PR [#9](https://github.com/jayeshjadhav5672-spec/Skillduels/pull/9), 2026-12-24). Backend contract details remain subject to owner approval in #2, #3 and #4.

Owner: Shravan. This document covers the target architecture for the React + TypeScript frontend. The current scaffold contains only tooling, a placeholder page and a smoke test; libraries and folders described as planned are introduced in Phase 1 issues.

Related decisions: [ADR-0001](adr/0001-monorepo-and-tech-stack.md), [ADR-0002](adr/0002-authoritative-match-state.md), [ADR-0003](adr/0003-frontend-application-architecture.md).

## 1. Goals

- Build a professional, competitive learning experience with consistent visual language.
- Make all user flows responsive on desktop, laptop and tablet (with mobile-friendly layouts where feasible) and fully keyboard accessible.
- Integrate REST and Socket.IO through typed, centralized layers without inventing contracts or duplicating backend logic.
- Handle loading, error, empty, reconnect and race-condition states explicitly.
- Keep the codebase modular, testable and easy for the team to review.

## 2. Technology choices (proposed in ADR-0003)

| Concern                  | Choice                                                     | Notes                                                                                               |
| ------------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| UI runtime               | React 19 + TypeScript + Vite                               | Scaffolded and verified in Phase 0.                                                                 |
| Routing                  | React Router                                               | Route groups, lazy routes, guards; added in issue #6.                                               |
| Server state             | TanStack Query                                             | Caching, retries, invalidation, loading/error states; added when first REST integration lands (#7). |
| Session/socket lifecycle | React Context + dedicated hooks/services                   | Kept small; no global store library unless an ADR justifies it.                                     |
| Styling                  | CSS Modules + global design tokens (CSS custom properties) | No CSS framework dependency; tokens implemented in #5.                                              |
| Realtime                 | Socket.IO client                                           | Wrapped by a single service/provider; added in Phase 3.                                             |
| Unit/component tests     | Vitest + React Testing Library + jest-dom (jsdom)          | Configured in Phase 0.                                                                              |
| Network mocking          | MSW (Mock Service Worker)                                  | Planned for API integration tests in #7.                                                            |
| End-to-end tests         | Playwright (proposed)                                      | Added in Phase 4; two independent authenticated users for realtime flows.                           |
| Validation               | Shared contract schemas/types where feasible               | Client validation mirrors, never replaces, server validation.                                       |

## 3. Target folder structure

```text
apps/web/src/
├─ components/
│  ├─ ui/                 # Button, Input/FormField, Card, Badge, Avatar, Alert, Spinner, Modal, EmptyState, ErrorState
│  └─ ...                 # Small shared composite components
├─ features/
│  ├─ auth/
│  ├─ dashboard/
│  ├─ profile/
│  ├─ leaderboard/
│  ├─ categories/
│  ├─ matchmaking/
│  ├─ live-match/
│  ├─ match-results/
│  ├─ achievements/
│  └─ admin/
├─ layouts/               # PublicLayout, AuthenticatedLayout, AdminLayout
├─ pages/                 # Route-level screens composed from features
├─ routes/                # Route definitions, lazy imports, guards
├─ services/              # apiClient, authService, profileService, categoryService, leaderboardService, matchService, socket service
├─ hooks/                 # useAuth, useApiQuery, useSocketEvent, useMatchState, etc.
├─ providers/             # QueryClientProvider, AuthProvider, SocketProvider, ErrorBoundary
├─ lib/                   # Pure utilities, env parsing, formatting
├─ styles/                # Design tokens, base styles, shared utilities
├─ test/                  # Setup, render helpers, fixtures, MSW handlers
└─ types/                 # Frontend-only UI types (shared DTOs come from packages/contracts)
```

Rules:

- `pages/` composes features and layouts; it does not contain large amounts of business logic.
- Feature code stays inside its `features/<name>/` folder (components, hooks, helpers, tests).
- Cross-feature reusable UI belongs in `components/ui/`; do not create duplicate buttons, inputs or modals.
- Shared REST/socket access lives in `services/` and `hooks/`; no component calls `fetch` or creates sockets directly.
- The `@/` path alias maps to `apps/web/src/`.

## 4. Routing and layouts

- **Public routes:** landing, login, registration (and onboarding only if approved in the product flow).
- **Authenticated routes:** dashboard, categories, matchmaking, live match, match results, profile, leaderboards, achievements.
- **Admin routes:** admin dashboard and content/question/category management, accessible only to server-confirmed admin roles.
- Layouts:
  - `PublicLayout`: marketing/auth shell with semantic header, main and footer.
  - `AuthenticatedLayout`: primary navigation, player summary, connection indicator slot, main content.
  - `AdminLayout`: admin navigation and content-management shell, still using the same design system.
- Use React Router layout routes and `lazy()` for route-level code splitting.
- Route guards are a UX mechanism: unauthenticated users are redirected to login with a safe return path; non-admin users see a forbidden state. Backend authorization remains authoritative.
- On navigation, update `document.title`, move focus to the main heading/main region and provide a skip link.
- Provide not-found, forbidden and route-level error boundaries with recovery actions.

## 5. State management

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

## 8. Styling and design direction

The design system is implemented in issue #5 using CSS Modules and global tokens. This section records the proposed direction to keep Phase 1 work consistent with SkillDuels' identity: competitive, learning-focused, progress-oriented, trustworthy and clear.

### 8.1 Candidate tokens (to be verified in #5)

| Category    | Direction                                                                                                                                                                                            |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primary     | Electric cyan/sky (`#38bdf8` / `#0ea5e9` family) for primary actions, focus and active competition states.                                                                                           |
| Secondary   | Lime/green (`#a3e635` / `#22c55e` family) for progress, success and XP-positive feedback.                                                                                                            |
| Accent      | Amber (`#f59e0b` family) for streaks/highlights and warning; red (`#ef4444` / `#f87171` family) for errors/destructive actions.                                                                      |
| Surfaces    | Deep navy/slate dark theme baseline (`#070b14`, `#0f172a`, `#1e293b`), with light text (`#f1f5f9`) and muted slate (`#94a3b8`). A light theme is optional until must-have requirements are complete. |
| Typography  | One sans-serif family stack (system UI or a self-hosted/open font added with approval); clear scale for display, headings, body, labels and mono for timers/numbers.                                 |
| Spacing     | 4px base scale: 4, 8, 12, 16, 24, 32, 48, 64.                                                                                                                                                        |
| Radii       | Small 6px, medium 10px, large 16px, pill for badges/avatars.                                                                                                                                         |
| Shadows     | Restrained elevation tokens for cards, dropdowns and modals; avoid heavy shadows.                                                                                                                    |
| Breakpoints | Desktop >= 1280px, laptop 1024-1279px, tablet 768-1023px, mobile < 768px (mobile-friendly support).                                                                                                  |
| Motion      | Short 150-200ms transitions; respect `prefers-reduced-motion`; no distracting movement in live gameplay.                                                                                             |

Contrast must be verified against WCAG AA before tokens are adopted; the values above are candidates, not approved tokens.

### 8.2 Component rules

- Define button variants (primary, secondary, ghost, danger) with default/hover/active/focus-visible/disabled/loading states.
- Form fields include label, hint/error slots, required indicator, disabled/readonly and focus states with visible focus rings.
- Status and feedback use text plus icons/color; optional sounds must be off by default and never the only cue.
- Loading uses consistent spinners/skeletons; empty and error states include a clear next action.
- Use CSS Modules scoped to components; global CSS is limited to tokens, reset/base styles and documented utilities.

## 9. Accessibility checklist

- Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page and logical heading order.
- Skip-to-content link; full keyboard operation for navigation, forms, modals, answer options and timer-independent controls.
- Visible focus indicators with sufficient contrast; focus trap and Escape handling in modal dialogs.
- Form labels, `aria-describedby` for hints/errors, `aria-invalid` on erroneous fields, inline error summary where helpful.
- Live regions for submission feedback, score changes, connection status and match phase changes, used sparingly to avoid noise.
- Answer options are operable as a radio group or buttons with clear selected/submitted/disabled states and keyboard shortcuts that do not conflict with assistive technology.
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
| Unit/component             | Vitest + React Testing Library + jest-dom                                     | Primitives, forms, guards, hooks, live-match state rendering, error/loading states.                                      |
| Routing                    | Vitest + RTL                                                                  | Public/protected/admin routes, redirects, not-found/forbidden.                                                           |
| API integration (frontend) | Vitest + MSW                                                                  | Request shapes, success/error envelopes, validation errors, 401/403, retries/cancellation.                               |
| Socket integration         | Vitest with mock socket server/event fixtures; real backend integration later | Subscription cleanup, duplicate/out-of-order events, reconnect snapshot, timer display behavior, completion handling.    |
| End-to-end                 | Playwright (Phase 4)                                                          | Register/login, category selection, two-user match, live score, reconnect, results, progression and leaderboard updates. |
| Accessibility/responsive   | Automated checks + manual keyboard/contrast/viewport review                   | WCAG AA target, desktop/laptop/tablet and mobile-friendly widths.                                                        |

Current Phase 0 automated gate: `npm run check` (format, lint, type-check, test, build) executed in CI job `Web quality gates`.

## 12. Environment configuration

Planned public frontend variables (names confirmed when contracts are approved):

- `VITE_API_BASE_URL` - base URL for REST API.
- `VITE_SOCKET_URL` - Socket.IO server URL.

Rules:

- Parse and validate environment values in one module; fail clearly on missing required values.
- Never place secrets, database URLs, JWT signing keys or admin credentials in `VITE_` variables.
- Commit `.env.example` when variables are introduced; document local and deployment values.

## 13. Implementation sequence

1. **Phase 0 (done in foundation PR):** tooling scaffold, test setup, CI gate, architecture docs.
2. **Phase 1:** design system (#5), routing/layouts/guards (#6), API client/auth session (#7, blocked by #2), auth screens (#8, blocked by #2).
3. **Phase 2:** dashboard, profile, categories, leaderboards, achievements, admin UI.
4. **Phase 3:** socket client/state layer, matchmaking, live duel, results.
5. **Phase 4:** integration, E2E, responsive, accessibility, error and reconnection testing.
6. **Phase 5:** deployment, verification, documentation, demo.

Detailed tasks are in [`docs/project-management/backlog.md`](../project-management/backlog.md).
