# Match-Completion, Progression and Leaderboard Integration - v0.1 (Proposed Draft)

- Contract version: **v0.1-draft** (not yet approved)
- Status: **DRAFT - NOT APPROVED. Blocked for final sign-off until [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2) and [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3) are approved.**
- Owners: Roshan (@roshanthorat2208-hash, lead) and Prashik (@prashikahire7-byte, co-owner)
- Coordinator / frontend reviewer: Shravan (@jayeshjadhav5672-spec)
- Tracking issue: [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4)
- Related contracts: [REST API Contract v0.1 (#2 draft)](rest-contracts.md) | [Socket.IO Gameplay Contract v0.1 (#3 draft)](socket-contracts.md) | [ADR-0002](../architecture/adr/0002-authoritative-match-state.md)
- Last updated: 2026-12-25

> **Governance notice:** This document is a proposed v0.1 integration contract prepared while [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2) (`feature/2-rest-api-contract-v0-1`, `37b9eda`) and [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3) (`docs/3-socketio-gameplay-contract-v0-1`, `625d202`) are under review. Do **not** implement production progression handoff code until #2, #3, and #4 are signed off in [Section 12](#12-sign-off).

## Changelog

| Version               | Date       | Author | Summary                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------- | ---------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| v0.1-draft            | 2026-12-24 | Roshan | Proposed MongoDB transactional outbox + in-process progression service design, immutable `MatchCompleted` payload, lease/retry/DLQ recovery, idempotency keys, source-of-truth matrix, and REST v0.1 refresh path.                                                                                                                                                                                                                                                                              |
| v0.1-draft (hardened) | 2026-12-24 | Roshan | Explicit atomic progression transaction boundary, durable `processed_match_completions` receipt with unique `(consumer, matchId)`, canonical SHA-256 `payloadHash`, fresh per-claim `leaseToken` with fenced updates, permanent vs retryable failure classification, total attempt history across DLQ replays, append-only operator replay audit, and stable streak reward idempotency keys. Still **DRAFT - NOT APPROVED**.                                                                    |
| v0.1-draft (refined)  | 2026-12-25 | Roshan | `INELIGIBLE` receipt status; abort TX-B before fresh-session receipt read on `E11000`; separate `TransientTransactionError` whole-transaction retry from `UnknownTransactionCommitResult` commit-only retry; explicit and consistent TX-B ownership (relay owns lifecycle, handler owns writes); periodic fenced lease renewal during long TX-B; unbounded attempt history moved to `outbox_attempts`; atomic replay audit + outbox transition + replay marker. Still **DRAFT - NOT APPROVED**. |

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
1. Roshan finalizes official match result and starts TX-A (MongoDB transaction, Roshan-owned):
   - Persist finalized `matches` result.
   - Compute canonical SHA-256 `payloadHash` over `MatchCompletedEvent`.
   - Insert immutable `outbox_events` row (`dedupeKey: "match.completed:<matchId>"`,
     `payloadHash`, `status: "PENDING"`, `leaseToken: null`, `attemptCount: 0`,
     `totalAttemptCount: 0`, `replayCount: 0`).
   - COMMIT TX-A.
2. Roshan emits Socket.IO `match:completed` with `progressionStatus: "PENDING"`,
   `progressionRefetchHint`, and no XP/badge/rank values
   -> Frontend renders official result ("Updating progress...").
3. Outbox relay atomically claims one row in a short Roshan-owned claim transaction:
   fresh `leaseToken` (UUIDv4), `leaseOwner = workerId`,
   `leaseExpiresAt = now + 30_000 ms`, `status = "PROCESSING"`, increment
   `attemptCount` / `totalAttemptCount`, and insert the matching `outbox_attempts` row.
4. Relay verifies `payloadHash` by canonical serialization before dispatch.
5. Relay owns TX-B's **session and transaction lifecycle** (`startSession` /
   `startTransaction`, whole-transaction retry on `TransientTransactionError`,
   commit-only retry on `UnknownTransactionCommitResult`, commit / abort / close).
   It passes `context.session` and a lease guard to Prashik's
   `ProgressionCompletionHandler.applyMatchCompletion(payload, context)`.
   A periodic fenced renewal task extends `leaseExpiresAt` while TX-B runs; if the
   lease is lost, the guard aborts TX-B and no notification is emitted.
6. Prashik's handler owns **all writes inside TX-B**, using `context.session`:
   - Validate `payloadHash` and eligibility rules (Prashik owns rules).
   - Insert `processed_match_completions` receipt (`status: 'APPLIED' | 'INELIGIBLE'`)
     with unique `(consumer, matchId)`. On duplicate key `E11000`, throw a typed
     duplicate-receipt error without further TX-B writes; the relay aborts TX-B
     first, then the handler inspects the existing receipt on a **fresh read session**:
     same `payloadHash` -> `ALREADY_PROCESSED`; different `payloadHash` ->
     `CONSUMER_RECEIPT_CONFLICT` (permanent).
   - On `APPLIED`, idempotent writes: `xp_transactions` unique `(userId, idempotencyKey)`,
     `progression_profiles`, `user_badges` unique `(userId, badgeId)`,
     `weekly_leaderboards`. On `INELIGIBLE`, write only the receipt (zero progression effects).
   - Never calls transaction lifecycle methods and never writes `outbox_events` or `matches`.
7. Relay fence-checks the lease immediately before `commitTransaction()`, commits TX-B,
   then performs a fenced success update filtered by
   `{ _id, status: "PROCESSING", leaseToken, leaseOwner: workerId }`
   -> `status = "PROCESSED"`, `processedAt = now`, finalize the `outbox_attempts` row
   as `SUCCEEDED`. If either check fails (`modifiedCount === 0`), abort as `LEASE_LOST`
   and do not notify clients.
8. Only after step 7 succeeds, optionally emit `progression:updated`
   -> Frontend refetches via TanStack Query: `GET /api/v1/progression/summary`,
   `GET /api/v1/users/me/matches`, `GET /api/v1/leaderboards/weekly`
   [PENDING #4 / Shravan sign-off].
9. Operator DLQ replay (if needed), in one Roshan-owned MongoDB transaction:
   - Insert `outbox_replay_audit` row (admin identity + reason), transition
     `DEAD_LETTER -> PENDING` with `replayCount + 1`, `attemptCount = 0`,
     `nextAttemptAt = now`, and append the `REPLAYED` marker in `outbox_attempts`.
   - Preserve `payload`, `payloadHash`, `totalAttemptCount`, and all `outbox_attempts` rows.
```

### 2.3 Non-negotiable guarantees

1. **Persist before handoff:** The official match result is durable _before_ progression executes or `match:completed` emits.
2. **Atomic write (match + outbox):** Result finalization and `outbox_events` insertion commit together or roll back together in one MongoDB transaction.
3. **Immutable event payload:** Once written, `outbox_events.payload` is never mutated. Any retry or replay delivers the exact original payload.
4. **At-least-once delivery:** The outbox relay guarantees every committed event is dispatched until acknowledged (`PROCESSED`) or escalated (`DEAD_LETTER`).
5. **Exactly-once progression effects:** Prashik's progression module enforces uniqueness per `(userId, idempotencyKey)` and `(userId, badgeId)` so duplicate deliveries never double-award XP, badges, streaks, or leaderboard stats.
6. **Zero cross-owner collection writes:** Roshan never writes to `progression_profiles`, `xp_transactions`, `user_badges`, or `weekly_leaderboards`; Prashik never writes to `matches` or `outbox_events`.
7. **Zero client authority:** The frontend displays Roshan's official result and Prashik's persisted progression; it never calculates scores, winners, XP, or ranks.
8. **Atomic progression boundary with explicit ownership:** Roshan's relay owns TX-B's session and transaction lifecycle; Prashik's handler owns every write inside TX-B. All progression writes for one `matchId` and its `processed_match_completions` receipt commit in one MongoDB transaction; no partial XP/leaderboard state can become durable.
9. **Durable consumer receipt:** A unique `(consumer, matchId)` receipt in `processed_match_completions` (status `APPLIED` or `INELIGIBLE`) is the final idempotency anchor, independent of outbox state or operator replays.
10. **Canonical payload integrity:** `payloadHash` (SHA-256 over canonical serialization) is computed once at insert and verified before dispatch and before applying progression; tampered or corrupted payloads never mutate progression state.
11. **Fenced single-active-worker relay with continuous renewal:** Every claim mints a fresh `leaseToken`; all success, failure, and periodic renewal updates during TX-B are conditional on that token, so stale workers cannot overwrite a newer claim, commit after lease loss, or emit notifications.
12. **Auditable recovery:** Permanent failures are separated from retryable ones, unbounded attempt history lives in the append-only `outbox_attempts` collection, and each operator replay's audit row, outbox state transition, and replay marker commit atomically.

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

### 3.4 Canonical serialization and `payloadHash`

Roshan computes `payloadHash` once inside TX-A when inserting `outbox_events` and never updates it thereafter:

```ts
// Canonical JSON for MatchCompletedEvent (restricted JSON: string, finite number,
// boolean, null, object, array — no undefined, NaN, Infinity, Date, or functions).
// 1. Recursively sort all object keys by UTF-16 code-unit order (RFC 8785 / JCS-style).
// 2. Preserve array order (participants[] stays sorted ascending by userId as defined in 3.1).
// 3. Normalize all ISO 8601 UTC timestamps to "YYYY-MM-DDTHH:mm:ss.sssZ" (millisecond precision).
// 4. Reject any unexpected key, enum, or non-finite number instead of coercing it.
// 5. payloadHash = "sha256:" + lowercaseHex(sha256(utf8(canonicalJson(payload))))
```

- Validation is performed by **both** the relay (before calling Prashik) and Prashik's handler (against `outbox_events.payloadHash` and any existing receipt's `payloadHash`) using the shared canonicalization helper in `packages/contracts`.
- Any mismatch is a **permanent** `PAYLOAD_HASH_MISMATCH` failure (immediate DLQ, zero progression writes, operator alert). A hash mismatch is never retried or "repaired" by rewriting `payload`.
- Canonicalization is versioned by `schemaVersion` (`'1.0'`); a future schema change requires a new `schemaVersion` and consumer version rather than mutating historical payloads.

**Realistic failure scenario:** An operator manually edits a dead-lettered payload to "fix" a score, or a library upgrade reorders JSON keys/formatting before redelivery. Without canonical SHA-256 validation, the edited payload could award different XP than the official result. The hash check rejects it deterministically and preserves both the original immutable payload and the attempted hash for audit.

---

## 4. Transactional Outbox Schema, Leasing, Retries, and Dead-Letter Handling

**Owner:** Roshan (`apps/api/src/modules/matches/` — collections `outbox_events`, `outbox_attempts`, `outbox_replay_audit`).

### 4.1 Proposed `outbox_events` document shape (Roshan-owned)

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
  payloadHash: string // "sha256:<lowercase-hex>" over canonical payload; immutable
  status: OutboxStatus
  attemptCount: number // Attempts in current replay series; reset only by operator replay
  totalAttemptCount: number // Cumulative attempts across ALL replays; never reset
  replayCount: number // Number of operator replays; monotonic
  maxAttempts: number // Proposed default: 8 per replay series
  nextAttemptAt: Date // Indexed for relay polling
  leaseOwner: string | null // Worker instance ID holding current claim
  leaseToken: string | null // Fresh UUIDv4 per claim — fencing token
  leaseExpiresAt: Date | null // Proposed lease duration: 30_000 ms; periodically renewed during TX-B
  lastError: {
    code: string
    message: string // Sanitized; never logs secrets/tokens
    classification: 'RETRYABLE' | 'PERMANENT'
    at: Date
  } | null
  deadLetteredAt: Date | null
  deadLetterReason: string | null
  createdAt: Date
  processedAt: Date | null
}
```

Unbounded per-attempt history is **not** embedded in `outbox_events` (which stays small and bounded); it lives in the Roshan-owned append-only `outbox_attempts` collection:

```ts
export type OutboxAttemptOutcome =
  'STARTED' | 'SUCCEEDED' | 'RETRYABLE_FAILURE' | 'PERMANENT_FAILURE' | 'LEASE_LOST' | 'REPLAYED'

export interface OutboxAttemptRecord {
  _id: string // Deterministic "<outboxEventId>:<replaySeries>:<attemptNumber>" for REPLAYED too
  outboxEventId: string // outbox_events._id
  attemptNumber: number // Monotonic per (outboxEventId, replaySeries)
  replaySeries: number // Equals replayCount at the time of this attempt
  leaseToken: string | null // UUIDv4 minted for this claim (null for REPLAYED marker)
  workerId: string | null // Null for REPLAYED marker
  startedAt: Date
  finishedAt: Date | null // Null while STARTED
  outcome: OutboxAttemptOutcome
  errorCode: string | null // Sanitized; never logs secrets/tokens
  errorMessage: string | null
}
```

### 4.2 Required indexes

`outbox_events`:

1. `{ dedupeKey: 1 }` — **unique** (guarantees at most one completion event per `matchId`).
2. `{ status: 1, nextAttemptAt: 1 }` — fast claim scan for pending events.
3. `{ status: 1, leaseExpiresAt: 1 }` — fast recovery of crashed/stalled workers.
4. `{ status: 1, leaseToken: 1 }` — fast fenced update / lease validation lookup.

`outbox_attempts` (append-only, never embedded in `outbox_events`):

5. `{ _id: 1 }` — **unique** (deterministic `attemptId` prevents duplicate attempt rows).
6. `{ outboxEventId: 1, attemptNumber: 1 }` — ordered forensic timeline per event.
7. `{ outboxEventId: 1, replaySeries: 1 }` — fast per-replay-series inspection.
8. `{ startedAt: 1 }` — bounded retention/export for non-dead-lettered events (never prune attempts for `DEAD_LETTER` events).

### 4.3 Atomic claim with a fresh `leaseToken`

A short Roshan-owned claim transaction atomically selects one `outbox_events` row where:

- `(status === 'PENDING' && nextAttemptAt <= now)` **OR**
- `(status === 'PROCESSING' && leaseExpiresAt <= now)` _(stale lease recovery after worker crash or restart)_

and performs two writes in one transaction:

1. `findOneAndUpdate` setting `status = 'PROCESSING'`, `leaseOwner = workerId`, **`leaseToken = randomUUID()` (always fresh, even for recovery of the same row)**, `leaseExpiresAt = now + 30_000 ms`, `attemptCount += 1`, `totalAttemptCount += 1`.
2. Insert of one `outbox_attempts` document with deterministic
   `_id = "<eventId>:<replayCount>:<attemptCount + 1>"`, `outcome: 'STARTED'`,
   `leaseToken`, `workerId`, and `startedAt = now`.

The returned `leaseToken` is passed to the relay's fencing layer and to Prashik's handler context for correlation (never to clients). If the claim transaction aborts, neither write is visible and another worker may claim the row.

**Realistic failure scenario:** Worker A holds the lease for `matchId M`, pauses for 35 s in a GC stop-the-world, and worker B claims the expired lease for `M`. If the lease token were reused (or only `workerId` checked), A's late success update could match B's row and mark `PROCESSED` while B is still mid-transaction. A fresh per-claim `leaseToken` makes A's token stale; every fenced update in [Section 4.4](#44-fenced-success-failure-and-periodic-lease-renewal-during-tx-b) fails with `modifiedCount === 0`.

### 4.4 Fenced success, failure, and periodic lease renewal during TX-B

Every post-claim update is conditional on the exact fencing predicate:

```ts
const fence = {
  _id: eventId,
  status: 'PROCESSING',
  leaseOwner: workerId,
  leaseToken,
}
```

| Operation                                                         | Additional predicate   | Mutation on `modifiedCount === 1`                                                                                                                                                  | On `modifiedCount === 0`                                                                                                        |
| ----------------------------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Periodic renewal (every `10_000 ms` during TX-B)                  | `leaseExpiresAt > now` | `leaseExpiresAt = now + 30_000 ms` (never changes `status` or `leaseToken`)                                                                                                        | `LEASE_LOST`: flip the shared lease guard, abort TX-B, mark attempt `LEASE_LOST` if still holder, emit no `progression:updated` |
| Pre-commit lease check (immediately before `commitTransaction()`) | none beyond `fence`    | Read-only confirmation that this worker still holds the lease; proceed to commit                                                                                                   | `LEASE_LOST`: abort TX-B, emit no notification                                                                                  |
| Success (after TX-B commit)                                       | none beyond `fence`    | `status = 'PROCESSED'`, `processedAt = now`, clear lease fields, update `outbox_attempts` row to `SUCCEEDED` with `finishedAt = now`                                               | `LEASE_LOST`: abort, emit no notification                                                                                       |
| Retryable failure                                                 | none beyond `fence`    | `status = 'PENDING'`, clear lease fields, `lastError.classification = 'RETRYABLE'`, `nextAttemptAt = now + backoffWithJitter(attemptCount)`, update attempt to `RETRYABLE_FAILURE` | `LEASE_LOST`: ignore stale error write                                                                                          |
| Permanent failure                                                 | none beyond `fence`    | `status = 'DEAD_LETTER'`, `deadLetteredAt = now`, `deadLetterReason = errorCode`, `lastError.classification = 'PERMANENT'`, update attempt to `PERMANENT_FAILURE`                  | `LEASE_LOST`: ignore stale error write                                                                                          |

**Continuous lease guard:** While TX-B is running, the relay starts a renewal timer at `leaseDuration / 3` (`10_000 ms` for a `30_000 ms` lease) and clears it in `finally` (including on abort, timeout, or process shutdown). Each renewal is an independent fenced `findOneAndUpdate` filtered by `fence` **and** `leaseExpiresAt > now`, so a worker whose lease already expired cannot resurrect it. Renewal writes are separate from TX-B and do not touch Prashik-owned collections. The guard exposes an `aborted` flag checked by Prashik's handler before each progression write and by the relay immediately before `commitTransaction()`. If any renewal returns `modifiedCount === 0`, the guard aborts TX-B and propagates `LEASE_LOST`; the durable receipt prevents duplicate effects if a concurrent worker already committed.

**Realistic failure scenario:** TX-B takes 45 s because a leaderboard recalculation is slow. Renewals at 10 s, 20 s, 30 s, and 40 s keep the lease alive so no second worker claims the event. If the relay loses DB connectivity at 30 s and the renewal fails or expires, the guard aborts TX-B before commit; worker B claims the stale lease with a fresh token and completes progression once. A late commit from worker A is blocked by both the pre-commit guard and the post-commit fenced update, so A emits no premature `progression:updated`.

### 4.5 Permanent vs retryable failure classification and transaction-level retries

| Class                 | Examples                                                                                                                                                                              | Relay behavior                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Retryable**         | MongoDB `TransientTransactionError` / `WriteConflict`, `UnknownTransactionCommitResult`, socket timeout / primary election, dependency temporarily unavailable                        | Retry with backoff (`1s, 2s, 4s, 8s, 16s, 32s, 60s, 120s` ±20% jitter) until `attemptCount >= maxAttempts`, then `DEAD_LETTER` with `deadLetterReason = 'RETRY_EXHAUSTED'` |
| **Permanent**         | `PAYLOAD_HASH_MISMATCH`, `PAYLOAD_VALIDATION_FAILED` (schema/enum/ID violation), `UNKNOWN_MATCH_OUTCOME`, `CONSUMER_RECEIPT_CONFLICT` (existing receipt with different `payloadHash`) | Immediate `DEAD_LETTER` without consuming the retry budget; emit `outbox_dead_letter_total{reason}` structured alert; zero progression writes                              |
| **Effective success** | Receipt exists with **identical** `payloadHash` (`ALREADY_PROCESSED`); eligibility rules returned `INELIGIBLE`                                                                        | Do not re-apply effects; fence `PROCESSED` if still lease holder; optionally emit `progression:updated` for affected users                                                 |

**Distinct transaction retry rules (relay-owned TX-B lifecycle):**

1. **`TransientTransactionError` -> whole-transaction retry:** Abort (if a transaction is still active) and re-run the **entire** TX-B body from `startTransaction()` — re-verify `payloadHash`, re-attempt receipt insert, and re-apply progression effects with the same `session` semantics and a bounded in-attempt retry budget (plus lease guard renewal). This applies when `WriteConflict` or a primary election aborts any operation including `commitTransaction()` **without** the `UnknownTransactionCommitResult` label. Do not retry only the failing statement or only `commitTransaction()`, because the transaction was aborted and no commit occurred.
2. **`UnknownTransactionCommitResult` -> commit-only retry:** The commit outcome is unknown; **do not re-run the TX-B body**. Retry **only `commitTransaction()`** on the same session/transaction, bounded (per MongoDB driver guidance, using `maxCommitTimeMS` and driver-level commit retries). Check this label **before** `TransientTransactionError` when the error arises from a commit call, because both labels may be present. If the commit result remains unknown after bounded retries, treat it as a retryable outbox failure: release the lease, let lease expiry reclaim the row, and let the durable `(consumer, matchId)` receipt resolve whether the first commit actually succeeded.
3. **`E11000` on receipt insert** is handled by the abort-then-fresh-read protocol in [Section 5.3](#53-durable-processed_match_completions-receipt-prashik-owned) and is never classified as a generic retryable transaction error.

**Realistic failure scenario A (permanent):** A `rulesVersion` bump introduces an unknown `completionReason` in a malformed payload. Retrying 8 times would delay detection by ~4 minutes and spam alerts; immediate dead-lettering surfaces a concrete `PAYLOAD_VALIDATION_FAILED` reason for the operator while keeping `payload` untouched.

**Realistic failure scenario B (whole-transaction retry):** A `WriteConflict` aborts TX-B while inserting `xp_transactions` with `TransientTransactionError`. The relay restarts TX-B from `startTransaction()` and re-executes the receipt insert plus all progression writes cleanly on the new primary; XP is not stranded and no duplicate rows appear.

**Realistic failure scenario C (commit-only retry):** A primary election occurs during `commitTransaction()`, so the driver throws `UnknownTransactionCommitResult`. Retrying the whole TX-B body would be wasteful and could surface a misleading `CONSUMER_RECEIPT_CONFLICT` if the first commit actually succeeded. Retrying only `commitTransaction()` confirms the original commit; if confirmation is impossible, the lease expires and the next claim's fresh-session receipt read detects `ALREADY_PROCESSED` without double-awarding XP.

### 4.6 Dead-letter handling and total attempt history

- `DEAD_LETTER` preserves `payload`, `payloadHash`, all rows in `outbox_attempts`, `totalAttemptCount`, `replayCount`, and `lastError` for operator inspection.
- `outbox_attempts` is **append-only** across all replay series. Each row records `_id` (`attemptId`), `outboxEventId`, `attemptNumber`, `replaySeries`, `leaseToken`, `workerId`, timestamps, `outcome`, and sanitized error details. No attempt row is ever embedded in `outbox_events`, so the hot document stays bounded even after many retries or replays.
- `attemptCount` is reset to `0` **only** by an explicit authenticated operator replay (new `replaySeries = replayCount + 1`); `totalAttemptCount` and all `outbox_attempts` rows are **never** cleared or reset.
- An append-only `REPLAYED` marker row (`outcome: 'REPLAYED'`, `leaseToken: null`, `workerId: null`) is inserted into `outbox_attempts` in the same transaction as the operator replay.

**Realistic failure scenario:** An event fails 8 times during a database outage and is dead-lettered, then replayed successfully after recovery. Resetting `attemptCount = 0` and clearing `lastError` would erase all evidence of the original 8 failures. Keeping the 8 `outbox_attempts` rows plus `totalAttemptCount = 9` preserves the full forensic timeline for post-incident review without growing `outbox_events` unboundedly.

### 4.7 Atomic operator replay audit (Roshan-owned)

Collection `outbox_replay_audit` is append-only, administered via an internal admin-only operation (never reachable from client REST or Socket.IO surfaces):

```ts
export interface OutboxReplayAuditRecord {
  _id: string // 24-hex ObjectId
  outboxEventId: string // outbox_events._id
  matchId: string
  action: 'MANUAL_REPLAY' | 'PAYLOAD_INSPECT'
  operatorId: string // 24-hex ObjectId of authenticated admin
  operatorRole: 'admin'
  requestedAt: Date
  reasonCode: string // Required for MANUAL_REPLAY, e.g. "DB_OUTAGE_RECOVERY" | "REPROCESS_AFTER_FIX"
  ticketRef?: string // Optional incident/issue reference
  previousStatus: OutboxStatus
  newStatus: OutboxStatus
  previousAttemptCount: number
  totalAttemptCountBefore: number
  replayCountAfter: number
  payloadHashBefore: string // Proves payload was not altered by replay
  appliedAt: Date | null // Set for MANUAL_REPLAY; null only for PAYLOAD_INSPECT
}
```

A `MANUAL_REPLAY` executes all three writes in **one Roshan-owned MongoDB transaction**:

1. Conditional `findOneAndUpdate` on `outbox_events` filtered by
   `{ _id: outboxEventId, status: 'DEAD_LETTER', replayCount: expectedReplayCount, payloadHash: expectedPayloadHash }`
   setting `status = 'PENDING'`, `replayCount += 1`, `attemptCount = 0`,
   `nextAttemptAt = now`, `leaseToken = null`, `leaseOwner = null`,
   `leaseExpiresAt = null`, `deadLetteredAt = null`, `deadLetterReason = null`,
   `lastError = null`. It **never** edits `payload` or `payloadHash`.
2. Insert of the `outbox_replay_audit` row with `action: 'MANUAL_REPLAY'`, `appliedAt = now`, and `replayCountAfter = expectedReplayCount + 1`.
3. Insert of the `REPLAYED` marker row in `outbox_attempts` with `attemptNumber = totalAttemptCountBefore + 1` and `replaySeries = replayCountAfter`.

If `modifiedCount === 0` (already replayed by another operator or status changed), abort the transaction and return `REPLAY_CONFLICT` — no audit row is persisted for a replay that did not happen. `PAYLOAD_INSPECT` is a read-only audited action and writes only its audit record.

**Realistic failure scenario:** An operator replays a dead-lettered completion during a support ticket and the API crashes between writing the audit row and transitioning `DEAD_LETTER -> PENDING`. With separate writes, on-call sees an audit claiming a replay that never occurred, while the event stays dead-lettered and a second operator may replay it again. Committing audit + state transition + `REPLAYED` marker in one transaction makes the replay atomic and attributable, and the `replayCount` predicate prevents concurrent double replays.

### 4.8 Startup & graceful shutdown

On API boot, pending and expired-lease rows automatically resume via the relay. On `SIGTERM`, the relay stops claiming new events, lets in-flight claims finish within the shutdown grace period, and relies on `leaseExpiresAt` for ungraceful exits (no manual lease cleanup that could race with a fenced worker).

---

## 5. Idempotency & Progression Rules (Prashik's Domain)

### 5.1 Deterministic XP & badge idempotency keys

Prashik's REST v0.1 draft defines `xp_transactions` with a unique compound index `(userId, idempotencyKey)` and `user_badges` with a unique compound index `(userId, badgeId)`. Proposed key conventions:

| Reward source             | Deterministic `xpIdempotencyKey`              | Guarantees                                           |
| ------------------------- | --------------------------------------------- | ---------------------------------------------------- |
| Match result XP           | `match:<matchId>:result`                      | At most 1 result XP row per user/match               |
| Achievement / badge bonus | `match:<matchId>:achievement:<achievementId>` | At most 1 bonus per stable `achievementId` per match |
| Streak bonus              | `match:<matchId>:streak:<streakRuleId>`       | At most 1 streak bonus per stable rule per match     |

**Streak key stabilization:** The earlier `match:<matchId>:streak:<streakCount>` is **unstable** because `streakCount` is derived mutable state that can change between attempts (concurrent match completion, eligibility correction, or rules update). Replace it with a stable, rules-versioned `streakRuleId` (for example `daily-5:v0.1`), never the live counter; if only one streak bonus rule exists for v0.1, use `match:<matchId>:streak:v0.1`. Final `streakRuleId` naming and streak XP amounts remain owned by Prashik.

**Realistic failure scenario:** Two matches finish within the same second. Match A's relay fails transiently and retries after Match B has already incremented the player's streak from 5 to 6. With the old key, retrying A emits `match:A:streak:6`, inserting a second `streak_bonus` row for A. With `match:A:streak:daily-5:v0.1`, the key is independent of mutable streak state, so the duplicate receipt/ledger check returns `ALREADY_PROCESSED` and no second bonus is ever written.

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

### 5.3 Durable `processed_match_completions` receipt (Prashik-owned)

Collection `processed_match_completions` is written by Prashik's handler **inside TX-B** (the relay owns TX-B's session/transaction lifecycle; see [Section 6.1](#61-outbox--progression-progressioncompletionhandler)), with a mandatory **unique compound index `{ consumer: 1, matchId: 1 }`**:

```ts
export type ProcessedMatchCompletionStatus = 'APPLIED' | 'INELIGIBLE'

export interface ProcessedMatchCompletionReceipt {
  _id: string // 24-hex ObjectId
  consumer: string // e.g. "progression:v1" — allows future independent consumers
  matchId: string // 24-hex ObjectId (idempotency anchor)
  eventId: string // outbox_events._id that was evaluated
  payloadHash: string // "sha256:<lowercase-hex>" — must match outbox_events.payloadHash
  schemaVersion: '1.0'
  rulesVersion: string
  scoringVersion: string
  status: ProcessedMatchCompletionStatus // APPLIED: progression written; INELIGIBLE: no progression effects
  affectedUserIds: string[] // Empty for INELIGIBLE
  appliedAt: Date
}
```

`INELIGIBLE` is a **committed terminal decision**, not a failure: Prashik's eligibility rules (e.g. `NO_RESULT`, `ABANDONED`, or a minimum-participation threshold) determined that no XP/badges/streak/leaderboard effects apply. Persisting the receipt with `status: 'INELIGIBLE'` prevents retries or operator replays from re-evaluating mutable eligibility state and later awarding XP for an already-settled match.

Handler + relay decision tree:

1. Inside TX-B, Prashik's handler computes `payloadHash` from canonical serialization of `payload`; if it differs from `context.payloadHash` (`outbox_events.payloadHash`), throw `PAYLOAD_HASH_MISMATCH` (permanent).
2. Handler attempts to insert the receipt for `{ consumer: 'progression:v1', matchId }`:
   - **Insert succeeds:** if eligible, apply all progression effects (`status: 'APPLIED'`); otherwise write only the receipt (`status: 'INELIGIBLE'`, `affectedUserIds: []`). Relay commits TX-B after checking the lease guard.
   - **Duplicate key `E11000` on the receipt insert:** handler performs **no further TX-B writes** and throws a typed `DuplicateReceiptError`. The **relay first calls `session.abortTransaction()`** (a MongoDB write error in a transaction leaves the transaction unusable for further reads/writes) **before** any receipt lookup. Only after the abort completes, the relay creates a **fresh read-only `ClientSession`** (`readConcern: 'majority'`, no transaction) and calls `handler.resolveExistingReceipt(existingReceiptOrNull, payloadHash)`. If the receipt is not yet visible due to replication lag, perform a short bounded fresh-session read retry; if it remains absent, return a retryable `RECEIPT_READ_INCONSISTENT` error rather than starting another TX-B write. Matching `payloadHash` -> `ALREADY_PROCESSED`; differing `payloadHash` -> `CONSUMER_RECEIPT_CONFLICT` (permanent).
3. On any other thrown error (including `WriteConflict` / `TransientTransactionError`), the relay ABORTS TX-B so receipt and all progression effects roll back together, then applies the transaction retry rules in [Section 4.5](#45-permanent-vs-retryable-failure-classification-and-transaction-level-retries).

`consumer` scopes the uniqueness constraint so adding a future consumer (e.g. analytics) never weakens per-consumer exactly-once guarantees.

**Realistic failure scenario:** Two relay workers concurrently claim the same stale lease for `matchId M` and both invoke TX-B. Both attempt the receipt insert; MongoDB's unique `(consumer, matchId)` index allows only one to commit. The second receives `E11000`; its relay aborts TX-B immediately (without trying to read inside the poisoned transaction), then reads the committed receipt on a fresh majority-read session, compares `payloadHash`, and returns `ALREADY_PROCESSED` without writing XP or badges. Even if outbox state were later reset by a replay, the durable receipt still blocks duplicate progression effects.

---

## 6. Cross-Module Integration Interfaces

### 6.1 Outbox -> Progression (`ProgressionCompletionHandler`)

```ts
export interface LeaseGuard {
  readonly leaseLost: boolean // Set by relay renewal task on modifiedCount === 0
  assertActive(): void // Handler calls before each progression write; throws LEASE_LOST
}

export interface ProgressionApplyContext {
  session: ClientSession // Relay-owned MongoDB transaction TX-B session
  payloadHash: string // Immutable outbox_events.payloadHash to validate
  leaseToken: string // Correlation token for relay logs/attempts; never sent to clients
  consumer: string // e.g. "progression:v1"
  leaseGuard: LeaseGuard // Fenced lease-liveness signal for long-running TX-B
}

export interface ProgressionApplyResult {
  matchId: string
  eventId: string
  status: 'APPLIED' | 'ALREADY_PROCESSED' | 'INELIGIBLE'
  appliedAt: string // ISO 8601 UTC
  affectedUserIds: string[] // Users eligible to receive optional `progression:updated` invalidation
}

// Thrown by the handler on receipt insert E11000; the relay MUST abort TX-B
// before calling resolveExistingReceipt on a fresh read-only session.
export class DuplicateReceiptError extends Error {}

// Permanent failures (immediate DLQ, zero progression writes):
//   PAYLOAD_HASH_MISMATCH | PAYLOAD_VALIDATION_FAILED | UNKNOWN_MATCH_OUTCOME
//   | CONSUMER_RECEIPT_CONFLICT
// Retryable failures (backoff + lease release):
//   MongoDB TransientTransactionError / WriteConflict / UnknownTransactionCommitResult,
//   connection timeout, temporary dependency failure
export interface ProgressionCompletionHandler {
  applyMatchCompletion(
    event: MatchCompletedEvent,
    context: ProgressionApplyContext,
  ): Promise<ProgressionApplyResult>

  // Called ONLY after relay aborted TX-B on DuplicateReceiptError, using a fresh
  // non-transactional majority-read ClientSession.
  resolveExistingReceipt(
    receipt: ProcessedMatchCompletionReceipt | null,
    expectedPayloadHash: string,
  ): 'ALREADY_PROCESSED' | 'CONSUMER_RECEIPT_CONFLICT' | 'RECEIPT_READ_INCONSISTENT'
}
```

- **Explicit and consistent TX-B ownership:**
  - **Roshan's outbox relay owns the TX-B session lifecycle:** `startSession()` / `startTransaction()`, periodic fenced lease renewal and `LeaseGuard`, `TransientTransactionError` whole-transaction retry, `UnknownTransactionCommitResult` commit-only retry, pre-commit lease check, `commitTransaction()` / `abortTransaction()`, and `session.endSession()`. It commits **only** after the handler returns `APPLIED`, `ALREADY_PROCESSED`, or `INELIGIBLE` and the lease guard is still active.
  - **Prashik's `ProgressionCompletionHandler` owns all TX-B writes and progression rules:** it passes `context.session` to every write in `processed_match_completions`, `xp_transactions`, `progression_profiles`, `user_badges`, and `weekly_leaderboards`, checks `context.leaseGuard.assertActive()` before each write, and **never** calls `startTransaction` / `commitTransaction` / `abortTransaction` or writes `outbox_events` / `matches`.
  - Roshan writes **only** Roshan-owned collections (`matches`, `outbox_events`, `outbox_attempts`, `outbox_replay_audit`), preserving strict zero cross-owner collection writes.
- Calling `applyMatchCompletion` multiple times with the same `matchId` / `eventId` and `payloadHash` must return `'ALREADY_PROCESSED'` via the durable receipt without mutating XP, badges, streaks, or leaderboards; an `INELIGIBLE` receipt behaves identically (no re-evaluation).
- **Realistic failure scenario:** The API process crashes after inserting two `xp_transactions` rows but before updating `weekly_leaderboards`. Because receipt and all progression writes share TX-B, MongoDB aborts the entire transaction; outbox remains `PROCESSING` until its lease expires, and the next claim re-executes TX-B cleanly. No player ever sees XP without a corresponding leaderboard update. Prashik owns exact TX-B write logic and eligibility rules (#4/#11).

### 6.2 `MatchHistoryReader` (owned by Roshan, consumed by Prashik's `EP-USER-04`)

Aligned with Prashik's REST v0.1 draft Section 11.2 (`GET /api/v1/users/me/matches`), with `'no_result'` flagged for confirmation in `#2`.

---

## 7. Frontend Notification and Refresh Path (Coordinated with Shravan)

1. **Immediate official result (Roshan -> Socket.IO):**
   `match:completed` emits right after the MongoDB transaction commits, with `progressionStatus: "PENDING"`, `progressionRefetchHint.endpoints`, and **no** XP/badge/rank numbers.
2. **Optional invalidation event (`progression:updated`, pending Shravan + Prashik sign-off):**
   After TX-B commits and the fenced outbox success update succeeds, Roshan's gateway emits a lightweight per-user event (`{ matchId, eventId, status, appliedAt, serverTime }`) to `user:<userId>`, where `status` reflects the committed receipt (`'APPLIED'`, `'ALREADY_PROCESSED'` -> `'APPLIED'`, or `'INELIGIBLE'`). For `APPLIED`, emit to `affectedUserIds`; for `INELIGIBLE` (empty `affectedUserIds`), optionally emit `status: 'INELIGIBLE'` to `payload.participants[].userId` so the UI exits `"Updating progress..."` without showing fake XP. It contains **no** calculated XP math. The candidate event in Socket.IO v0.1 (#3) currently shows only `status: 'APPLIED'`; extending it to `'APPLIED' | 'INELIGIBLE'` is an open decision for Shravan in [Section 11](#11-open-decisions-requiring-team-confirmation).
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

| Data item                                       | Source of truth                                                       | Written by | Consumed via                                                                   |
| ----------------------------------------------- | --------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------ |
| Per-question correctness & official match score | `matches` (Roshan)                                                    | Roshan     | Socket.IO events (`#3`), `MatchCompletedEvent` (`#4`)                          |
| Winner / draw / forfeit / abandon / `NO_RESULT` | `matches` (Roshan)                                                    | Roshan     | Socket.IO `match:completed`, `MatchHistoryReader`, `#4` outbox                 |
| Durable completion delivery state               | `outbox_events` (Roshan)                                              | Roshan     | Outbox relay & ops monitoring                                                  |
| Unbounded per-attempt forensic history          | `outbox_attempts` (Roshan, append-only)                               | Roshan     | Incident review, retry/DLQ diagnostics                                         |
| Operator replay audit                           | `outbox_replay_audit` (Roshan, append-only)                           | Roshan     | Incident review, admin ops, compliance                                         |
| Durable progression completion receipt          | `processed_match_completions` (Prashik, unique `(consumer, matchId)`) | Prashik    | TX-B idempotency anchor (`APPLIED` / `INELIGIBLE`), duplicate/replay detection |
| Match history list (`EP-USER-04`)               | `matches` (Roshan) + enrichment (Prashik)                             | Read-only  | `MatchHistoryReader` + `categories` + `users` + `xp_transactions`              |
| XP ledger, levels, ranks, streaks               | `xp_transactions`, `progression_profiles` (Prashik)                   | Prashik    | REST `EP-PROG-01`, `EP-PROG-04`                                                |
| Badges & achievements                           | `badges`, `user_badges` (Prashik)                                     | Prashik    | REST `EP-PROG-02`, `EP-PROG-03`                                                |
| Global and weekly leaderboards                  | `weekly_leaderboards` + profiles (Prashik)                            | Prashik    | REST `EP-LB-01`, `EP-LB-02`                                                    |
| Socket.IO completion/invalidation notifications | `realtime` gateway (Roshan)                                           | Roshan     | Socket.IO `/gameplay` (`match:completed`, `progression:updated`)               |

---

## 9. Edge Cases

- **Draw / 0-0 / zero-answer player:** Official result persisted cleanly (`winnerUserId: null`); Prashik applies eligibility rules (e.g. minimum participation threshold if any).
- **Forfeit / abandon / double disconnect (`NO_RESULT`):** Mapped via [Section 3.3](#33-alignment-with-rest-v01-matchhistoryoutcome-2); XP eligibility owned solely by Prashik.
- **Crash after DB commit, before relay runs:** Boot recovery picks up `PENDING` outbox row; players still receive XP exactly once.
- **Crash mid-processing in Prashik's service:** TX-B aborts (receipt + progression writes roll back together); stale `PROCESSING` lease expires (`30 s`); another claim mints a fresh `leaseToken` and retries safely via the `(consumer, matchId)` receipt, `xpIdempotencyKey`, and `user_badges` unique index.
- **Long-running TX-B exceeds the 30 s lease:** Relay renews every `10 s` with a fenced update; if renewal fails, `LeaseGuard` aborts TX-B before commit and no notification is emitted.
- **Stale worker wakes after lease takeover:** Fenced success/failure/renewal updates match 0 docs (`LEASE_LOST`); stale worker emits no `progression:updated` and cannot mark `PROCESSED`.
- **Receipt duplicate key `E11000`:** Relay aborts TX-B first, then reads the existing receipt on a fresh majority-read session; same `payloadHash` -> `ALREADY_PROCESSED`, different `payloadHash` -> `CONSUMER_RECEIPT_CONFLICT` (permanent).
- **Match ineligible for progression (`NO_RESULT`, `ABANDONED`, zero answers):** Prashik commits a receipt with `status: 'INELIGIBLE'` and zero progression writes; retries and operator replays return `ALREADY_PROCESSED` and never re-evaluate eligibility.
- **Payload edited or canonicalization drifts:** `payloadHash` comparison raises `PAYLOAD_HASH_MISMATCH` (permanent) and dead-letters with zero progression writes; `payload` and `payloadHash` remain immutable for audit.
- **Duplicate `match:completed` emission or manual DLQ replay:** Frontend deduplicates by `matchId`; Prashik returns `'ALREADY_PROCESSED'` from `processed_match_completions`; replay atomically records `outbox_replay_audit` + `outbox_attempts` `REPLAYED` marker + outbox transition, and `totalAttemptCount` / `outbox_attempts` survive.
- **Concurrent matches change a player's streak between retry attempts:** Stable `streakRuleId`-based `xpIdempotencyKey` prevents a second `streak_bonus` row.
- **Player reconnects after completion and progression:** `match:sync` returns terminal `MatchSnapshot`; REST refetch shows updated XP/history.
- **UTC ISO-week boundary crossed during a match:** Weekly leaderboard bucket assigned by **`completedAt` (UTC)** _(proposed — Prashik confirms)_.
- **Category/question edited or archived after match:** Match history and results retain immutable IDs/scores; soft-archiving preserves referential integrity.
- **Result correction/reversal:** Out of scope for v0.1; if added later, use append-only `adjustment` entries in `xp_transactions` rather than rewriting history.

---

## 10. Verification Plan (Required Before Done)

- **Unit tests:**
  - Outbox claim/backoff/jitter/DLQ transition logic and retryable vs permanent error classification.
  - Canonical serialization + SHA-256 `payloadHash` stability across key-order and timestamp-formatting variants; rejection of non-finite numbers and unknown keys.
  - Fresh `leaseToken` generation per claim and fenced predicate construction for success/failure/periodic renewal/pre-commit check.
  - TX-B retry classification: `TransientTransactionError` triggers whole-transaction retry; `UnknownTransactionCommitResult` (including when both labels are present) triggers commit-only retry.
  - `INELIGIBLE` receipt handling and `resolveExistingReceipt` outcomes (`ALREADY_PROCESSED`, `CONSUMER_RECEIPT_CONFLICT`, `RECEIPT_READ_INCONSISTENT`).
  - Stable streak reward `xpIdempotencyKey` across changing `streakCount` values.
  - Prashik's `applyMatchCompletion` idempotency and eligibility rules (win/loss/draw/forfeit/abandon/no-result, badge thresholds, streak updates).
- **Integration tests (MongoDB replica set):**
  - TX-A rollback test: simulated failure inserting `outbox_events` rolls back finalized match status (and vice versa).
  - TX-B rollback test: crash/failure after XP insert but before leaderboard update aborts receipt and all progression writes; outbox stays `PROCESSING` until lease expiry and retries cleanly.
  - Receipt uniqueness / `E11000` test: two concurrent claims for the same `(consumer, matchId)` produce exactly one `APPLIED` and one `ALREADY_PROCESSED`, where the loser aborts TX-B before reading the receipt on a fresh session, with one set of XP/badge/streak/leaderboard effects.
  - `INELIGIBLE` receipt test: ineligible outcome commits `status: 'INELIGIBLE'`, zero progression writes, and subsequent replays do not re-evaluate eligibility.
  - Payload hash mismatch test: edited `payload` or altered `payloadHash` dead-letters immediately as `PAYLOAD_HASH_MISMATCH` with zero progression writes.
  - Fencing / lease-takeover / long TX-B test: renewals extend the lease while healthy; expired lease reclaimed by worker B with a new `leaseToken`; worker A's late renewal, pre-commit check, success, and failure updates match 0 docs and emit no `progression:updated`.
  - Crash/lease-recovery test: row stuck in `PROCESSING` with expired `leaseExpiresAt` is reclaimed and processed once.
  - Dead-letter + atomic operator replay test: retryable exhaustion preserves all `outbox_attempts` rows and `totalAttemptCount`; replay commits `outbox_replay_audit`, `REPLAYED` attempt marker, and outbox transition together (and aborts all three on `REPLAY_CONFLICT`), resets only `attemptCount`, and succeeds idempotently without altering `payload`/`payloadHash`.
  - Two-user end-to-end match test: complete match -> `match:completed` -> outbox -> progression -> REST `EP-PROG-01`, `EP-USER-04`, `EP-LB-02` reflect expected values once.
- **Security tests:**
  - Confirm no client-supplied endpoint or socket event can invoke `applyMatchCompletion` or `MANUAL_REPLAY` directly (admin-only internal path, audit required).
  - Confirm no tokens/secrets/PII appear in `outbox_events.payload`, `outbox_attempts.errorMessage`, `outbox_replay_audit`, or sanitized `lastError`.

---

## 11. Open Decisions Requiring Team Confirmation

| Decision                                                                    | Proposed Default                                                                                                                                        | Owners to Confirm          |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| MongoDB replica-set transactions (dev/CI/prod)                              | Enabled for atomic `matches` + `outbox_events` write                                                                                                    | Prashik (#10), Roshan      |
| `NO_RESULT` in REST `MatchHistoryOutcome` (#2)                              | Add `'no_result'` (or omit from history with Shravan OK)                                                                                                | Prashik (#2), Shravan      |
| `XpSource` values for forfeit / abandon / no-result                         | Owned exclusively by Prashik                                                                                                                            | Prashik (#2 / #4)          |
| Weekly leaderboard week boundary timestamp                                  | `completedAt` (UTC ISO week)                                                                                                                            | Prashik (#4)               |
| `progression:updated` Socket.IO event vs poll-only                          | Emit lightweight invalidation signal + REST fallback                                                                                                    | Shravan, Roshan, Prashik   |
| `progression:updated` `status` enum (#3 alignment)                          | Extend #3 candidate `'APPLIED'` to `'APPLIED' \| 'INELIGIBLE'` so UI exits pending state                                                                | Shravan (#3 / #4), Roshan  |
| Outbox retry backoff, `maxAttempts` (`8`), lease (`30 s`), renewal (`10 s`) | Defaults in Section 4; tune under staging load                                                                                                          | Roshan, Prashik            |
| TX-B ownership split                                                        | Relay owns session/lifecycle/retries/commit; Prashik's handler owns all TX-B writes                                                                     | Prashik (#4 / #11), Roshan |
| `processed_match_completions` consumer naming, indexes & statuses           | `consumer: "progression:v1"`, unique `(consumer, matchId)`, `status: 'APPLIED' \| 'INELIGIBLE'`                                                         | Prashik (#4 / #10), Roshan |
| Canonical serialization helper in `packages/contracts`                      | RFC 8785 / JCS-style key sort, UTC ms normalization, SHA-256 hex                                                                                        | Roshan, Prashik, Shravan   |
| Stable streak reward `streakRuleId` & `xpIdempotencyKey`                    | `match:<matchId>:streak:<streakRuleId>` (never live `streakCount`)                                                                                      | Prashik (#2 / #4)          |
| Permanent vs retryable error taxonomy & transaction retries                 | Section 4.5 table; `TransientTransactionError` whole-TX retry, `UnknownTransactionCommitResult` commit-only retry, hash/validation errors immediate DLQ | Roshan, Prashik            |
| Attempt history storage & retention                                         | Append-only `outbox_attempts` collection; no pruning for `DEAD_LETTER` events                                                                           | Roshan, Shravan (ops)      |
| Atomic operator replay audit + outbox transition                            | Single transaction for `outbox_replay_audit`, outbox state transition, and `REPLAYED` marker                                                            | Roshan, Shravan (ops)      |
| Minimum participation rules (0-0 / zero answers)                            | Defined by Prashik                                                                                                                                      | Prashik (#4)               |

---

## 12. Sign-off

| Role                           | Name                             | Decision | Date | Version |
| ------------------------------ | -------------------------------- | -------- | ---- | ------- |
| Match/results owner (lead)     | Roshan (@roshanthorat2208-hash)  | Pending  | -    | -       |
| Progression/leaderboards owner | Prashik (@prashikahire7-byte)    | Pending  | -    | -       |
| Frontend/integration reviewer  | Shravan (@jayeshjadhav5672-spec) | Pending  | -    | -       |

Approval happens through the reviewed PR that closes [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4) **after** [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2) and [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3) are approved. Implementation of progression handoff and E2E result-to-progression tasks remains blocked until sign-off is complete.
