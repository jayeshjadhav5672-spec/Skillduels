# Release Checklist

Use this checklist for the M5 release. Do not mark the release ready until every item is checked with evidence linked in the release PR or release report. Status: **Not started** (template prepared in Phase 0).

## 1. Scope and quality gates

- [ ] All must-priority requirements in [requirements-traceability.md](requirements-traceability.md) are verified with linked evidence; formal SRS reconciled.
- [ ] M1-M4 exit criteria in [integration-milestones.md](integration-milestones.md) are met.
- [ ] No open critical/high severity bugs; remaining known issues are documented with impact and mitigation.
- [ ] All merged PRs had non-author approval and green CI; no direct pushes to `main`.
- [ ] Frontend CI (`Web quality gates`) and backend CI jobs are green on the release commit.
- [ ] Production build completes from a clean install (`npm ci` + `npm run build` or workspace equivalent).

## 2. Configuration and secrets

- [ ] Environment variables documented in README and `.env.example`; names match deployed configuration.
- [ ] Frontend uses only public `VITE_` variables (API URL, Socket.IO URL); no secrets in the web bundle.
- [ ] Backend secrets (MongoDB URI, JWT signing keys, admin/bootstrap credentials) are stored only in the hosting secret manager/environment.
- [ ] CORS/allowed origins and Socket.IO origin settings match production frontend origin.
- [ ] HTTPS/WSS enabled; secure headers/cookies configured as agreed; rate limits enabled where agreed.
- [ ] Demo/test accounts are created through a controlled seed mechanism; credentials are not committed and are rotated/limited appropriately.

## 3. Build and deployment

- [ ] Frontend production build deployed with SPA history fallback configured for client-side routes.
- [ ] Backend service deployed and reachable by the frontend; MongoDB connectivity and required indexes verified (owner: backend).
- [ ] Health check endpoint (agreed in REST contract) returns healthy in production; verification output recorded.
- [ ] Database seed data exists for at least: admin account, two demo players, active categories and published questions.
- [ ] Rollback/redeploy procedure documented and tested or walked through.
- [ ] Logging/monitoring available to diagnose auth, API, socket and persistence failures without exposing secrets/passwords/correct answers.

## 4. Functional verification in production-like environment

- [ ] Landing, registration, login, session restore and logout work.
- [ ] Route guards and backend authorization for player/admin areas verified; non-admin denied admin operations.
- [ ] Admin can create a category, create/publish a question and moderate content.
- [ ] Categories load; two independent authenticated users can queue, match and play a full duel.
- [ ] Questions render without correct-answer leakage; countdowns reflect server timing; expired/late answers handled.
- [ ] Live score updates, opponent status, reconnect/resync and abandonment/forfeit handling verified (two-user test).
- [ ] Official match result shown consistently to both players; no client-side winner/score computation.
- [ ] XP, badges/ranks and global/weekly leaderboards update correctly and exactly once after the match; refreshed profile behind leaderboard.
- [ ] Profile and match history views load correct data with pagination.
- [ ] Loading, empty, error, 401/403, rate-limit and network-failure states behave correctly.

## 5. Responsive, accessibility and performance

- [ ] Key screens verified at desktop (>= 1280px), laptop (1024-1279px), tablet (768-1023px) and mobile-friendly widths.
- [ ] Keyboard-only walkthrough completed for auth, navigation, matchmaking, live duel answers, results and admin forms; focus remains visible.
- [ ] Contrast check and semantic/label/live-region review completed; no critical accessibility blockers.
- [ ] Lazy loading, pagination, query caching and timer update isolation reviewed; no obvious redundant API calls or full-page timer re-renders.
- [ ] Security review (SD-116) findings closed or accepted; dependency audit reviewed; secret scan of repository and web build output clean.

## 6. Documentation and demo

- [ ] README reflects actual setup, commands, environment variables, architecture and deployment.
- [ ] REST, Socket.IO and match-completion contracts are marked Approved with final version and match the deployed behavior.
- [ ] Traceability matrix, backlog, milestone status and release notes updated with evidence.
- [ ] Demo script prepared: login as admin, show content management, two players complete a duel, live score, result, XP/leaderboard refresh (and reconnect if feasible).
- [ ] Final task report includes actual test/build/lint/type-check results, deployment URLs, health-check output and known limitations.

## 7. Sign-off

| Role                                                 | Name                             | Decision | Date | Evidence link |
| ---------------------------------------------------- | -------------------------------- | -------- | ---- | ------------- |
| Team Lead / frontend & deployment                    | Shravan (@jayeshjadhav5672-spec) | Pending  | -    | -             |
| Backend 1 / auth, content, progression, leaderboards | Prashik (@prashikahire7-byte)    | Pending  | -    | -             |
| Backend 2 / realtime, match engine, results          | Roshan (@roshanthorat2208-hash)  | Pending  | -    | -             |
