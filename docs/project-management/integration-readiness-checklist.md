# Integration Readiness Checklist

Status snapshot: **2026-12-25** (Issue [#16](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/16)).
Owner: Shravan. Reviewers: Prashik, Roshan.

Legend: `[x]` = verified complete with evidence; `[ ]` = not complete or blocked. A checked item must reference actual evidence (PR, issue, contract status or CI result), not an assumption. Related: [milestone-tracker.md](milestone-tracker.md), [dependency-matrix.md](dependency-matrix.md), [risk-register.md](risk-register.md).

## 1. Repository and governance baseline

- [x] `main` protected: 1 approving review required, stale reviews dismissed, `Web quality gates` required and strict, conversation resolution required, admins enforced, force pushes/deletions disabled (verified via GitHub branch protection API, 2026-12-25).
- [x] Phase 0 foundation merged via PR #9 (`3d9e26f` on `main`); Issue #1 closed.
- [x] CI workflow `Web quality gates` exists and runs format, ESLint, type-check, tests and build.
- [x] Labels, milestones M0–M5, templates and CODEOWNERS exist.
- [ ] GitHub Projects v2 delivery board created — **not created**; active `gh` token lacks `project`/`read:project` scope (`gh project list` fails). Runbook in [github-workflow-setup.md](github-workflow-setup.md). Owner: Shravan.
- [ ] SRS v1.2 acceptance baseline stored/linked in the repository — **not found** in repo or workspace on 2026-12-25. Owner: Shravan/team (see [srs-acceptance-matrix.md](srs-acceptance-matrix.md)).

## 2. PR #13 — UI-ARCH-001 frontend foundation (closes #5)

- [x] Implementation complete on branch `feature/UI-ARCH-001-design-system` (6 commits, latest `5a22390`): Duel Ledger tokens, 17 primitives, responsive shell/sidebar/drawer, lazy routes, `/design` gallery, 8 presentational gameplay components + static `/play` preview, docs and 11 screenshots.
- [x] CI `Web quality gates` green on PR #13 (verified check status `SUCCESS` on 2026-12-25).
- [x] Review requested from Prashik and Roshan.
- [ ] Genuine non-author approval received — **0 reviews submitted**; `mergeState=BLOCKED` (`REVIEW_REQUIRED`). Shravan is the author and **must not** self-approve or bypass branch protection.
- [ ] All review comments addressed — no comments/reviews exist yet; apply when reviewers respond.
- [ ] PR #13 merged to `main`.
- [ ] Issue #5 closed (will close when PR #13 merges; currently OPEN).
- [ ] Merged application verified on `main` — `main` is still at `3d9e26f` with the Phase 0 placeholder; after merge, verify `npm ci`, `npm run check`, routes `/`, `/play`, `/design`, responsive checks.
- **Gate decision:** Frontend foundation is **not merged/ready** until a non-author approval lands and PR #13 merges.

## 3. REST API contract #2 — Prashik

- [x] Draft exists on `feature/2-rest-api-contract-v0-1` (`4b2e1bb`, branch tip `37b9eda`): API conventions, auth/JWT/refresh cookie model, RBAC matrix, 29 endpoints, error catalogue, pagination/security/testing, OD-01..OD-12.
- [x] Preliminary frontend/integration review posted on Issue #2 ([comment](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2#issuecomment-8042013294)) with findings A1–A6, B, C, D and OD recommendations.
- [ ] Blocking findings **A1–A6** resolved:
  - [ ] A1: OD-02 deployment origin topology / refresh cookie `SameSite` / exact origins / `Vary: Origin` / remove or fully spec cross-site fallback.
  - [ ] A2: OD-03 multi-tab refresh race; remove "30 seconds?" placeholder; concrete Web Locks/BroadcastChannel + single-flight policy and fallback.
  - [ ] A3: OD-01 auto-login on registration + deferred verification decided and documented (no onboarding).
  - [ ] A4: OD-05 email-only login confirmed.
  - [ ] A5: logout/logout-all precedence, expired Bearer + valid cookie behaviour, CSRF wording, cookie-clearing attributes.
  - [ ] A6: Origin validation, `credentials: 'include'` and CORS/CSRF consistency across register/login/refresh/logout/logout-all.
- [ ] **OD-01 through OD-12** resolved or explicitly deferred with owner/phase; §14 governance updated from OD-01..OD-10 to all 12; sign-off table completed via PR.
- [ ] Unrelated `AGENTS.md` commit `37b9eda` separated/dropped from the contract PR.
- [ ] Formal PR opened from `feature/2-rest-api-contract-v0-1` to `main`, referencing #2, requesting Shravan and Roshan.
- [ ] Reviews approved by **Shravan** (frontend/integration) and **Roshan** (JWT/realtime/match boundaries); contract status changed to Approved only after approvals.
- [ ] Cross-team alignment confirmed: `'no_result'` in `MatchHistoryOutcome`, revocation hook registration/triggers, HS256 + active-match expiry, admin gameplay policy, `XpSource` mapping, `MatchHistoryReader` error semantics, weekly `completedAt` boundary.
- **Gate decision:** Issue #2 is **NOT ready for formal approval** (no PR; A1–A6 open; 0/12 ODs closed; Roshan confirmations pending). Shravan must not approve unresolved integration decisions.

## 4. Backend foundation #10 and auth APIs #11 — Prashik (Roshan review)

- [ ] Backend application scaffold in `apps/api` merged (Node.js 24 + Express + TypeScript strict + Mongoose), no code exists on `main` yet.
- [ ] Environment configuration + validation and `.env.example` documented (no secrets).
- [ ] MongoDB connection + graceful shutdown; **MongoDB replica-set support confirmed** for dev/CI/staging/prod (Roshan's hard prerequisite for #4 transactions).
- [ ] Centralized error handling aligned with approved REST error envelope; 404/health check; input validation.
- [ ] Socket.IO HTTP server attach boundary documented for Roshan (#10 review).
- [ ] Automated backend tests + backend CI gates added and passing.
- [ ] #11 authentication/session APIs implemented exactly against approved #2 (register/login/refresh/logout/logout-all/me), Argon2id hashing, JWT middleware, roles/statuses, rate limiting, tests, CI.
- [ ] #10 reviewed by Roshan and Shravan; #11 reviewed by non-author (Roshan or Shravan); both merged.
- **Gate status:** #10 OPEN, no branch/PR, pending Prashik response to Roshan's replica-set/ownership/attach comment; #11 OPEN, `status: blocked`. **Not ready.**

## 5. Realtime contracts #3 and #4 — Roshan (Prashik co-owner on #4)

- [x] PR #15 (`docs/3-socketio-gameplay-contract-v0-1`, #3): draft published, latest `625d202`.
- [x] **CI failure in PR #15 resolved** — `Web quality gates = SUCCESS` (verified 2026-12-25); earlier failure fixed by formatting commit `625d202`.
- [x] Review requested from Shravan and Prashik on PR #15.
- [x] PR #14 (`docs/4-match-completion-integration-v0-1`, #4): draft refined at `07c6ffb`; `Web quality gates = SUCCESS`; review requested from Shravan and Prashik.
- [ ] Review feedback on PR #14/#15 addressed — **no reviews submitted yet**; Shravan/Prashik review pending. (Roshan's own refinement comment on PR #14 lists open sign-off items; not external review feedback.)
- [ ] Socket.IO authentication finalized against REST #2: JWT claims/iss/aud/HS256, `handshake.auth.token`, 15-minute expiry/active-match/reconnect policy, admin gameplay policy.
- [ ] Session-revocation integration finalized: exact `onSessionRevoked`/`onAllSessionsRevoked` registration API, trigger matrix (logout, logout-all, reuse detection, suspension/disable, password change), failure isolation, socket `reason` mapping.
- [ ] Match-completion event contract finalized: `progression:updated` status extension (`APPLIED`/`INELIGIBLE`), outbox TX-A/TX-B, `processed_match_completions`, payloadHash, replay/DLQ.
- [ ] `MatchHistoryReader` compatibility confirmed: add/omit `'no_result'` decision, error semantics (503), deterministic ordering.
- [ ] `XpSource`/eligibility mapping for draws/forfeit/abandon/no-result and weekly `completedAt` UTC boundary confirmed with Prashik.
- [ ] Required reviews and approvals by Shravan, Prashik and Roshan (and merge after #2/#3/#4 sign-offs).
- **Gate status:** draft PRs are CI green and review requested, but **not approved/merged**; open alignment items remain. **Not ready.**

## 6. Frontend integration sequence gates (Shravan)

- [ ] **Step 1 — Merge UI-ARCH-001 (PR #13)** → see section 2. Blocked on non-author approval.
- [ ] **Step 2 — Approve and merge REST #2** → see section 3. Blocked on Prashik PR/A1–A6/ODs/reviews.
- [ ] **Step 3 — Implement #7 API client & auth session** → blocked by Steps 1–2.
- [ ] **Step 4 — Implement #6 route guards** → blocked by Step 1 + #7 + approved role/401/403 semantics.
- [ ] **Step 5 — Complete #8 authentication screens (WEB-001)** → blocked by Steps 2–4 + backend #10/#11 for real integration tests.
- [ ] **Step 6 — Integrate gameplay REST APIs** → blocked by Step 2 + backend API implementations.
- [ ] **Step 7 — Integrate Socket.IO match lifecycle** → blocked by #3/#4 approvals, #10/#12 + match engine/timers/scoring/result tasks, frontend #7/shell.
- [ ] **Step 8 — Leaderboard and profile integration** → blocked by #2 + Prashik profile/progression/leaderboard APIs + #4 + #7/#6/shell.
- [ ] **Step 9 — End-to-end testing** → blocked by Steps 1–8.

**No task below an incomplete gate may start.** In particular, #7/#6/#8/WEB-001 must not start before PR #13 is merged and #2 is approved; backend implementation must not be duplicated in the frontend.

## 7. Mid-point demonstration readiness (FR-01, FR-03, FR-04, FR-05)

**Current result: NOT READY — 0 of 4 requirements demonstrable end-to-end.**

- [ ] **FR-01 Registration and login** — requires PR #13 merged, #2 approved, #10 + #11 merged, #7 + #6 + #8 merged; verified by two-user E2E/API integration (register, login, session restore, logout, protected route).
- [ ] **FR-03 Two-player matches** — requires #3 + #4 approved, #10/#12 + match engine tasks merged, frontend socket layer + live match UI; verified with two independent authenticated users completing a match.
- [ ] **FR-04 Question countdown** — requires server-authoritative timing in #3/engine, display-only timer in frontend, expiry/late-answer handling; verified in two-user match and reconnect/timeout scenarios.
- [ ] **FR-05 Live score updates** — requires server scoring/event stream in #3/engine, live scoreboard in frontend, duplicate/reconnect safety; verified in two-user match.

**Demo prerequisites to unlock (in order):** PR #13 merge → #2 approval → #10/#11 merged → #7/#6/#8 merged → #3/#4 approval → #12 + engine/timers/scoring/results merged → frontend realtime client/live match merged → two-user demo environment and evidence. Full plan in [srs-acceptance-matrix.md](srs-acceptance-matrix.md).

## 8. Quality-gate evidence (verified 2026-12-25)

| PR / branch                                       | CI check               | Result                         | Notes                                           |
| ------------------------------------------------- | ---------------------- | ------------------------------ | ----------------------------------------------- |
| PR #13 `feature/UI-ARCH-001-design-system`        | `Web quality gates`    | **SUCCESS**                    | 6 commits, latest `5a22390`; no reviews yet     |
| PR #14 `docs/4-match-completion-integration-v0-1` | `Web quality gates`    | **SUCCESS**                    | draft, latest `07c6ffb`                         |
| PR #15 `docs/3-socketio-gameplay-contract-v0-1`   | `Web quality gates`    | **SUCCESS**                    | draft, latest `625d202`; prior failure resolved |
| `feature/2-rest-api-contract-v0-1`                | —                      | **No PR / no check run**       | no PR exists; local/CI status not applicable    |
| `main` (`3d9e26f`)                                | last Phase 0 merge run | **SUCCESS** (from PR #9 merge) | no backend code/build exists                    |

This coordination task is documentation-only; no code tests were executed locally beyond future documentation/format checks for the coordination PR.

## 9. Definition of Ready (integration gates)

A task is **READY** only when:

1. Its upstream contract/issue/PR is approved and merged (not draft/open).
2. The API/event schema it consumes is Approved, with example payloads and error shapes.
3. Ownership is clear and no duplicate backend/frontend logic is planned.
4. Required non-author reviewers are available and branch protection can be satisfied honestly.
5. Acceptance criteria and test plan are written and traceable to SRS v1.2.

A task is **DONE** only with verified acceptance evidence: PR approved by a non-author, CI green, required tests passed, docs/contracts updated and issue closed via merged PR.
