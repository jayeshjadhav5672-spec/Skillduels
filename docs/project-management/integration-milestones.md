# Integration Milestones

Status snapshot: 2026-12-24. These milestones define the order in which SkillDuels capabilities are integrated and verified. A milestone is complete only when its exit criteria are evidenced, not merely because code was merged.

Must-priority SRS requirements must be completed before optional gamification enhancements.

## Milestone summary

| Milestone | Phase   | Goal                                                                       | Primary owners                         | Current status        |
| --------- | ------- | -------------------------------------------------------------------------- | -------------------------------------- | --------------------- |
| M0        | Phase 0 | Engineering foundation and contract coordination                           | Shravan, Prashik, Roshan               | In review (PR for #1) |
| M1        | Phase 1 | Frontend foundation and authentication vertical slice                      | Shravan, Prashik                       | Blocked by M0 / #2    |
| M2        | Phase 2 | Core learning, profile, leaderboard and admin features                     | Shravan, Prashik                       | Not started           |
| M3        | Phase 3 | Real-time two-player gameplay vertical slice with progression handoff      | Roshan, Shravan, Prashik               | Not started           |
| M4        | Phase 4 | Quality: integration, E2E, accessibility, responsive, security, resilience | Shravan (coordinator), Prashik, Roshan | Not started           |
| M5        | Phase 5 | Release and production verification                                        | Shravan, Prashik, Roshan               | Not started           |

---

## M0 - Phase 0: Foundation

**Objective:** Establish repository governance, architecture, ownership boundaries, contract coordination, templates, CI and backlog before feature development.

**Entry criteria:** Empty repository verified.

**Deliverables (issue #1):**

- Repository configuration, labels, milestones, initial issues.
- README, CONTRIBUTING, architecture overview, frontend architecture, ownership boundaries, ADRs (Proposed).
- Contract registry and draft capability documents for REST (#2), Socket.IO (#3) and match-completion handoff (#4).
- Minimal React + TypeScript + Vite scaffold with lint, format, type-check, test and build tooling.
- Issue templates, PR template, CODEOWNERS, CI workflow with `Web quality gates`.
- Backlog, integration milestones, requirements traceability and release checklist.

**Exit criteria:**

- [ ] Foundation PR linked to #1 is approved by at least one team member other than the author and merged (no self-approval).
- [ ] CI (`Web quality gates`) is green on the PR and on `main`.
- [ ] Architecture, ownership and ADRs are accepted (proposed status updated after approval).
- [ ] Contract issues #2, #3, #4 are assigned with clear scope and dependencies.
- [ ] No product features are claimed as implemented.

**Dependencies:** None.

---

## M1 - Phase 1: Frontend Foundation and Authentication Vertical Slice

**Objective:** Deliver the application shell, design system and a real end-to-end authentication flow against Prashik's backend.

**Primary owners:** Shravan (frontend), Prashik (auth/users REST contract and APIs). Roshan reviews auth handshake needs for Socket.IO.

**Entry criteria:** M0 complete; REST contract v0.1 (#2) approved.

**Deliverables:**

- Shravan: design system + accessible primitives (#5), routing/layouts/guards (#6), API client + auth session (#7), auth screens/onboarding if required (#8).
- Prashik: REST API v0.1 implementation for registration, login, logout/session, current user and required token lifecycle; server-side validation and authorization; backend test suite and CI gates.
- Roshan: Socket.IO contract v0.1 (#3) completed in parallel; backend scaffold shared with Prashik completed without conflicting with M1 auth modules.

**Exit criteria:**

- [ ] User can register, log in, restore a valid session, log out and see clear validation/server/network errors in the browser against the real backend.
- [ ] Protected and admin route guards work; admin routes reject non-admin users server-side and show forbidden UI client-side.
- [ ] Design primitives meet keyboard/contrast/state requirements with component tests.
- [ ] API client and auth layer pass tests for success, validation error, 401/403, rate limit/server error, retry bounds and cancellation.
- [ ] Backend auth tests and CI gates pass.
- [ ] No invented endpoints remain; contract/type/doc updates are merged.

**Dependencies:** #2 approved; M0 merged.

---

## M2 - Phase 2: Core Learning, Profile, Leaderboard and Admin Features

**Objective:** Deliver the non-realtime product surfaces against real APIs.

**Primary owners:** Shravan (frontend), Prashik (progression, profiles, content/admin, leaderboards). Roshan supports match-history data source coordination.

**Entry criteria:** M1 complete; relevant REST contract capabilities approved.

**Deliverables:**

- Shravan: dashboard/profile (SD-105), categories (SD-106 REST portion), global/weekly leaderboards (SD-107), achievements/badges/match history (SD-108), admin content management (SD-109).
- Prashik: categories, questions, admin moderation APIs, player profiles, match history read path (source coordinated with Roshan), XP/progression summary, achievements/badges and global/weekly leaderboards.
- Roshan: persisted match result read source agreed for match history; no progression calculation.

**Exit criteria:**

- [ ] Admin can create, edit, publish/moderation-state and archive questions and categories; non-admin access is rejected by the backend and evidenced by tests.
- [ ] Players can view categories, their profile, another player's safe public profile, achievements/badges and paginated match history.
- [ ] Global and weekly leaderboards render paginated server data with period metadata and current-player rank where supported.
- [ ] Loading, empty, error and forbidden states are implemented and tested across these views.
- [ ] Components/routes are keyboard accessible and verified at desktop, laptop and tablet widths.

**Dependencies:** M1; Prashik's content/progression APIs; #4 draft input for progression data shape.

---

## M3 - Phase 3: Real-Time Gameplay Vertical Slice and Progression Handoff

**Objective:** Deliver a complete two-player quiz battle over Socket.IO with authoritative scoring, reconnect recovery, official results and exactly-once progression updates.

**Primary owners:** Roshan (game engine, Socket.IO, results), Shravan (socket client, matchmaking/live duel/result UI), Prashik (XP/badges/leaderboards applied after completion). Shravan coordinates integration.

**Entry criteria:** M2 core APIs available; Socket.IO contract v0.1 (#3) and completion integration contract (#4) approved.

**Deliverables:**

- Roshan: Socket.IO gateway/auth, matchmaking queue, match rooms, game engine, server timers, answer validation, official scoring, result persistence, reconnect/resync and abandonment/forfeit handling; backend realtime tests.
- Shravan: socket client/state layer (SD-110), categories + matchmaking lobby (SD-106), live duel interface (SD-111), match result and progression refresh UI (SD-112).
- Prashik: idempotent progression application from the completion payload (XP, badges, ranks, leaderboards), failure recovery/reconciliation, tests.

**Exit criteria:**

- [ ] Two independent authenticated users are matched from the queue and complete a full match with live questions, countdowns, answer submissions, feedback and live official scores.
- [ ] Server rejects late/invalid/duplicate answers; the correct answer is never sent before resolution; client displays no official state it computed itself.
- [ ] A mid-match disconnect and reconnect within the grace window resynchronizes from the authoritative snapshot; disconnect beyond the grace window produces the server-decided outcome.
- [ ] Both clients render the same official result; a draw case is verified.
- [ ] XP, badges and leaderboard updates are applied exactly once per match; duplicate completion does not double-apply; failure/retry is demonstrated.
- [ ] Profile/leaderboard UI refreshes to updated values without client-side XP/score calculation.
- [ ] Socket event contract tests and two-user integration tests pass.

**Dependencies:** #3, #4, M2, backend realtime and progression implementations.

---

## M4 - Phase 4: Quality and Hardening

**Objective:** Prove the integrated application meets must-have functional and non-functional requirements.

**Primary owners:** Shravan (test coordination, frontend quality), Prashik and Roshan (backend tests, security fixes).

**Entry criteria:** M3 functional flows implemented.

**Deliverables:** Tasks SD-113 (API/error/reconnection integration suite), SD-114 (component/routing/accessibility/responsive pass), SD-115 (two-user E2E), SD-116 (security review), plus backend owner test suites.

**Exit criteria:**

- [ ] Registration, login, authenticated access, category loading, matchmaking, question rendering, answer submission, live score sync, reconnection, completion and XP/leaderboard updates are covered by automated or evidenced integration tests.
- [ ] Component/routing tests cover auth flows, form validation, dashboard loading, API error handling, leaderboard rendering and match UI states.
- [ ] Two-user E2E tests use realistic flows and isolated data, with recorded results.
- [ ] Responsive verification at desktop, laptop and tablet (and mobile-friendly widths where feasible) is recorded.
- [ ] Accessibility verification (keyboard-only, focus, labels, contrast, live announcements) is recorded; critical blockers resolved.
- [ ] Security review findings are resolved or explicitly accepted; negative authorization tests exist.
- [ ] All must-priority requirements in [requirements-traceability.md](requirements-traceability.md) are verified; no open critical/high defects.
- [ ] CI is green with all frontend and backend gates.

**Dependencies:** M3.

---

## M5 - Phase 5: Release

**Objective:** Deploy and verify the production application with complete documentation and demo readiness.

**Primary owners:** Shravan (deployment coordination, frontend), Prashik and Roshan (backend deployment/configuration and data).

**Entry criteria:** M4 complete; release checklist owners assigned.

**Deliverables:** SD-117 release preparation and production verification; updated README, contracts, traceability and release notes; demo script and seeded demo data.

**Exit criteria:**

- [ ] Every item in [release-checklist.md](release-checklist.md) is checked with evidence.
- [ ] Frontend production build is deployed and connects to the production backend over HTTPS/WSS.
- [ ] Health check verified; production smoke flow with two users (or documented two-session demo) succeeds.
- [ ] Environment variables and secrets are configured outside the repository; no secret is present in the web bundle.
- [ ] Rollback/recovery path is documented; demo is prepared.
- [ ] Release notes and final task report record actual evidence.

**Dependencies:** M4.
