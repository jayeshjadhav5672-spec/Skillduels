# Match-Completion, Progression and Leaderboard Integration - v0.1 (Proposed Draft)

- Contract version: **v0.1-draft** (not yet approved)
- Status: **DRAFT - NOT APPROVED. Blocked for final sign-off until [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2) and [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3) are approved.**
- Owners: Roshan (@roshanthorat2208-hash, lead) and Prashik (@prashikahire7-byte, co-owner)
- Coordinator / frontend reviewer: Shravan (@jayeshjadhav5672-spec)
- Tracking issue: [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4)
- Related contracts: [REST API Contract v0.1 (#2 draft)](rest-contracts.md) | [Socket.IO Gameplay Contract v0.1 (#3 draft)](socket-contracts.md) | [ADR-0002](../architecture/adr/0002-authoritative-match-state.md)
- Last updated: 2026-12-24

> **Governance notice:** This document is a proposed v0.1 integration contract prepared while [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2) (`feature/2-rest-api-contract-v0-1`, `4b2e1bb`) and [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3) (`docs/3-socketio-gameplay-contract-v0-1`, `25247e3`) are under review. Do **not** implement production progression handoff code until #2, #3, and #4 are signed off in [Section 12](#12-sign-off).

## Changelog

| Version    | Date       | Author | Summary                                                                                                                                                                                                            |
| ---------- | ---------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| v0.1-draft | 2026-12-24 | Roshan | Proposed MongoDB transactional outbox + in-process progression service design, immutable `MatchCompleted` payload, lease/retry/DLQ recovery, idempotency keys, source-of-truth matrix, and REST v0.1 refresh path. |

---

## 1. Why This Contract Exists

- **Roshan's modules (`matches`, `game-engine`, `realtime`)** own official match outcomes, persistence, `outbox_events`, and Socket.IO notifications (`match:completed`, optional `progression:updated`).
- **Prashik's modules (`progression`, `leaderboards`, `profiles`)** own XP formulas, eligibility rules, levels/ranks, badges/achievements, streaks, and global/weekly leaderboards.
- **Shravan's frontend (`apps/web`)** renders official match results immediately and refreshes progression/leaderboards without computing scores, winners, or XP client-side.

Without a durable, idempotent handoff contract, a crash between saving the match and calling progression silently loses XP, while retries or duplicate events risk double-awarding XP, badges, and leaderboard credit.

---

## 2. Recommended Architecture: Transactional Outbox + In-Process Progression Service

### 2.1 Why this pattern (alternatives compared)

| Approach                                           | Reliability                        | Complexity | Decision (Proposed v0.1)                                                  |
| -------------------------------------------------- | ---------------------------------- | ---------- | ------------------------------------------------------------------------- |
| Direct in-process call after match save            | **Unsafe** (crash = lost XP)       | Lowest     | Rejected — dual-write problem between `matches` and `progression`         |
| **MongoDB transactional outbox + in-process call** | **Strong** (atomic commit + retry) | Moderate   | **Recommended** — fits modular monolith without adding Kafka/RabbitMQ ops |
| External message broker (Kafka / RabbitMQ / SQS)   | Strong                             | High       | Deferred — unnecessary infrastructure overhead for current team/milestone |

> **Prerequisite to confirm in [#10](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/10):** MongoDB multi-document transactions require a **replica set** (even in local development/Docker — standalone `mongod` does **not** support transactions). Prashik and Roshan must confirm replica-set configuration for local, CI, staging, and production before implementing the outbox.

### 2.2 End-to-end integration sequence

```text
Roshan (game-engine / matches / realtime)     Outbox Relay           Prashik (progression / leaderboards)        Frontend (apps/web)
-----------------------------------------     ------------           ------------------------------------        -------------------
1. Finalize official match result
2. BEGIN MongoDB transaction
   - Persist finalized match result
   - Insert immutable outbox_events row
     (dedupeKey: "match.completed:<matchId>",
      status: "PENDING")
   COMMIT transaction
3. Emit Socket.IO `match:completed`
   (progressionStatus: "PENDING", no XP)  ---------------------------------------------------------------------> 4. Render official result
                                                                                                                    ("Updating progress...")
                                              5. Poll/wake & claim
                                                 via atomic lease
                                                 (PROCESSING,
                                                  leaseExpiresAt)
                                              6. Call in-process
                                                 ProgressionService.
                                                 applyMatchCompletion(event) --> 7. Validate eligibility
                                                                                    (Prashik owns rules)
                                                                                 8. Idempotent DB updates:
                                                                                    - xp_transactions
                                                                                      unique (userId, idempotencyKey)
                                                                                    - progression_profiles
                                                                                    - user_badges
                                                                                      unique (userId, badgeId)
                                                                                    - weekly_leaderboards
                                                                                    (commit or duplicate-safe skip)
                                              9. Mark outbox row PROCESSED
                                                 (processedAt = now)
10. Optionally emit `progression:updated`
    (lightweight invalidation signal)     ---------------------------------------------------------------------> 11. Refetch via TanStack Query:
    [PENDING #4 / Shravan sign-off]                                                                                  - GET /api/v1/progression/summary
                                                                                                                     - GET /api/v1/users/me/matches
                                                                                                                     - GET /api/v1/leaderboards/weekly
```

### 2.3 Non-negotiable guarantees

1. **Persist before handoff:** The official match result is durable _before_ progression executes or `match:completed` emits.
2. **Atomic write (match + outbox):** Result finalization and `outbox_events` insertion commit together or roll back together in one MongoDB transaction.
3. **Immutable event payload:** Once written, `outbox_events.payload` is never mutated. Any retry or replay delivers the exact original payload.
4. **At-least-once delivery:** The outbox relay guarantees every committed event is dispatched until acknowledged (`PROCESSED`) or escalated (`DEAD_LETTER`).
5. **Exactly-once progression effects:** Prashik's progression module enforces uniqueness per `(userId, idempotencyKey)` and `(userId, badgeId)` so duplicate deliveries never double-award XP, badges, streaks, or leaderboard stats.
6. **Zero cross-owner collection writes:** Roshan never writes to `progression_profiles`, `xp_transactions`, `user_badges`, or `weekly_leaderboards`; Prashik never writes to `matches` or `outbox_events`.
7. **Zero client authority:** The frontend displays Roshan's official result and Prashik's persisted progression; it never calculates scores, winners, XP, or ranks.

---

## 3. Canonical Immutable `MatchCompleted` Event

All entity IDs are lowercase **24-hex MongoDB ObjectId** strings (`^[a-f0-9]{24}$`), matching REST v0.1 (`#2`) and Socket.IO v0.1 (`#3`). All timestamps are **ISO 8601 UTC** strings with millisecond precision.

### 3.1 TypeScript contract (target: `packages/contracts` after #2/#3/#4 sign-off)

```ts
export type MatchStatus = 'COMPLETED' | 'FORFEITED' | 'ABANDONED' | 'NO_RESULT'

export type MatchOutcome = 'WIN' | 'DRAW' | 'ABANDONED' | 'NO_RESULT'

export type ParticipantOutcome = 'WIN' | 'LOSS' | 'DRAW' | 'FORFEITED' | 'ABANDONED' | 'NO_RESULT'

// Shared canonical enum matching Socket.IO v0.1 (#3) — replaces earlier `endReason` alias
export type MatchCompletionReason =
  | 'ALL_QUESTIONS_COMPLETED'
  | 'OPPONENT_DISCONNECT_TIMEOUT'
  | 'OPPONENT_LEFT'
  | 'OPPONENT_ACCOUNT_ACTION'
  | 'LEFT_BEFORE_START'
  | 'BOTH_DISCONNECTED_TIMEOUT'
  | 'SERVER_UNRECOVERABLE_DOWNTIME'

export interface MatchCompletedParticipant {
  userId: string // 24-hex ObjectId
  score: number // Official game-engine score (NOT XP)
  correctCount: number
  answeredCount: number
  outcome: ParticipantOutcome
}

export interface MatchCompletedEvent {
  schemaVersion: '1.0'
  eventId: string // 24-hex ObjectId (outbox_events._id)
  eventType: 'match.completed'
  matchId: string // 24-hex ObjectId (idempotency anchor)
  categoryId: string // 24-hex ObjectId
  status: MatchStatus
  outcome: MatchOutcome
  winnerUserId: string | null // null for DRAW, ABANDONED, NO_RESULT
  completionReason: MatchCompletionReason
  questionCount: number
  participants: [MatchCompletedParticipant, MatchCompletedParticipant] // Deterministic order: ascending userId
  rulesVersion: string // e.g. "v0.1"
  scoringVersion: string // e.g. "v0.1"
  completedAt: string // ISO 8601 UTC
}
```

### 3.2 Realistic JSON example (`COMPLETED` / `WIN`)

```json
{
  "schemaVersion": "1.0",
  "eventId": "676a92002f4b3a001c8e6001",
  "eventType": "match.completed",
  "matchId": "676a91002f4b3a001c8e5001",
  "categoryId": "676a8d002f4b3a001c8e4e01",
  "status": "COMPLETED",
  "outcome": "WIN",
  "winnerUserId": "676a8c1e2f4b3a001c8e4d12",
  "completionReason": "ALL_QUESTIONS_COMPLETED",
  "questionCount": 5,
  "participants": [
    {
      "userId": "676a8c1e2f4b3a001c8e4d12",
      "score": 680,
      "correctCount": 4,
      "answeredCount": 5,
      "outcome": "WIN"
    },
    {
      "userId": "676a8c1e2f4b3a001c8e4d99",
      "score": 410,
      "correctCount": 3,
      "answeredCount": 4,
      "outcome": "LOSS"
    }
  ],
  "rulesVersion": "v0.1",
  "scoringVersion": "v0.1",
  "completedAt": "2026-12-24T10:16:30.000Z"
}
```

> **Note:** `participants[]` contains **zero** PII (no email/displayName/passwordHash) and **zero** XP/badge/rank suggestions. Prashik computes all progression effects strictly from the official outcome, scores, counts, and timestamps.

### 3.3 Alignment with REST v0.1 `MatchHistoryOutcome` (#2)

| `MatchCompletedEvent.status` | `outcome`   | `completionReason`                                                            | Winner / Other `outcome`  | REST v0.1 `MatchHistoryOutcome` (#2)                            |
| ---------------------------- | ----------- | ----------------------------------------------------------------------------- | ------------------------- | --------------------------------------------------------------- |
| `COMPLETED`                  | `WIN`       | `ALL_QUESTIONS_COMPLETED`                                                     | `WIN` / `LOSS`            | `'win'` / `'loss'`                                              |
| `COMPLETED`                  | `DRAW`      | `ALL_QUESTIONS_COMPLETED`                                                     | `DRAW` / `DRAW`           | `'draw'` / `'draw'`                                             |
| `FORFEITED`                  | `WIN`       | `OPPONENT_DISCONNECT_TIMEOUT` \| `OPPONENT_LEFT` \| `OPPONENT_ACCOUNT_ACTION` | `WIN` / `FORFEITED`       | `'forfeit_win'` / `'forfeit_loss'`                              |
| `ABANDONED`                  | `ABANDONED` | `LEFT_BEFORE_START`                                                           | `ABANDONED` / `ABANDONED` | `'abandoned'` / `'abandoned'`                                   |
| `NO_RESULT`                  | `NO_RESULT` | `BOTH_DISCONNECTED_TIMEOUT` \| `SERVER_UNRECOVERABLE_DOWNTIME`                | `NO_RESULT` / `NO_RESULT` | `'no_result'` / `'no_result'` _(proposed addition to #2 draft)_ |

> **Action for Prashik (#2):** Confirm either adding `'no_result'` to `MatchHistoryOutcome` (recommended) or omitting `NO_RESULT` rows in `MatchHistoryReader` (with Shravan product approval). Never silently remap `NO_RESULT` to `'abandoned'` or `'draw'`.

---

## 4. Transactional Outbox Schema, Leasing, Retries, and Dead-Letter Handling

**Owner:** Roshan (`apps/api/src/modules/matches/` — collection `outbox_events`).

### 4.1 Proposed document shape

```ts
export type OutboxStatus = 'PENDING' | 'PROCESSING' | 'PROCESSED' | 'DEAD_LETTER'

export interface OutboxEventRecord {
  _id: string // 24-hex ObjectId === payload.eventId
  eventType: 'match.completed'
  schemaVersion: '1.0'
  aggregateType: 'match'
  aggregateId: string // matchId (24-hex ObjectId)
  dedupeKey: string // "match.completed:<matchId>" — UNIQUE index
  payload: MatchCompletedEvent // Immutable after insert
  status: OutboxStatus
  attemptCount: number
  maxAttempts: number // Proposed default: 8
  nextAttemptAt: Date // Indexed for relay polling
  leaseOwner: string | null // Worker instance ID holding current claim
  leaseExpiresAt: Date | null // Proposed lease duration: 30_000 ms
  lastError: {
    code: string
    message: string // Sanitized; never logs secrets/tokens
    at: Date
  } | null
  createdAt: Date
  processedAt: Date | null
}
```

### 4.2 Required indexes

1. `{ dedupeKey: 1 }` — **unique** (guarantees at most one completion event per `matchId`).
2. `{ status: 1, nextAttemptAt: 1 }` — fast claim scan for pending events.
3. `{ status: 1, leaseExpiresAt: 1 }` — fast recovery of crashed/stalled workers.

### 4.3 Atomic lease acquisition & failure recovery

1. **Claim (atomic `findOneAndUpdate`):** Select one row where:
   - `(status === 'PENDING' && nextAttemptAt <= now)` **OR**
   - `(status === 'PROCESSING' && leaseExpiresAt <= now)` _(lease recovery after worker crash or restart)_
     Atomically set `status = 'PROCESSING'`, `leaseOwner = workerId`, `leaseExpiresAt = now + 30_000 ms`, and increment `attemptCount`.
2. **Dispatch:** Call Prashik's in-process `ProgressionService.applyMatchCompletion(event.payload)` (see [Section 6](#6-cross-module-integration-interfaces)).
3. **Success:** Conditional update matching `{ _id, leaseOwner: workerId, status: 'PROCESSING' }` -> set `status = 'PROCESSED'`, `processedAt = now`, `leaseOwner = null`, `leaseExpiresAt = null`, `lastError = null`.
4. **Transient failure:**
   - If `attemptCount < maxAttempts`: set `status = 'PENDING'`, `leaseOwner = null`, `leaseExpiresAt = null`, `lastError = sanitizedError`, and `nextAttemptAt = now + backoffWithJitter(attemptCount)` (proposed schedule: `1s, 2s, 4s, 8s, 16s, 32s, 60s, 120s` with ±20% jitter).
   - If `attemptCount >= maxAttempts`: set `status = 'DEAD_LETTER'`, emit structured error log and alert metric (`outbox_dead_letter_total`), preserving `payload` untouched for operator inspection and manual replay (resetting `status = 'PENDING'`, `attemptCount = 0`, `nextAttemptAt = now`).
5. **Startup & graceful shutdown:** On API boot, pending/expired-lease rows automatically resume. On `SIGTERM`, the relay stops claiming new events and releases or finishes its current event within the shutdown grace period.

---

## 5. Idempotency & Progression Rules (Prashik's Domain)

### 5.1 Deterministic XP & badge idempotency keys

Prashik's REST v0.1 draft defines `xp_transactions` with a unique compound index `(userId, idempotencyKey)` and `user_badges` with a unique compound index `(userId, badgeId)`. Proposed key conventions:

| Reward source             | Deterministic `xpIdempotencyKey`              | Guarantees                             |
| ------------------------- | --------------------------------------------- | -------------------------------------- |
| Match result XP           | `match:<matchId>:result`                      | At most 1 result XP row per user/match |
| Achievement / badge bonus | `match:<matchId>:achievement:<achievementId>` | At most 1 bonus per badge per match    |
| Streak bonus              | `match:<matchId>:streak:<streakCount>`        | At most 1 streak award per match       |

### 5.2 Eligibility & `XpSource` decisions (owned exclusively by Prashik)

Prashik's REST v0.1 draft currently lists:

```ts
type XpSource =
  'match_win' | 'match_loss' | 'match_draw' | 'achievement_bonus' | 'streak_bonus' | 'adjustment'
```

Open decisions for Prashik to finalize before sign-off:

- XP eligibility & amounts for **draws**, **0-0 matches**, **zero-answer participants**, **`FORFEITED`** (`forfeit_win` / `forfeit_loss`), **`ABANDONED`**, and **`NO_RESULT`**.
- Whether `forfeit_win` / `forfeit_loss` reuse `match_win` / `match_loss` or introduce dedicated `XpSource` enum values.
- Streak update behavior on draws, forfeits, and disconnects.
- Weekly leaderboard ISO-week assignment boundary: **proposed `completedAt` (UTC)** — confirm in [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4).
- Exact tie-breaking and rank recalculation rules (already sketched in REST v0.1 `EP-LB-01` / `EP-LB-02`).

---

## 6. Cross-Module Integration Interfaces

### 6.1 Outbox -> Progression (`ProgressionCompletionHandler`)

```ts
export interface ProgressionApplyResult {
  matchId: string
  eventId: string
  status: 'APPLIED' | 'ALREADY_PROCESSED' | 'INELIGIBLE'
  appliedAt: string // ISO 8601 UTC
  affectedUserIds: string[] // Users eligible to receive optional `progression:updated` invalidation
}

export interface ProgressionCompletionHandler {
  applyMatchCompletion(event: MatchCompletedEvent): Promise<ProgressionApplyResult>
}
```

- Calling `applyMatchCompletion` multiple times with the same `matchId` / `eventId` must return `'ALREADY_PROCESSED'` without mutating XP, badges, streaks, or leaderboards.
- Because the handler executes inside the same MongoDB transaction (or idempotent per-step ledger writes), partial crashes must never leave a player with XP awarded but leaderboard missing — Prashik documents exact atomicity in #4/#11.

### 6.2 `MatchHistoryReader` (owned by Roshan, consumed by Prashik's `EP-USER-04`)

Aligned with Prashik's REST v0.1 draft Section 11.2 (`GET /api/v1/users/me/matches`), with `'no_result'` flagged for confirmation in `#2`.

---

## 7. Frontend Notification and Refresh Path (Coordinated with Shravan)

1. **Immediate official result (Roshan -> Socket.IO):**
   `match:completed` emits right after the MongoDB transaction commits, with `progressionStatus: "PENDING"`, `progressionRefetchHint.endpoints`, and **no** XP/badge/rank numbers.
2. **Optional invalidation event (`progression:updated`, pending Shravan + Prashik sign-off):**
   After the outbox relay receives `APPLIED` (or `ALREADY_PROCESSED` when recovering), Roshan's gateway emits a lightweight per-user event (`{ matchId, eventId, status: 'APPLIED', appliedAt, serverTime }`) to `user:<userId>`. It contains **no** calculated XP math.
3. **REST refetch (exact REST v0.1 paths from `#2` draft):**
   Frontend invalidates TanStack Query caches against Prashik's endpoints:
   - `GET /api/v1/progression/summary` (`EP-PROG-01`)
   - `GET /api/v1/progression/badges` (`EP-PROG-02`)
   - `GET /api/v1/progression/achievements` (`EP-PROG-03`)
   - `GET /api/v1/progression/history` (`EP-PROG-04`)
   - `GET /api/v1/users/me/matches` (`EP-USER-04`)
   - `GET /api/v1/leaderboards/global` (`EP-LB-01`) & `GET /api/v1/leaderboards/weekly` (`EP-LB-02`)
4. **Eventual consistency UX:** While progression is pending, the UI displays an honest `"Updating progress..."` state (never fake XP or premature rank changes) and falls back to bounded REST polling/refetch if `progression:updated` is delayed or missed.

---

## 8. Source-of-Truth Matrix

| Data item                                       | Source of truth                                     | Written by | Consumed via                                                      |
| ----------------------------------------------- | --------------------------------------------------- | ---------- | ----------------------------------------------------------------- |
| Per-question correctness & official match score | `matches` (Roshan)                                  | Roshan     | Socket.IO events (`#3`), `MatchCompletedEvent` (`#4`)             |
| Winner / draw / forfeit / abandon / `NO_RESULT` | `matches` (Roshan)                                  | Roshan     | Socket.IO `match:completed`, `MatchHistoryReader`, `#4` outbox    |
| Durable completion delivery state               | `outbox_events` (Roshan)                            | Roshan     | Outbox relay & ops monitoring                                     |
| Match history list (`EP-USER-04`)               | `matches` (Roshan) + enrichment (Prashik)           | Read-only  | `MatchHistoryReader` + `categories` + `users` + `xp_transactions` |
| XP ledger, levels, ranks, streaks               | `xp_transactions`, `progression_profiles` (Prashik) | Prashik    | REST `EP-PROG-01`, `EP-PROG-04`                                   |
| Badges & achievements                           | `badges`, `user_badges` (Prashik)                   | Prashik    | REST `EP-PROG-02`, `EP-PROG-03`                                   |
| Global and weekly leaderboards                  | `weekly_leaderboards` + profiles (Prashik)          | Prashik    | REST `EP-LB-01`, `EP-LB-02`                                       |
| Socket.IO completion/invalidation notifications | `realtime` gateway (Roshan)                         | Roshan     | Socket.IO `/gameplay` (`match:completed`, `progression:updated`)  |

---

## 9. Edge Cases

- **Draw / 0-0 / zero-answer player:** Official result persisted cleanly (`winnerUserId: null`); Prashik applies eligibility rules (e.g. minimum participation threshold if any).
- **Forfeit / abandon / double disconnect (`NO_RESULT`):** Mapped via [Section 3.3](#33-alignment-with-rest-v01-matchhistoryoutcome-2); XP eligibility owned solely by Prashik.
- **Crash after DB commit, before relay runs:** Boot recovery picks up `PENDING` outbox row; players still receive XP exactly once.
- **Crash mid-processing in Prashik's service:** Stale `PROCESSING` lease expires (`30 s`); another claim retries safely via `xpIdempotencyKey` and `user_badges` unique index.
- **Duplicate `match:completed` emission or manual DLQ replay:** Frontend deduplicates by `matchId`; Prashik returns `'ALREADY_PROCESSED'`.
- **Player reconnects after completion and progression:** `match:sync` returns terminal `MatchSnapshot`; REST refetch shows updated XP/history.
- **UTC ISO-week boundary crossed during a match:** Weekly leaderboard bucket assigned by **`completedAt` (UTC)** _(proposed — Prashik confirms)_.
- **Category/question edited or archived after match:** Match history and results retain immutable IDs/scores; soft-archiving preserves referential integrity.
- **Result correction/reversal:** Out of scope for v0.1; if added later, use append-only `adjustment` entries in `xp_transactions` rather than rewriting history.

---

## 10. Verification Plan (Required Before Done)

- **Unit tests:**
  - Outbox claim/backoff/jitter/DLQ transition logic.
  - Prashik's `applyMatchCompletion` idempotency and eligibility rules (win/loss/draw/forfeit/abandon/no-result, badge thresholds, streak updates).
- **Integration tests (MongoDB replica set):**
  - Transaction rollback test: simulated failure inserting `outbox_events` rolls back finalized match status (and vice versa).
  - Duplicate-delivery test: invoking `applyMatchCompletion` twice with identical `eventId`/`matchId` updates XP, badges, streaks, and leaderboards **exactly once**.
  - Crash/lease-recovery test: row stuck in `PROCESSING` with expired `leaseExpiresAt` is reclaimed and processed once.
  - Dead-letter + manual replay test: exceeding `maxAttempts` moves row to `DEAD_LETTER`; manual replay succeeds idempotently.
  - Two-user end-to-end match test: complete match -> `match:completed` -> outbox -> progression -> REST `EP-PROG-01`, `EP-USER-04`, `EP-LB-02` reflect expected values once.
- **Security tests:**
  - Confirm no client-supplied endpoint or socket event can invoke `applyMatchCompletion` directly.
  - Confirm no tokens/secrets/PII appear in `outbox_events.payload` or sanitized `lastError`.

---

## 11. Open Decisions Requiring Team Confirmation

| Decision                                                  | Proposed Default                                         | Owners to Confirm        |
| --------------------------------------------------------- | -------------------------------------------------------- | ------------------------ |
| MongoDB replica-set transactions (dev/CI/prod)            | Enabled for atomic `matches` + `outbox_events` write     | Prashik (#10), Roshan    |
| `NO_RESULT` in REST `MatchHistoryOutcome` (#2)            | Add `'no_result'` (or omit from history with Shravan OK) | Prashik (#2), Shravan    |
| `XpSource` values for forfeit / abandon / no-result       | Owned exclusively by Prashik                             | Prashik (#2 / #4)        |
| Weekly leaderboard week boundary timestamp                | `completedAt` (UTC ISO week)                             | Prashik (#4)             |
| `progression:updated` Socket.IO event vs poll-only        | Emit lightweight invalidation signal + REST fallback     | Shravan, Roshan, Prashik |
| Outbox retry backoff, `maxAttempts` (`8`), lease (`30 s`) | Defaults in Section 4; tune under staging load           | Roshan, Prashik          |
| `ProgressionCompletionHandler` internal atomicity         | Transaction or idempotent multi-step writes              | Prashik (#4 / #11)       |
| Minimum participation rules (0-0 / zero answers)          | Defined by Prashik                                       | Prashik (#4)             |

---

## 12. Sign-off

| Role                           | Name                             | Decision | Date | Version |
| ------------------------------ | -------------------------------- | -------- | ---- | ------- |
| Match/results owner (lead)     | Roshan (@roshanthorat2208-hash)  | Pending  | -    | -       |
| Progression/leaderboards owner | Prashik (@prashikahire7-byte)    | Pending  | -    | -       |
| Frontend/integration reviewer  | Shravan (@jayeshjadhav5672-spec) | Pending  | -    | -       |

Approval happens through the reviewed PR that closes [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4) **after** [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2) and [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3) are approved. Implementation of progression handoff and E2E result-to-progression tasks remains blocked until sign-off is complete.
