# ADR-0003: Frontend Application Architecture

- Status: Accepted (2026-12-24, Phase 0 PR #9)
- Date: 2026-12-24
- Deciders: Shravan (@jayeshjadhav5672-spec, frontend owner), reviewed by Prashik and Roshan for integration impact
- Related issues: [#1](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/1), [#5](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/5), [#6](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/6), [#7](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/7)

## Context

The frontend must deliver a responsive, accessible competitive learning platform with public, authenticated and admin areas, REST-backed data screens and a real-time live duel interface. It must stay type-safe against backend contracts, avoid unnecessary state libraries or dependencies, handle API/socket failure states explicitly and remain easy for a small team to maintain.

The Phase 0 scaffold currently includes only React 19, TypeScript 6 (strict), Vite 8, ESLint, Prettier, Vitest and React Testing Library. The choices below guide the libraries added in Phase 1 and Phase 3 issues.

## Decision

1. **Routing: React Router.**
   - Layout routes for public, authenticated and admin areas; lazy route modules; explicit not-found/forbidden/error states.
   - Route guards use the session layer for UX and rely on server authorization for security.
2. **Server state: TanStack Query.**
   - Query-key factory, caching/stale-time conventions, invalidation after mutations, loading/error states.
   - No duplication of server data into a separate global store.
3. **Client/session state: React Context + hooks.**
   - A small auth/session provider and a socket lifecycle provider. No Redux or Zustand unless a concrete need is documented in a new ADR.
   - Live match state uses a reducer/state machine scoped to the match feature.
4. **API access: one centralized typed client.**
   - `fetch`-based client wrapper with base URL config, auth attachment per approved contract, normalized errors, cancellation and bounded retries.
   - Service modules per domain; components never call `fetch` or invent endpoints.
5. **Styling: CSS Modules + global design tokens.**
   - Tokens as CSS custom properties (color, typography, spacing, radii, shadows, breakpoints, focus, motion).
   - CSS Modules for component-scoped styles. No Tailwind or external CSS-in-JS dependency.
   - Visual direction and accessibility rules are in `docs/architecture/frontend-architecture.md`; primitives are built in #5.
6. **Realtime: Socket.IO client behind a single managed service/provider.**
   - Typed events from shared contracts, cleanup-safe hooks, no duplicate subscriptions, server-authoritative state, snapshot resync on reconnect, display-only timers. See ADR-0002.
7. **Shared types: `@skillduels/contracts` (planned).**
   - REST DTOs, socket event maps and enums come from the shared package once contracts are approved; no duplicated DTO declarations in the web app.
8. **Testing: Vitest + React Testing Library + jest-dom now; MSW for HTTP mocking and Playwright for E2E in later phases.**
   - Component tests verify roles/labels/user-visible behavior.
   - Real-time E2E tests use two independent authenticated users.
9. **Environment: public `VITE_` variables only**, parsed in one module; no secrets in the browser.

## Consequences

### Positive

- Minimal, well-supported dependency set aligned with the existing Vite scaffold.
- Server data caching and invalidation are standardized; less ad-hoc loading logic.
- CSS Modules avoid framework lock-in and runtime styling overhead while tokens enforce visual consistency.
- Clear boundaries between server state, session, socket lifecycle and match state.

### Negative / risks

- TanStack Query, React Router and MSW are additional dependencies with version upkeep; they are introduced only in the issues that need them (no unused packages in Phase 0).
- CSS Modules require discipline to avoid one-off styles; #5 must provide primitives and token usage guidance.
- Context providers must be split so high-frequency match updates do not re-render the whole app.

### Follow-ups

- #5 defines and verifies tokens and primitives (including contrast checks).
- #6 adds React Router, layouts, guards and error boundaries.
- #7 adds TanStack Query, MSW and the API client against REST contract v0.1 (#2).
- Phase 3 adds Socket.IO client and typed event layer against socket contract v0.1 (#3).

## Alternatives considered

- **Tailwind CSS:** viable, but adds framework configuration and utility-class review overhead; CSS Modules + tokens give explicit component boundaries and no extra runtime/tooling.
- **Redux Toolkit / Zustand:** unnecessary for this scope; TanStack Query handles server state and Context covers session/socket lifecycle.
- **Custom fetch hooks without a query library:** rejected because caching, deduplication, invalidation and error/retry states would be reimplemented inconsistently.
- **Client-side validation libraries:** deferred; typed form hooks/validation can be added per feature if complexity justifies it, using contract-aligned rules.

## Approval

Accepted in Phase 0 via PR #9 under Shravan's team-lead review responsibility. Prashik and Roshan remain reviewers for integration-affecting changes; material deviations from this architecture require a follow-up ADR or approved contract change.
