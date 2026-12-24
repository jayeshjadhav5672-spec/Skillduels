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

| Version               | Date       | Author | Summary                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------- | ---------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| v0.1-draft            | 2026-12-24 | Roshan | Proposed MongoDB transactional outbox + in-process progression service design, immutable `MatchCompleted` payload, lease/retry/DLQ recovery, idempotency keys, source-of-truth matrix, and REST v0.1 refresh path.                                                                                                                                                                                                           |
| v0.1-draft (hardened) | 2026-12-24 | Roshan | Explicit atomic progression transaction boundary, durable `processed_match_completions` receipt with unique `(consumer, matchId)`, canonical SHA-256 `payloadHash`, fresh per-claim `leaseToken` with fenced updates, permanent vs retryable failure classification, total attempt history across DLQ replays, append-only operator replay audit, and stable streak reward idempotency keys. Still **DRAFT - NOT APPROVED**. |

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
     `payloadHash`, `status: "PENDING"`, `leaseToken: null`, `attempts: []`).
   - COMMIT TX-A.
2. Roshan emits Socket.IO `match:completed` with `progressionStatus: "PENDING"`,
   `progressionRefetchHint`, and no XP/badge/rank values
   -> Frontend renders official result ("Updating progress...").
3. Outbox relay atomically claims one row: fresh `leaseToken` (UUIDv4), `leaseOwner = workerId`,
   `leaseExpiresAt = now + 30_000 ms`, `status = "PROCESSING"`, append `attempts[]` entry.
4. Relay verifies `payloadHash` by canonical serialization before dispatch.
5. Relay calls in-process `ProgressionService.applyMatchCompletion(payload, { session, payloadHash })`.
6. Prashik starts TX-B (MongoDB transaction, Prashik-owned):
   - Validate `payloadHash` and eligibility rules (Prashik owns rules).
   - Insert `processed_match_completions` receipt with unique `(consumer, matchId)`.
     If receipt exists with the same `payloadHash`, return `ALREADY_PROCESSED` with no writes.
     If receipt exists with a different `payloadHash`, raise `PAYLOAD_HASH_MISMATCH`.
   - Idempotent writes: `xp_transactions` unique `(userId, idempotencyKey)`,
     `progression_profiles`, `user_badges` unique `(userId, badgeId)`,
     `weekly_leaderboards`.
   - COMMIT TX-B (or abort all writes on any error).
7. Relay performs a fenced success update filtered by
   `{ _id, status: "PROCESSING", leaseToken, leaseOwner: workerId }`
   -> `status = "PROCESSED"`, `processedAt = now`, append `attempts[]` SUCCEEDED.
   If `modifiedCount === 0`, abort as `LEASE_LOST` and do not notify clients.
8. Only after step 7 succeeds, optionally emit `progression:updated`
   -> Frontend refetches via TanStack Query: `GET /api/v1/progression/summary`,
   `GET /api/v1/users/me/matches`, `GET /api/v1/leaderboards/weekly`
   [PENDING #4 / Shravan sign-off].
9. Operator DLQ replay (if needed):
   - Append `outbox_replay_audit` row (admin identity + reason) in Roshan's audit collection.
   - Transition `DEAD_LETTER -> PENDING` with `replayCount + 1`, `attemptCount = 0`,
     `nextAttemptAt = now`; preserve `payload`, `payloadHash`, `totalAttemptCount`, and full `attempts[]`.
```

### 2.3 Non-negotiable guarantees

1. **Persist before handoff:** The official match result is durable _before_ progression executes or `match:completed` emits.
2. **Atomic write (match + outbox):** Result finalization and `outbox_events` insertion commit together or roll back together in one MongoDB transaction.
3. **Immutable event payload:** Once written, `outbox_events.payload` is never mutated. Any retry or replay delivers the exact original payload.
4. **At-least-once delivery:** The outbox relay guarantees every committed event is dispatched until acknowledged (`PROCESSED`) or escalated (`DEAD_LETTER`).
5. **Exactly-once progression effects:** Prashik's progression module enforces uniqueness per `(userId, idempotencyKey)` and `(userId, badgeId)` so duplicate deliveries never double-award XP, badges, streaks, or leaderboard stats.
6. **Zero cross-owner collection writes:** Roshan never writes to `progression_profiles`, `xp_transactions`, `user_badges`, or `weekly_leaderboards`; Prashik never writes to `matches` or `outbox_events`.
7. **Zero client authority:** The frontend displays Roshan's official result and Prashik's persisted progression; it never calculates scores, winners, XP, or ranks.
8. **Atomic progression boundary:** All Prashik-owned progression writes for one `matchId` and its `processed_match_completions` receipt commit in one MongoDB transaction; no partial XP/leaderboard state can become durable.
9. **Durable consumer receipt:** A unique `(consumer, matchId)` receipt in `processed_match_completions` is the final idempotency anchor, independent of outbox state or operator replays.
10. **Canonical payload integrity:** `payloadHash` (SHA-256 over canonical serialization) is computed once at insert and verified before dispatch and before applying progression; tampered or corrupted payloads never mutate progression state.
11. **Fenced single-active-worker relay:** Every claim mints a fresh `leaseToken`; all success, failure, and renewal updates are conditional on that token, so stale workers cannot overwrite a newer claim or emit notifications.
12. **Auditable recovery:** Permanent failures are separated from retryable ones, total attempt history survives DLQ replay, and every operator replay is recorded in an append-only audit trail.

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

**Owner:** Roshan (`apps/api/src/modules/matches/` — collection `outbox_events`).

### 4.1 Proposed `outbox_events` document shape (Roshan-owned)

```ts
export type OutboxStatus = 'PENDING' | 'PROCESSING' | 'PROCESSED' | 'DEAD_LETTER'

export type OutboxAttemptOutcome =
  'SUCCEEDED' | 'RETRYABLE_FAILURE' | 'PERMANENT_FAILURE' | 'LEASE_LOST' | 'REPLAYED'

export interface OutboxAttemptRecord {
  attemptNumber: number // Monotonic per (outboxEventId, replaySeries)
  replaySeries: number // Equals replayCount at the time of this attempt
  leaseToken: string | null // UUIDv4 minted for this claim (null for REPLAYED marker)
  workerId: string | null
  startedAt: Date
  finishedAt: Date | null
  outcome: OutboxAttemptOutcome
  errorCode: string | null // Sanitized; never logs secrets/tokens
  errorMessage: string | null
}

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
  leaseExpiresAt: Date | null // Proposed lease duration: 30_000 ms
  attempts: OutboxAttemptRecord[] // Append-only total attempt history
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

### 4.2 Required indexes

1. `{ dedupeKey: 1 }` — **unique** (guarantees at most one completion event per `matchId`).
2. `{ status: 1, nextAttemptAt: 1 }` — fast claim scan for pending events.
3. `{ status: 1, leaseExpiresAt: 1 }` — fast recovery of crashed/stalled workers.
4. `{ status: 1, leaseToken: 1 }` — fast fenced update / lease validation lookup.

### 4.3 Atomic claim with a fresh `leaseToken`

One atomic `findOneAndUpdate` selects a single row where:

- `(status === 'PENDING' && nextAttemptAt <= now)` **OR**
- `(status === 'PROCESSING' && leaseExpiresAt <= now)` _(stale lease recovery after worker crash or restart)_

and sets `status = 'PROCESSING'`, `leaseOwner = workerId`, **`leaseToken = randomUUID()` (always fresh, even for recovery of the same row)**, `leaseExpiresAt = now + 30_000 ms`, `attemptCount += 1`, `totalAttemptCount += 1`, and `$push` a new `OutboxAttemptRecord` with `outcome` pending completion. The returned `leaseToken` is passed to the relay's fencing layer and to Prashik's handler context for correlation (never to clients).

**Realistic failure scenario:** Worker A holds the lease for `matchId M`, pauses for 35 s in a GC stop-the-world, and worker B claims the expired lease for `M`. If the lease token were reused (or only `workerId` checked), A's late success update could match B's row and mark `PROCESSED` while B is still mid-transaction. A fresh per-claim `leaseToken` makes A's token stale; every fenced update in [Section 4.4](#44-fenced-success-failure-and-renewal-updates) fails with `modifiedCount === 0`.

### 4.4 Fenced success, failure, and renewal updates

Every post-claim update is conditional on the exact fencing predicate:

```ts
const fence = {
  _id: eventId,
  status: 'PROCESSING',
  leaseOwner: workerId,
  leaseToken,
}
```

| Operation                   | Additional predicate   | Mutation on `modifiedCount === 1`                                                                                                                                             | On `modifiedCount === 0`                                                              |
| --------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Renewal (before long TX-B)  | `leaseExpiresAt > now` | `leaseExpiresAt = now + 30_000 ms`                                                                                                                                            | `LEASE_LOST`: abort work locally (no outbox write), do not emit `progression:updated` |
| Success (after TX-B commit) | none beyond `fence`    | `status = 'PROCESSED'`, `processedAt = now`, clear lease fields, mark latest `attempts[]` `SUCCEEDED`                                                                         | `LEASE_LOST`: abort, emit no notification                                             |
| Retryable failure           | none beyond `fence`    | `status = 'PENDING'`, clear lease fields, `lastError.classification = 'RETRYABLE'`, `nextAttemptAt = now + backoffWithJitter(attemptCount)`, mark attempt `RETRYABLE_FAILURE` | `LEASE_LOST`: ignore stale error write                                                |
| Permanent failure           | none beyond `fence`    | `status = 'DEAD_LETTER'`, `deadLetteredAt = now`, `deadLetterReason = errorCode`, `lastError.classification = 'PERMANENT'`, mark attempt `PERMANENT_FAILURE`                  | `LEASE_LOST`: ignore stale error write                                                |

**Realistic failure scenario:** Worker A loses its lease and worker B takes over; A's progression transaction then commits and A tries to mark `PROCESSED` and emit `progression:updated`. The fenced update matches 0 documents, so A neither changes outbox state nor sends a premature invalidation signal. Worker B's receipt check returns `ALREADY_PROCESSED` (same `payloadHash`), B fences `PROCESSED`, and exactly one worker emits `progression:updated`.

### 4.5 Permanent vs retryable failure classification

| Class                 | Examples                                                                                                                                                                              | Relay behavior                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Retryable**         | MongoDB `TransientTransactionError`, `WriteConflict`, `UnknownTransactionCommitResult`, socket timeout / primary election, dependency temporarily unavailable                         | Retry with backoff (`1s, 2s, 4s, 8s, 16s, 32s, 60s, 120s` ±20% jitter) until `attemptCount >= maxAttempts`, then `DEAD_LETTER` with `deadLetterReason = 'RETRY_EXHAUSTED'` |
| **Permanent**         | `PAYLOAD_HASH_MISMATCH`, `PAYLOAD_VALIDATION_FAILED` (schema/enum/ID violation), `UNKNOWN_MATCH_OUTCOME`, `CONSUMER_RECEIPT_CONFLICT` (existing receipt with different `payloadHash`) | Immediate `DEAD_LETTER` without consuming the retry budget; emit `outbox_dead_letter_total{reason}` structured alert; zero progression writes                              |
| **Effective success** | Receipt exists with **identical** `payloadHash` (`ALREADY_PROCESSED`)                                                                                                                 | Do not re-apply effects; fence `PROCESSED` if still lease holder; optionally emit `progression:updated` for affected users                                                 |

**Realistic failure scenario A (permanent):** A `rulesVersion` bump introduces an unknown `completionReason` in a malformed payload. Retrying 8 times would delay detection by ~4 minutes and spam alerts; immediate dead-lettering surfaces a concrete `PAYLOAD_VALIDATION_FAILED` reason for the operator while keeping `payload` untouched.

**Realistic failure scenario B (retryable):** MongoDB primary election aborts TX-B with `TransientTransactionError`. Classifying it as retryable releases the lease with jittered backoff so the new primary applies progression once; it is not dead-lettered and XP is not stranded.

### 4.6 Dead-letter handling and total attempt history

- `DEAD_LETTER` preserves `payload`, `payloadHash`, `attempts[]`, `totalAttemptCount`, `replayCount`, and `lastError` for operator inspection.
- `attempts[]` is **append-only** across all replay series. Each entry records `attemptNumber`, `replaySeries`, `leaseToken`, `workerId`, timestamps, `outcome`, and sanitized error details.
- `attemptCount` is reset to `0` **only** by an explicit authenticated operator replay (new `replaySeries = replayCount + 1`); `totalAttemptCount` and `attempts[]` are **never** cleared or reset.
- An append-only `REPLAYED` marker is pushed to `attempts[]` when the operator replay is executed.

**Realistic failure scenario:** An event fails 8 times during a database outage and is dead-lettered, then replayed successfully after recovery. Resetting `attemptCount = 0` and clearing `lastError` would erase all evidence of the original 8 failures. Preserving `attempts[]` and `totalAttemptCount = 9` keeps the full forensic timeline for post-incident review.

### 4.7 Operator replay audit (Roshan-owned)

Collection `outbox_replay_audit` is append-only and written **before** any replay mutation, via an admin-only internal operation (never reachable from client REST or Socket.IO surfaces):

```ts
export interface OutboxReplayAuditRecord {
  _id: string // 24-hex ObjectId
  outboxEventId: string // outbox_events._id
  matchId: string
  action: 'MANUAL_REPLAY' | 'PAYLOAD_INSPECT'
  operatorId: string // 24-hex ObjectId of authenticated admin
  operatorRole: 'admin'
  requestedAt: Date
  reasonCode: string // Required, e.g. "DB_OUTAGE_RECOVERY" | "REPROCESS_AFTER_FIX"
  ticketRef?: string // Optional incident/issue reference
  previousStatus: OutboxStatus
  newStatus: OutboxStatus
  previousAttemptCount: number
  totalAttemptCountBefore: number
  replayCountAfter: number
  payloadHashBefore: string // Proves payload was not altered by replay
  appliedAt: Date | null
}
```

A `MANUAL_REPLAY` may only transition `DEAD_LETTER -> PENDING` with `replayCount += 1`, `attemptCount = 0`, `nextAttemptAt = now`, `leaseToken = null`, `leaseOwner = null`, `leaseExpiresAt = null`, `deadLetteredAt = null`, `deadLetterReason = null`. It **never** edits `payload` or `payloadHash`.

**Realistic failure scenario:** An operator replays a dead-lettered completion during a support ticket to restore missing XP. Without an append-only audit, a later player dispute cannot establish who replayed it, why, or whether the payload changed. The audit record plus immutable `payloadHash` makes the operator action attributable and tamper-evident.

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

Collection `processed_match_completions` is written **inside TX-B** (the same MongoDB transaction as all progression writes), with a mandatory **unique compound index `{ consumer: 1, matchId: 1 }`**:

```ts
export interface ProcessedMatchCompletionReceipt {
  _id: string // 24-hex ObjectId
  consumer: string // e.g. "progression:v1" — allows future independent consumers
  matchId: string // 24-hex ObjectId (idempotency anchor)
  eventId: string // outbox_events._id that was applied
  payloadHash: string // "sha256:<lowercase-hex>" — must match outbox_events.payloadHash
  schemaVersion: '1.0'
  rulesVersion: string
  scoringVersion: string
  status: 'APPLIED'
  affectedUserIds: string[]
  appliedAt: Date
}
```

Handler decision tree inside TX-B:

1. Compute `payloadHash` from canonical serialization of `payload`; if it differs from the passed `outbox_events.payloadHash`, throw `PAYLOAD_HASH_MISMATCH` (permanent).
2. Attempt to insert the receipt for `{ consumer: 'progression:v1', matchId }`:
   - **Insert succeeds:** apply all progression effects and COMMIT TX-B.
   - **Duplicate key `E11000`:** load the existing receipt; if `receipt.payloadHash === payloadHash`, abort TX-B with zero writes and return `ALREADY_PROCESSED`; otherwise throw `CONSUMER_RECEIPT_CONFLICT` (permanent).
3. On any thrown error (including `WriteConflict` / transient transaction errors), ABORT TX-B so receipt and all progression effects roll back together.

`consumer` scopes the uniqueness constraint so adding a future consumer (e.g. analytics) never weakens per-consumer exactly-once guarantees.

**Realistic failure scenario:** Two relay workers concurrently claim the same stale lease for `matchId M` and both invoke TX-B. Both attempt the receipt insert; MongoDB's unique `(consumer, matchId)` index allows only one to commit. The second receives `E11000`, compares hashes, and returns `ALREADY_PROCESSED` without writing XP or badges. Even if outbox state were later reset by a replay, the durable receipt still blocks duplicate progression effects.

---

## 6. Cross-Module Integration Interfaces

### 6.1 Outbox -> Progression (`ProgressionCompletionHandler`)

```ts
export interface ProgressionApplyContext {
  session: ClientSession // Relay-owned MongoDB transaction TX-B session
  payloadHash: string // Immutable outbox_events.payloadHash to validate
  leaseToken: string // Correlation token for relay logs/attempts; never sent to clients
  consumer: string // e.g. "progression:v1"
}

export interface ProgressionApplyResult {
  matchId: string
  eventId: string
  status: 'APPLIED' | 'ALREADY_PROCESSED' | 'INELIGIBLE'
  appliedAt: string // ISO 8601 UTC
  affectedUserIds: string[] // Users eligible to receive optional `progression:updated` invalidation
}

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
}
```

- **Explicit transaction boundary (TX-B):** The relay starts a MongoDB transaction with `startSession()` / `startTransaction()`, passes `context.session` into Prashik's handler, and commits **only** after the handler returns `APPLIED`, `ALREADY_PROCESSED`, or `INELIGIBLE`. Prashik passes the same `session` to every write in `processed_match_completions`, `xp_transactions`, `progression_profiles`, `user_badges`, and `weekly_leaderboards`. Roshan writes **only** `outbox_events` (in a separate fenced update after TX-B commits), preserving strict zero cross-owner collection writes. Retry `TransientTransactionError` and `UnknownTransactionCommitResult` at the transaction boundary per MongoDB driver guidance.
- Calling `applyMatchCompletion` multiple times with the same `matchId` / `eventId` and `payloadHash` must return `'ALREADY_PROCESSED'` via the durable receipt without mutating XP, badges, streaks, or leaderboards.
- **Realistic failure scenario:** The API process crashes after inserting two `xp_transactions` rows but before updating `weekly_leaderboards`. Because receipt and all progression writes share TX-B, MongoDB aborts the entire transaction; outbox remains `PROCESSING` until its lease expires, and the next claim re-executes TX-B cleanly. No player ever sees XP without a corresponding leaderboard update. Prashik owns exact TX-B implementation and eligibility rules (#4/#11).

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

| Data item                                       | Source of truth                                                       | Written by | Consumed via                                                      |
| ----------------------------------------------- | --------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------- |
| Per-question correctness & official match score | `matches` (Roshan)                                                    | Roshan     | Socket.IO events (`#3`), `MatchCompletedEvent` (`#4`)             |
| Winner / draw / forfeit / abandon / `NO_RESULT` | `matches` (Roshan)                                                    | Roshan     | Socket.IO `match:completed`, `MatchHistoryReader`, `#4` outbox    |
| Durable completion delivery state               | `outbox_events` (Roshan)                                              | Roshan     | Outbox relay & ops monitoring                                     |
| Operator replay audit                           | `outbox_replay_audit` (Roshan, append-only)                           | Roshan     | Incident review, admin ops, compliance                            |
| Durable progression completion receipt          | `processed_match_completions` (Prashik, unique `(consumer, matchId)`) | Prashik    | TX-B idempotency anchor, duplicate/replay detection               |
| Match history list (`EP-USER-04`)               | `matches` (Roshan) + enrichment (Prashik)                             | Read-only  | `MatchHistoryReader` + `categories` + `users` + `xp_transactions` |
| XP ledger, levels, ranks, streaks               | `xp_transactions`, `progression_profiles` (Prashik)                   | Prashik    | REST `EP-PROG-01`, `EP-PROG-04`                                   |
| Badges & achievements                           | `badges`, `user_badges` (Prashik)                                     | Prashik    | REST `EP-PROG-02`, `EP-PROG-03`                                   |
| Global and weekly leaderboards                  | `weekly_leaderboards` + profiles (Prashik)                            | Prashik    | REST `EP-LB-01`, `EP-LB-02`                                       |
| Socket.IO completion/invalidation notifications | `realtime` gateway (Roshan)                                           | Roshan     | Socket.IO `/gameplay` (`match:completed`, `progression:updated`)  |

---

## 9. Edge Cases

- **Draw / 0-0 / zero-answer player:** Official result persisted cleanly (`winnerUserId: null`); Prashik applies eligibility rules (e.g. minimum participation threshold if any).
- **Forfeit / abandon / double disconnect (`NO_RESULT`):** Mapped via [Section 3.3](#33-alignment-with-rest-v01-matchhistoryoutcome-2); XP eligibility owned solely by Prashik.
- **Crash after DB commit, before relay runs:** Boot recovery picks up `PENDING` outbox row; players still receive XP exactly once.
- **Crash mid-processing in Prashik's service:** TX-B aborts (receipt + progression writes roll back together); stale `PROCESSING` lease expires (`30 s`); another claim mints a fresh `leaseToken` and retries safely via the `(consumer, matchId)` receipt, `xpIdempotencyKey`, and `user_badges` unique index.
- **Stale worker wakes after lease takeover:** Fenced success/failure/renewal updates match 0 docs (`LEASE_LOST`); stale worker emits no `progression:updated` and cannot mark `PROCESSED`.
- **Payload edited or canonicalization drifts:** `payloadHash` comparison raises `PAYLOAD_HASH_MISMATCH` (permanent) and dead-letters with zero progression writes; `payload` and `payloadHash` remain immutable for audit.
- **Duplicate `match:completed` emission or manual DLQ replay:** Frontend deduplicates by `matchId`; Prashik returns `'ALREADY_PROCESSED'` from `processed_match_completions`; replay is recorded in append-only `outbox_replay_audit`, and `totalAttemptCount` / `attempts[]` survive.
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
  - Fresh `leaseToken` generation per claim and fenced predicate construction for success/failure/renewal.
  - Stable streak reward `xpIdempotencyKey` across changing `streakCount` values.
  - Prashik's `applyMatchCompletion` idempotency and eligibility rules (win/loss/draw/forfeit/abandon/no-result, badge thresholds, streak updates).
- **Integration tests (MongoDB replica set):**
  - TX-A rollback test: simulated failure inserting `outbox_events` rolls back finalized match status (and vice versa).
  - TX-B rollback test: crash/failure after XP insert but before leaderboard update aborts receipt and all progression writes; outbox stays `PROCESSING` until lease expiry and retries cleanly.
  - Receipt uniqueness test: two concurrent claims for the same `(consumer, matchId)` produce exactly one `APPLIED` and one `ALREADY_PROCESSED`, with one set of XP/badge/streak/leaderboard effects.
  - Payload hash mismatch test: edited `payload` or altered `payloadHash` dead-letters immediately as `PAYLOAD_HASH_MISMATCH` with zero progression writes.
  - Fencing / lease-takeover test: expired lease reclaimed by worker B with a new `leaseToken`; worker A's late success, failure, and renewal updates match 0 docs and emit no `progression:updated`.
  - Crash/lease-recovery test: row stuck in `PROCESSING` with expired `leaseExpiresAt` is reclaimed and processed once.
  - Dead-letter + operator replay test: retryable exhaustion preserves `attempts[]` and `totalAttemptCount`, replay writes `outbox_replay_audit`, resets only `attemptCount`, and succeeds idempotently without altering `payload`/`payloadHash`.
  - Two-user end-to-end match test: complete match -> `match:completed` -> outbox -> progression -> REST `EP-PROG-01`, `EP-USER-04`, `EP-LB-02` reflect expected values once.
- **Security tests:**
  - Confirm no client-supplied endpoint or socket event can invoke `applyMatchCompletion` or `MANUAL_REPLAY` directly (admin-only internal path, audit required).
  - Confirm no tokens/secrets/PII appear in `outbox_events.payload`, `attempts[].errorMessage`, `outbox_replay_audit`, or sanitized `lastError`.

---

## 11. Open Decisions Requiring Team Confirmation

| Decision                                                  | Proposed Default                                                                             | Owners to Confirm          |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------- |
| MongoDB replica-set transactions (dev/CI/prod)            | Enabled for atomic `matches` + `outbox_events` write                                         | Prashik (#10), Roshan      |
| `NO_RESULT` in REST `MatchHistoryOutcome` (#2)            | Add `'no_result'` (or omit from history with Shravan OK)                                     | Prashik (#2), Shravan      |
| `XpSource` values for forfeit / abandon / no-result       | Owned exclusively by Prashik                                                                 | Prashik (#2 / #4)          |
| Weekly leaderboard week boundary timestamp                | `completedAt` (UTC ISO week)                                                                 | Prashik (#4)               |
| `progression:updated` Socket.IO event vs poll-only        | Emit lightweight invalidation signal + REST fallback                                         | Shravan, Roshan, Prashik   |
| Outbox retry backoff, `maxAttempts` (`8`), lease (`30 s`) | Defaults in Section 4; tune under staging load                                               | Roshan, Prashik            |
| `ProgressionCompletionHandler` internal atomicity         | Explicit TX-B (`session` passed by relay) covering receipt + all progression writes          | Prashik (#4 / #11)         |
| `processed_match_completions` consumer naming & indexes   | `consumer: "progression:v1"`, unique `(consumer, matchId)`                                   | Prashik (#4 / #10), Roshan |
| Canonical serialization helper in `packages/contracts`    | RFC 8785 / JCS-style key sort, UTC ms normalization, SHA-256 hex                             | Roshan, Prashik, Shravan   |
| Stable streak reward `streakRuleId` & `xpIdempotencyKey`  | `match:<matchId>:streak:<streakRuleId>` (never live `streakCount`)                           | Prashik (#2 / #4)          |
| Permanent vs retryable error taxonomy                     | Section 4.5 table; `TransientTransactionError` retried, hash/validation errors immediate DLQ | Roshan, Prashik            |
| Operator replay audit retention & alert routing           | Append-only `outbox_replay_audit`, admin identity + reason required                          | Roshan, Shravan (ops)      |
| Minimum participation rules (0-0 / zero answers)          | Defined by Prashik                                                                           | Prashik (#4)               |

---

## 12. Sign-off

| Role                           | Name                             | Decision | Date | Version |
| ------------------------------ | -------------------------------- | -------- | ---- | ------- |
| Match/results owner (lead)     | Roshan (@roshanthorat2208-hash)  | Pending  | -    | -       |
| Progression/leaderboards owner | Prashik (@prashikahire7-byte)    | Pending  | -    | -       |
| Frontend/integration reviewer  | Shravan (@jayeshjadhav5672-spec) | Pending  | -    | -       |

Approval happens through the reviewed PR that closes [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4) **after** [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2) and [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3) are approved. Implementation of progression handoff and E2E result-to-progression tasks remains blocked until sign-off is complete.
