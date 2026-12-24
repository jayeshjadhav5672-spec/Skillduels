# REST API Contract - Status and Frontend Capability Requirements

- Contract version: **none yet (v0.1 pending)**
- Status: **DRAFT - NOT APPROVED. No endpoints are defined in this document.**
- Owner: Prashik (@prashikahire7-byte)
- Frontend reviewer: Shravan (@jayeshjadhav5672-spec)
- Tracking issue: [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2)
- Last updated: 2026-12-24

> **Do not implement frontend or backend integration against this document yet.** It lists what the frontend needs and the questions the backend owner must answer. Prashik will replace the `TBD` contract columns with the approved v0.1 specification (method, path, auth/role, request, response, errors, examples) and record sign-off before integration tasks unblock.

## 1. Conventions to be confirmed by Prashik in #2

| Topic                    | Decision needed                                                                                                                                         | Status                                                                           |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Base URL & versioning    | API origin and version prefix; environment configuration for local/staging/production                                                                   | TBD                                                                              |
| Content type             | JSON request/response conventions; error content type                                                                                                   | TBD                                                                              |
| Authentication header    | Bearer JWT format and exact header; token lifetime; refresh strategy (if any); logout/revocation behavior; whether clients may persist tokens and where | TBD                                                                              |
| Role model               | Player vs admin representation and enforcement; account status restrictions                                                                             | TBD                                                                              |
| Error envelope           | Standard error object, machine-readable codes, validation details, correlation/request id                                                               | Candidate only - see [README](README.md#4-candidate-error-envelope-not-approved) |
| Validation errors        | Field-level mapping shape for forms                                                                                                                     | TBD                                                                              |
| Pagination               | Query parameters, page/limit or cursor model, response metadata, maximum page size                                                                      | TBD                                                                              |
| Filtering/sorting        | Parameters and allowed values for lists (questions, leaderboards, match history)                                                                        | TBD                                                                              |
| Timestamps & identifiers | ISO 8601 UTC timestamps; string id format                                                                                                               | Proposed default - confirm                                                       |
| Security constraints     | Fields never returned to players (password hashes, correct answers before resolution, internal moderation fields)                                       | Required                                                                         |
| Rate limiting & CORS     | Limits, status codes/headers, allowed origins                                                                                                           | TBD                                                                              |
| Health check             | Path, auth requirement, response shape for deployment verification                                                                                      | TBD                                                                              |

## 2. Required capabilities

Each row is a frontend capability need, not an endpoint. Prashik fills the approved contract in #2 (or links a versioned contract document from here).

### 2.1 System

| ID          | Frontend capability need                                                      | Approved contract (owner fills) |
| ----------- | ----------------------------------------------------------------------------- | ------------------------------- |
| REST-SYS-01 | Verify backend availability/health for deployment checks and status handling. | TBD - #2                        |

### 2.2 Authentication and session

| ID           | Frontend capability need                                                                                                                                                           | Approved contract (owner fills)                                 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| REST-AUTH-01 | Register a new player account with validated fields; handle duplicate-account and validation errors; know whether registration returns a session or requires login.                | TBD - #2                                                        |
| REST-AUTH-02 | Log in with credentials and receive the session/token representation the client must use; handle invalid credentials, unverified/disabled accounts, rate limits and server errors. | TBD - #2                                                        |
| REST-AUTH-03 | Log out and invalidate/clear the session according to the agreed token model.                                                                                                      | TBD - #2                                                        |
| REST-AUTH-04 | Fetch the currently authenticated user (identity, display name/avatar, role, account status) to restore sessions and drive guards.                                                 | TBD - #2                                                        |
| REST-AUTH-05 | Refresh or renew a session if the chosen token model requires it; define 401 behavior when renewal fails.                                                                          | TBD - #2 (may be "not used" if single short-lived token chosen) |

Open questions for Prashik: registration fields and password policy; login identifier (email/username); email verification (must-have or deferred); access/refresh token lifetimes and storage guidance; refresh-token rotation/revocation; logout behavior; multi-tab behavior; rate-limit response; CSRF considerations if cookies are used.

### 2.3 Player profiles and match history

| ID              | Frontend capability need                                                                                                                                                                                              | Approved contract (owner fills) |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| REST-PROFILE-01 | Read own profile summary (display name, avatar, joined date, XP/level/rank, badges summary, stats needed by dashboard/profile).                                                                                       | TBD - #2                        |
| REST-PROFILE-02 | Read another player's public profile by id (fields safe for public display).                                                                                                                                          | TBD - #2                        |
| REST-PROFILE-03 | Update allowed own-profile fields (for example display name/avatar); return updated representation and validation errors.                                                                                             | TBD - #2                        |
| REST-PROFILE-04 | Read a player's match history with pagination (match id, category, opponent summary, scores, result, completed timestamp, XP earned where applicable). Coordinate the data source with Roshan's match result storage. | TBD - #2 / #4                   |

Open questions: which profile fields are public vs private; avatar mechanism (URL/upload/none); match history ownership after result forfeits/abandonment; sorting options.

### 2.4 Categories and quiz content

| ID          | Frontend capability need                                                                                                                                                                        | Approved contract (owner fills) |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| REST-CAT-01 | List active quiz categories with display metadata needed for category selection (id, name, description, icon/visual key, question count or difficulty indicators if shown, availability state). | TBD - #2                        |
| REST-CAT-02 | Read a single category's details if needed by matchmaking/category screens.                                                                                                                     | TBD - #2                        |

Open questions: whether categories are public or authenticated-only; ordering rules; how "active"/availability is represented; whether question counts are exposed.

### 2.5 Progression, achievements and leaderboards

| ID           | Frontend capability need                                                                                                                                       | Approved contract (owner fills) |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| REST-PROG-01 | Read a player's progression summary: XP, level/rank, progress to next level, badge count, streaks/statistics needed by dashboard and profile.                  | TBD - #2                        |
| REST-PROG-02 | List a player's achievements/badges with earned state, earned timestamp and display metadata.                                                                  | TBD - #2                        |
| REST-LB-01   | Read the global leaderboard with pagination, rank, player summary and score/XP metric; include the current player's own rank when authenticated if feasible.   | TBD - #2                        |
| REST-LB-02   | Read the weekly leaderboard with period metadata (week start/end, timezone), pagination and ranking metric; include the current player's own rank if feasible. | TBD - #2                        |

Open questions: XP/level formula and whether formula details are exposed; weekly period boundaries/timezone and reset behavior; tie-breaking; leaderboard metric (XP vs wins) and pagination limits; rank/level terminology consistency with frontend display.

### 2.6 Admin content management

All admin capabilities must return 401 when unauthenticated and 403 when authenticated without the admin role, and must be enforced server-side.

| ID            | Frontend capability need                                                                                                                 | Approved contract (owner fills) |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| REST-ADMIN-01 | List/filter/paginate questions for admin, including category, difficulty, moderation/publish status and search/filter parameters.        | TBD - #2                        |
| REST-ADMIN-02 | Create a question with options, correct answer, category, difficulty/explanation fields as approved; return validation errors.           | TBD - #2                        |
| REST-ADMIN-03 | Read a single question's full admin representation and update it.                                                                        | TBD - #2                        |
| REST-ADMIN-04 | Change question moderation/publish state (for example draft, published, archived/rejected as agreed) and understand allowed transitions. | TBD - #2                        |
| REST-ADMIN-05 | Archive or delete a question safely (define soft vs hard delete and impact on match history).                                            | TBD - #2                        |
| REST-ADMIN-06 | List, create, update, activate/deactivate or archive categories as agreed.                                                               | TBD - #2                        |

Open questions: question types (single-choice only or multiple types); required fields and validation limits; moderation workflow states and transitions; who may change states; how correct answers/explanations are protected in admin responses; duplicate-question detection (if any); effect of editing/archiving questions on existing matches.

## 3. Frontend integration requirements (non-negotiable)

- Correct answers, password hashes and privileged fields are never returned to players in any player-facing response.
- Every list capability used by the UI supports pagination and bounded page sizes.
- Errors use one consistent envelope with stable machine-readable codes and field-level validation details.
- The auth model is explicit enough for the frontend to handle session restore, expiry, logout and 401/403 states without guessing.
- Admin authorization is enforced server-side on every admin capability.
- Prashik confirms the contract matches the intended backend implementation; Shravan confirms all frontend capabilities above are covered or explicitly deferred with product approval.

## 4. Sign-off

| Role                                      | Name                             | Decision | Date | Contract version |
| ----------------------------------------- | -------------------------------- | -------- | ---- | ---------------- |
| Backend owner / author                    | Prashik (@prashikahire7-byte)    | Pending  | -    | -                |
| Frontend reviewer                         | Shravan (@jayeshjadhav5672-spec) | Pending  | -    | -                |
| Realtime/result integration (if affected) | Roshan (@roshanthorat2208-hash)  | Pending  | -    | -                |

Approval happens through the reviewed PR that closes #2. Integration tasks [#7](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/7) and [#8](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/8) remain blocked until this sign-off is complete.
