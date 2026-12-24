# Socket.IO Gameplay Contract - v0.1 (Proposed Draft)

- Contract version: **v0.1-draft** (not yet approved)
- Status: **DRAFT - NOT APPROVED. Do not implement production integration until sign-off is complete.**
- Owner: Roshan (@roshanthorat2208-hash)
- Frontend reviewer: Shravan (@jayeshjadhav5672-spec)
- Auth/progression integration reviewer: Prashik (@prashikahire7-byte)
- Tracking issue: [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3)
- Related contracts: [REST API Contract (#2)](rest-contracts.md) | [Match Completion & Progression Integration (#4)](match-completion-integration.md) | [ADR-0002](../architecture/adr/0002-authoritative-match-state.md)
- Last updated: 2026-12-24

> **Do not implement production frontend or backend integration against this draft yet.** This document proposes the concrete v0.1 Socket.IO gameplay specification for team review in issue [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3). Unresolved decisions that depend on Prashik ([#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2), [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4), [#10](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/10)) or product alignment with Shravan are explicitly marked **Open** in [Section 11](#11-open-decisions-requiring-team-confirmation).

## Changelog

| Version    | Date       | Author | Summary                                                                                              |
| ---------- | ---------- | ------ | ---------------------------------------------------------------------------------------------------- |
| v0.1-draft | 2026-12-24 | Roshan | Initial proposed Socket.IO gameplay contract covering RT-01 through RT-14 and Section 3 open topics. |
| v0.1-draft | 2026-12-24 | Roshan | Cross-referenced Prashik's draft REST API v0.1 (`feature/2-rest-api-contract-v0-1`, `4b2e1bb`): `AuthSessionValidator`, JWT claims (`sub`/`sid`/`jti`/`typ`/`iss`/`aud`), zero-PII tokens, session-revocation disconnect hook, and `MatchHistoryReader`. |

---

## 1. Connection, Transport, and Versioning

| Topic                  | Proposed v0.1 Specification                                                                                                                   | Status             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Base URL               | Same HTTP server origin as `apps/api` (configured via `VITE_SOCKET_URL` in `apps/web` and `CORS_ORIGIN` in `apps/api`)                        | Proposed (#10)     |
| Engine.IO path         | `/socket.io` (default Socket.IO path; confirm with reverse proxy / deployment config in #10)                                                  | Proposed (#10)     |
| Namespace              | `/gameplay`                                                                                                                                   | Proposed           |
| Contract version       | `'0.1'` sent by client in handshake `auth.contractVersion` (advisory) and echoed by server in `session:ready`                                 | Proposed           |
| Versioning policy      | Additive, backward-compatible fields may ship in `0.x`. Breaking changes require a new versioned namespace (e.g. `/gameplay-v2`) and migration | Proposed           |
| Transports             | `['websocket', 'polling']` (WebSocket preferred with HTTP long-polling fallback; sticky sessions required if scaled beyond one node)          | Proposed           |
| Heartbeat / timeouts   | Socket.IO defaults as starting baseline (`pingInterval: 25000`, `pingTimeout: 20000`); tune with staging latency measurements                 | Proposed           |
| Client ack timeout     | `5000 ms` recommended on client emits; timeouts trigger safe retry (with same idempotency key) or `match:sync`                                | Proposed           |
| Serialization          | JSON payloads only; no binary payloads required in v0.1                                                                                       | Proposed           |
| Timestamps & IDs       | All timestamps are ISO 8601 UTC strings (e.g. `2026-12-24T10:15:00.000Z`); all IDs are opaque non-empty strings                               | Proposed (#2 / #3) |
| Event naming           | Lowercase `<domain>:<action>` (e.g. `queue:join`, `question:presented`, `match:completed`)                                                    | Proposed           |
| Shared contract types  | Source of truth here; mirror into `packages/contracts` after #2, #3, and #4 are approved                                                      | Planned            |

### Proposed backend module boundaries (confirm in #10)

In response to Shravan's handoff note on [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3), Roshan confirms the proposed module paths from [ownership.md](../architecture/ownership.md):

- `apps/api/src/modules/matchmaking/` — queue state, eligibility checks, two-player pairing.
- `apps/api/src/modules/matches/` — match records, lifecycle transitions, persisted official results, snapshot builder.
- `apps/api/src/modules/game-engine/` — question sequencing, server-authoritative timers, answer validation, official scoring, winner/draw resolution.
- `apps/api/src/realtime/` — Socket.IO gateway attached to `apps/api`'s HTTP server factory, handshake auth adapter, rooms, acknowledgements, rate limits, presence/reconnect wiring.

These paths remain proposed until Prashik and Roshan finalize the scaffold layout in [#10](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/10).

---

## 2. Authentication Handshake and Session Lifecycle

### 2.1 Handshake payload (`socket.handshake.auth`)

Clients **must** supply credentials via Socket.IO's `auth` object — **never** in URL query parameters (query strings leak into proxy and server access logs).

```ts
// Client connection options (conceptual)
const socket = io(`${SOCKET_URL}/gameplay`, {
  path: '/socket.io',
  transports: ['websocket', 'polling'],
  auth: {
    token: accessToken, // JWT issued by Prashik's auth module (#2)
    contractVersion: '0.1',
  },
})
```

### 2.2 Server-side verification rules

1. The gateway delegates JWT and session verification to Prashik's shared `AuthSessionValidator` helper (`apps/api/src/modules/auth/` — no duplicated JWT logic in `realtime/`).
2. Aligned with Prashik's draft REST API contract v0.1 (`feature/2-rest-api-contract-v0-1`, commit `4b2e1bb`, **not yet approved**):
   - Access JWT uses pinned `HS256` with `iss: 'skillduels-api'`, `aud: 'skillduels-clients'`, `typ: 'access'`, `sub` (24-hex ObjectId = canonical `userId`), `sid` (UUIDv4 session ID), `jti` (UUIDv4), `role` (`'player' | 'admin'`), and 15-minute TTL (`exp`). Refresh cookies (`sd_rt`) are **never** sent to Socket.IO.
   - `AuthSessionValidator` validates the signature, `iss`/`aud`/`exp` (max 5s clock tolerance), `typ === 'access'`, active non-revoked `auth_sessions` record for `sid`, and `users.status === 'active'`.
   - Because the access JWT carries **zero PII**, `displayName` and `avatarUrl` are loaded via Prashik's user/profile read boundary after verification rather than read from JWT claims.
3. Missing, malformed, expired, revoked, suspended, or disabled-account credentials are rejected in connection middleware via `next(err)` before any event listeners attach.
4. On success, the gateway stores the verified identity on `socket.data.user` (`{ userId, sessionId, role, accountStatus, displayName, avatarUrl? }`). All subsequent event handlers derive actor identity strictly from `socket.data.user.userId` and **never** from client-supplied `userId` fields.
5. On REST `logout` or `logout-all`, Prashik's auth module invokes a Socket.IO disconnect hook (exact in-process interface confirmed in #10/#11) to disconnect active sockets bound to the revoked `sid`. On client logout, the client also calls `socket.disconnect()`.

> **Open dependency on Prashik (#2):** Both contracts are currently drafts (`feature/2-rest-api-contract-v0-1` and `docs/3-socketio-gameplay-contract-v0-1`). Confirm exact `AuthSessionValidator` TypeScript signature, session-revocation disconnect hook contract, error code alignment (`TOKEN_EXPIRED` vs `AUTH_TOKEN_EXPIRED`, `ACCOUNT_SUSPENDED`, `ACCOUNT_DISABLED`), and mid-match token-expiry behavior during joint PR review.

### 2.3 Connection error shape (`connect_error`)

When handshake authentication or version negotiation fails, Socket.IO fires `connect_error` with `err.message` set to the machine-readable code and `err.data` matching:

```json
{
  "code": "AUTH_TOKEN_EXPIRED",
  "message": "Your session has expired. Please sign in again.",
  "retryable": false,
  "requestId": "req_01JEXAMPLE0000000000000000"
}
```

### 2.4 Mid-connection token expiry (Open Decision)

- **Proposed default:** Re-verify JWT expiry at handshake and on `match:join` / `queue:join`. If an access token expires while a player is actively inside a live match, do not kick the player mid-question; require a fresh token on the next reconnect (or an optional `auth:refresh` event if Prashik adopts short-lived access tokens with refresh rotation in #2).
- **Decision owners:** Prashik + Shravan + Roshan (see [Section 11](#11-open-decisions-requiring-team-confirmation)).

### 2.5 Duplicate tabs / multiple connections

- **Proposed default (single active session per player per match):** When a user authenticates a second socket while an earlier socket is connected:
  - The server emits `session:replaced` (`{ reason: 'NEW_CONNECTION', replacedAt }`) to the older socket and removes it from matchmaking/match rooms before disconnecting it.
  - The newer socket becomes the active connection and receives `session:ready` (including `activeMatchId` if a match is running), allowing immediate resync via `match:join` or `match:sync`.
- **Decision owners:** Shravan + Roshan (see [Section 11](#11-open-decisions-requiring-team-confirmation)).

---

## 3. Acknowledgement and Error Model

### 3.1 Standard acknowledgement envelope

Every client-to-server operation uses a Socket.IO acknowledgement callback returning a discriminated union aligned with the candidate REST error shape in [docs/api/README.md](README.md#4-candidate-error-envelope-not-approved):

```ts
type SocketAck<TData> =
  | { ok: true; data: TData; serverTime: string }
  | { ok: false; error: SocketError; serverTime: string }

interface SocketError {
  code: SocketErrorCode
  message: string
  details?: Array<{ field: string; message: string }>
  retryable: boolean
  matchId?: string
  questionId?: string
  requestId?: string
}
```

Asynchronous or out-of-band errors (not tied to a direct emit ack) are sent via the `server:error` event using the same `SocketError` shape.

### 3.2 Error codes

| Code                       | Scope         | Retryable | Meaning                                                                   |
| -------------------------- | ------------- | --------- | ------------------------------------------------------------------------- |
| `AUTH_REQUIRED`            | Handshake     | No        | No token was provided in `socket.handshake.auth.token`                    |
| `AUTH_TOKEN_INVALID`       | Handshake     | No        | Token signature, structure, or claims are invalid                         |
| `AUTH_TOKEN_EXPIRED`       | Handshake/Ack | No        | Token is expired; client should refresh/re-authenticate (reconcile name with #2 `TOKEN_EXPIRED`) |
| `ACCOUNT_SUSPENDED`        | Handshake     | No        | Account is suspended (aligned with #2 draft)                              |
| `AUTH_ACCOUNT_DISABLED`    | Handshake     | No        | Account is disabled (reconcile name with #2 `ACCOUNT_DISABLED`)           |
| `CONTRACT_VERSION_MISMATCH`| Handshake     | No        | Client requested an unsupported contract version                          |
| `VALIDATION_ERROR`         | Ack           | No        | Payload failed schema validation (`details` lists invalid fields)         |
| `RATE_LIMITED`             | Ack / Event   | Yes       | Too many requests/events in window                                        |
| `CATEGORY_NOT_FOUND`       | Ack           | No        | Requested category does not exist or is inactive                          |
| `ALREADY_IN_QUEUE`         | Ack           | No        | Player is already queued for a different category                         |
| `ALREADY_IN_MATCH`         | Ack           | No        | Player cannot queue while assigned to an active match                     |
| `NOT_IN_QUEUE`             | Ack           | No        | Optional status error if strict cancel is chosen (default is idempotent)  |
| `MATCH_NOT_FOUND`          | Ack           | No        | Match ID does not exist or expired from lookup window                     |
| `MATCH_ACCESS_DENIED`      | Ack           | No        | Authenticated user is not a participant in the specified match            |
| `MATCH_NOT_ACTIVE`         | Ack           | No        | Action requires an active match (e.g. answering after completion)         |
| `QUESTION_NOT_ACTIVE`      | Ack           | No        | Submitted `questionId` / `questionIndex` is not the active question       |
| `ANSWER_LATE`              | Ack           | No        | Server received answer after `deadlineAt` (+ server buffer, if enabled)   |
| `ALREADY_ANSWERED`         | Ack           | No        | Player already submitted a *different* option for this question           |
| `INVALID_OPTION`           | Ack           | No        | `selectedOptionId` does not belong to the active question                 |
| `INTERNAL_ERROR`           | Ack / Event   | Yes       | Unexpected server failure; stack traces and internals are never exposed   |

---

## 4. Event Catalogue

Clients **never** emit raw Socket.IO room join/leave events. All room membership is managed server-side through high-level operations (`match:join`, `match:leave`, disconnect handling).

### 4.1 Client -> Server events

| Event           | Purpose                                     | Idempotent? | Ack Data (on `ok: true`)                                                          | Primary Errors                                                                      |
| --------------- | ------------------------------------------- | ----------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `queue:join`    | Join matchmaking queue for a category       | Yes         | `{ queueEntryId, categoryId, status: 'QUEUED', joinedAt, estimatedWaitMs? }`      | `VALIDATION_ERROR`, `CATEGORY_NOT_FOUND`, `ALREADY_IN_QUEUE`, `ALREADY_IN_MATCH`    |
| `queue:cancel`  | Cancel active matchmaking queue entry       | Yes         | `{ status: 'CANCELLED' \| 'NOT_QUEUED', cancelledAt }`                            | `VALIDATION_ERROR`, `ALREADY_IN_MATCH`, `RATE_LIMITED`                              |
| `queue:status`  | Fetch current queue / active-match status   | Yes         | `{ status: 'IDLE' \| 'QUEUED' \| 'MATCHED', categoryId?, matchId?, queuedAt? }`   | `RATE_LIMITED`, `INTERNAL_ERROR`                                                    |
| `match:join`    | Subscribe socket to assigned match + snapshot | Yes       | `{ snapshot: MatchSnapshot }`                                                     | `VALIDATION_ERROR`, `MATCH_NOT_FOUND`, `MATCH_ACCESS_DENIED`, `RATE_LIMITED`        |
| `match:sync`    | Request full authoritative snapshot resync  | Yes         | `{ snapshot: MatchSnapshot }`                                                     | `VALIDATION_ERROR`, `MATCH_NOT_FOUND`, `MATCH_ACCESS_DENIED`, `RATE_LIMITED`        |
| `answer:submit` | Submit answer to active question            | Yes (keyed) | `{ matchId, questionId, accepted: true, duplicate, submittedAt, status }`         | `VALIDATION_ERROR`, `MATCH_NOT_FOUND`, `MATCH_ACCESS_DENIED`, `MATCH_NOT_ACTIVE`, `QUESTION_NOT_ACTIVE`, `ANSWER_LATE`, `ALREADY_ANSWERED`, `INVALID_OPTION` |
| `match:leave`   | Intentionally abandon/forfeit active match  | Yes         | `{ matchId, status: 'FORFEITED' \| 'ABANDONED' \| 'ALREADY_COMPLETED', leftAt }`  | `VALIDATION_ERROR`, `MATCH_NOT_FOUND`, `MATCH_ACCESS_DENIED`                        |

### 4.2 Server -> Client events

| Event                | Trigger                                            | Audience             | Contains `matchVersion` / `sequence`? |
| -------------------- | -------------------------------------------------- | -------------------- | ------------------------------------- |
| `session:ready`      | Successful authenticated handshake                 | Connecting socket    | No (session-scoped)                   |
| `session:replaced`   | Newer tab/socket superseded older connection       | Older socket         | No (session-scoped)                   |
| `queue:updated`      | Queue joined, cancelled, matched, or timed out     | Queued user          | No (queue-scoped)                     |
| `match:found`        | Two eligible players paired into a new match       | Both participants    | Yes (`matchVersion: 1`, `sequence: 1`) |
| `match:started`      | Pre-match countdown finished; match goes live      | Both participants    | Yes                                   |
| `match:snapshot`     | Authoritative full snapshot pushed on start/resume | Target participant   | Yes                                   |
| `question:presented` | New question begins (**no correct answer**)        | Both participants    | Yes                                   |
| `opponent:answered`  | Opponent submitted an answer (**no chosen option**) | Other participant   | Yes                                   |
| `question:resolved`  | Both players answered OR server deadline expired   | Both participants    | Yes                                   |
| `score:updated`      | Official score changed after question resolution   | Both participants    | Yes                                   |
| `presence:updated`   | Player connected, disconnected, or reconnected     | Both participants    | Yes                                   |
| `match:completed`    | Official match result finalized and persisted      | Both participants    | Yes                                   |
| `progression:updated`| *RESERVED - Pending [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4)* | Target participant | TBD in #4                        |
| `server:error`       | Out-of-band / non-ack error                        | Target socket        | Optional (`matchId` if applicable)    |

---

## 5. Payload Schemas and Realistic Examples

### 5.1 `session:ready` (Server -> Client)

```json
{
  "contractVersion": "0.1",
  "userId": "usr_01JPLAYER_A",
  "displayName": "Aarav",
  "serverTime": "2026-12-24T10:15:00.000Z",
  "queueStatus": "IDLE",
  "activeMatchId": null
}
```

### 5.2 Matchmaking: `queue:join` (Client -> Server)

```json
{
  "categoryId": "cat_javascript",
  "idempotencyKey": "q_9f8e7d6c-5b4a-3210-9876-543210abcdef"
}
```

Ack (`ok: true`):

```json
{
  "ok": true,
  "serverTime": "2026-12-24T10:15:01.120Z",
  "data": {
    "queueEntryId": "qe_01JQUEUE0001",
    "categoryId": "cat_javascript",
    "status": "QUEUED",
    "joinedAt": "2026-12-24T10:15:01.100Z",
    "estimatedWaitMs": 8000
  }
}
```

Duplicate `queue:join` with the **same** `categoryId` returns `ok: true` with the existing `queueEntryId` and `joinedAt`. Joining a **different** category while queued returns `ok: false` with `ALREADY_IN_QUEUE`.

`queue:cancel` request: `{ "idempotencyKey": "qc_1234" }` (optional key).
`queue:cancel` ack returns `status: 'CANCELLED'` or `'NOT_QUEUED'` (safe to retry).

### 5.3 `match:found` (Server -> Client)

```json
{
  "matchId": "mat_01JMATCH0001",
  "category": {
    "id": "cat_javascript",
    "name": "JavaScript",
    "iconKey": "js"
  },
  "status": "MATCH_FOUND",
  "questionCount": 5,
  "participants": [
    {
      "userId": "usr_01JPLAYER_A",
      "displayName": "Aarav",
      "avatarUrl": null,
      "connectionState": "CONNECTED"
    },
    {
      "userId": "usr_01JPLAYER_B",
      "displayName": "Diya",
      "avatarUrl": null,
      "connectionState": "CONNECTED"
    }
  ],
  "startsAt": "2026-12-24T10:15:06.000Z",
  "matchVersion": 1,
  "sequence": 1,
  "serverTime": "2026-12-24T10:15:03.000Z"
}
```

> **Note:** Both players receive `match:found` and then call `match:join` (or receive `match:started` with initial state) to ensure both sockets are subscribed to the match room before Question 1 starts.

### 5.4 Authoritative `MatchSnapshot` (returned by `match:join`, `match:sync`, and `match:snapshot`)

```ts
type MatchPhase =
  | 'MATCH_FOUND'
  | 'COUNTDOWN'
  | 'QUESTION_ACTIVE'
  | 'QUESTION_RESOLVED'
  | 'COMPLETED'
  | 'FORFEITED'
  | 'ABANDONED'
  | 'NO_RESULT'

type ConnectionState = 'CONNECTED' | 'DISCONNECTED' | 'RECONNECTED'

interface MatchSnapshot {
  contractVersion: '0.1'
  matchId: string
  matchVersion: number
  sequence: number
  serverTime: string
  category: { id: string; name: string; iconKey?: string }
  phase: MatchPhase
  questionCount: number
  participants: Array<{
    userId: string
    displayName: string
    avatarUrl: string | null
    score: number
    correctCount: number
    answeredCount: number
    connectionState: ConnectionState
    graceDeadlineAt: string | null
    outcome: 'WIN' | 'LOSS' | 'DRAW' | 'FORFEITED' | 'NO_RESULT' | null
  }>
  currentQuestion: null | {
    questionId: string
    questionIndex: number // 1-based
    prompt: string
    options: Array<{ id: string; label: string }>
    startedAt: string
    deadlineAt: string
    durationMs: number
    mySubmission: {
      submitted: boolean
      selectedOptionId: string | null
      submittedAt: string | null
      status: 'PENDING' | 'RECORDED' | 'EXPIRED' | null
    }
    opponentAnswered: boolean
    resolution: null | QuestionResolution
  }
  completedResult: null | MatchCompletedPayload
  timestamps: {
    createdAt: string
    startedAt: string | null
    completedAt: string | null
    updatedAt: string
  }
}
```

Every `MatchSnapshot` is strictly **self-contained**: on join, resume, or reconnect, the client replaces its entire local match state with `snapshot` rather than patching missed events.

### 5.5 `question:presented` (Server -> Client)

**Invariant:** `correctOptionId` and `explanation` are **never** included in `question:presented` or in `currentQuestion` while `phase === 'QUESTION_ACTIVE'`.

```json
{
  "matchId": "mat_01JMATCH0001",
  "questionId": "q_01JQ001",
  "questionIndex": 1,
  "totalQuestions": 5,
  "prompt": "Which HTTP status code represents a successful resource creation?",
  "options": [
    { "id": "opt_a", "label": "200 OK" },
    { "id": "opt_b", "label": "201 Created" },
    { "id": "opt_c", "label": "204 No Content" },
    { "id": "opt_d", "label": "409 Conflict" }
  ],
  "startedAt": "2026-12-24T10:15:06.000Z",
  "deadlineAt": "2026-12-24T10:15:21.000Z",
  "durationMs": 15000,
  "matchVersion": 2,
  "sequence": 3,
  "serverTime": "2026-12-24T10:15:06.005Z"
}
```

> **Option shuffling (Open Decision Q7):** Proposed default is **shared option order** from Prashik's question record (or deterministic shuffle per match using match seed) so snapshots and logs stay deterministic. Confirm in review whether per-player shuffling is desired.

### 5.6 `answer:submit` (Client -> Server)

```json
{
  "matchId": "mat_01JMATCH0001",
  "questionId": "q_01JQ001",
  "questionIndex": 1,
  "selectedOptionId": "opt_b",
  "clientRequestId": "ans_550e8400-e29b-41d4-a716-446655440000"
}
```

First valid submission ack (`ok: true`):

```json
{
  "ok": true,
  "serverTime": "2026-12-24T10:15:10.450Z",
  "data": {
    "matchId": "mat_01JMATCH0001",
    "questionId": "q_01JQ001",
    "accepted": true,
    "duplicate": false,
    "submittedAt": "2026-12-24T10:15:10.440Z",
    "status": "RECORDED"
  }
}
```

Retry with the **same** `clientRequestId` (or same `selectedOptionId` for the same player/question):

```json
{
  "ok": true,
  "serverTime": "2026-12-24T10:15:11.010Z",
  "data": {
    "matchId": "mat_01JMATCH0001",
    "questionId": "q_01JQ001",
    "accepted": true,
    "duplicate": true,
    "submittedAt": "2026-12-24T10:15:10.440Z",
    "status": "ALREADY_ANSWERED"
  }
}
```

Submission of a **different** `selectedOptionId` after an answer is already recorded returns `ok: false` with `code: "ALREADY_ANSWERED"` and `retryable: false`.

> **Correctness reveal policy (Proposed):** Neither `answer:submit` ack nor `opponent:answered` reveals `isCorrect` or `correctOptionId` while the question is still open. Official correctness, points awarded, and explanations are revealed together in `question:resolved`.

### 5.7 `opponent:answered` (Server -> Client)

```json
{
  "matchId": "mat_01JMATCH0001",
  "questionId": "q_01JQ001",
  "questionIndex": 1,
  "opponentUserId": "usr_01JPLAYER_A",
  "answeredAt": "2026-12-24T10:15:10.440Z",
  "matchVersion": 3,
  "sequence": 4
}
```

### 5.8 `question:resolved` (Server -> Client)

Handles both early completion (`ALL_ANSWERED`) and timer expiry (`TIMEOUT`). Clients use `reason: "TIMEOUT"` to display the expired-question state distinctly.

```json
{
  "matchId": "mat_01JMATCH0001",
  "questionId": "q_01JQ001",
  "questionIndex": 1,
  "reason": "TIMEOUT",
  "correctOptionId": "opt_b",
  "explanation": "201 Created indicates the request succeeded and created a new resource.",
  "results": [
    {
      "userId": "usr_01JPLAYER_A",
      "answered": true,
      "selectedOptionId": "opt_b",
      "isCorrect": true,
      "responseTimeMs": 4440,
      "pointsAwarded": 150,
      "newScore": 150
    },
    {
      "userId": "usr_01JPLAYER_B",
      "answered": false,
      "selectedOptionId": null,
      "isCorrect": false,
      "responseTimeMs": null,
      "pointsAwarded": 0,
      "newScore": 0
    }
  ],
  "nextQuestionAt": "2026-12-24T10:15:24.000Z",
  "matchVersion": 4,
  "sequence": 5,
  "serverTime": "2026-12-24T10:15:21.020Z"
}
```

> **Scoring formula note:** Exact points/speed-bonus values in `pointsAwarded` are calculated solely by Roshan's game engine and documented under `rulesVersion` (currently proposed `'v0.1'`). Clients never recalculate points.

### 5.9 `score:updated` (Server -> Client)

```json
{
  "matchId": "mat_01JMATCH0001",
  "scores": [
    { "userId": "usr_01JPLAYER_A", "score": 150, "correctCount": 1, "answeredCount": 1 },
    { "userId": "usr_01JPLAYER_B", "score": 0, "correctCount": 0, "answeredCount": 0 }
  ],
  "matchVersion": 4,
  "sequence": 6,
  "updatedAt": "2026-12-24T10:15:21.020Z"
}
```

### 5.10 `presence:updated` (Server -> Client)

```json
{
  "matchId": "mat_01JMATCH0001",
  "userId": "usr_01JPLAYER_B",
  "state": "DISCONNECTED",
  "graceDeadlineAt": "2026-12-24T10:15:52.000Z",
  "reason": "TRANSPORT_CLOSE",
  "matchVersion": 5,
  "sequence": 7,
  "serverTime": "2026-12-24T10:15:22.000Z"
}
```

### 5.11 `match:completed` (Server -> Client)

Aligned with the candidate completion fields in [match-completion-integration.md (#4)](match-completion-integration.md#4-draft-canonical-completion-payload-not-final). **Final progression fields and refresh mechanism remain pending [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4).**

```json
{
  "matchId": "mat_01JMATCH0001",
  "categoryId": "cat_javascript",
  "status": "COMPLETED",
  "outcome": "WIN",
  "winnerUserId": "usr_01JPLAYER_A",
  "endReason": "ALL_QUESTIONS_COMPLETED",
  "questionCount": 5,
  "participants": [
    {
      "userId": "usr_01JPLAYER_A",
      "displayName": "Aarav",
      "score": 680,
      "correctCount": 4,
      "answeredCount": 5,
      "outcome": "WIN"
    },
    {
      "userId": "usr_01JPLAYER_B",
      "displayName": "Diya",
      "score": 410,
      "correctCount": 3,
      "answeredCount": 4,
      "outcome": "LOSS"
    }
  ],
  "rulesVersion": "v0.1",
  "completedAt": "2026-12-24T10:16:30.000Z",
  "progressionStatus": "PENDING",
  "progressionRefetchHint": {
    "strategy": "REST_REFETCH_OR_EVENT_TBD_IN_ISSUE_4",
    "recommendedDelayMs": 1000
  },
  "matchVersion": 16,
  "sequence": 24,
  "serverTime": "2026-12-24T10:16:30.015Z"
}
```

- For a draw: `outcome: "DRAW"`, `winnerUserId: null`, both participants have `outcome: "DRAW"`.
- Duplicate `match:completed` events for the same `matchId` must be handled idempotently by the client.
- **No XP, badge, or rank values are calculated by the match engine or client.**

---

## 6. Timing, Ordering, and Reconnection Rules

### 6.1 Server-authoritative timers and client clock offset

- `startedAt`, `deadlineAt`, and `durationMs` are strictly server-generated UTC values.
- The client estimates a display-only clock offset whenever receiving `serverTime`:

  ```ts
  // Display-only offset; never used to validate answers
  const rttMs = clientReceivedAtMs - clientSentAtMs
  const offsetMs = Date.parse(serverTime) - (clientSentAtMs + rttMs / 2)
  const displayRemainingMs = Math.max(0, Date.parse(deadlineAt) - (Date.now() + offsetMs))
  ```

- When `displayRemainingMs` reaches `0`, the UI disables answer buttons, shows an "Awaiting result / Time expired" state, and waits for `question:resolved`.
- Late answers arriving after `deadlineAt` (plus any server-only transport buffer — proposed `0 ms` strict default, or configurable server-side buffer pending team review) are rejected with `ANSWER_LATE`.

### 6.2 Ordering, duplicates, and sequence gaps

1. Every match-scoped server event includes monotonically increasing `matchVersion` (bumped on authoritative state mutations) and `sequence` (bumped on every emitted event for that match).
2. Client handling rule:
   - If `event.matchVersion < state.matchVersion` or `event.sequence <= state.lastSequence`: **ignore** as stale or duplicate.
   - If `event.sequence > state.lastSequence + 1`: emit `match:sync` with `{ matchId, reason: 'sequence_gap' }` and replace local state with the returned `MatchSnapshot`.
3. `match:completed` and `question:resolved` are safe to receive more than once; clients treat them as idempotent transitions by `matchId` / `questionIndex`.

### 6.3 Disconnect grace window and match recovery

| Scenario                                            | Proposed behavior                                                                                                                               | Status   |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Player disconnects mid-match                        | Server emits `presence:updated` (`DISCONNECTED`, `graceDeadlineAt = now + 30000 ms`). Match timer continues running normally.                   | Proposed |
| Player reconnects within grace window (`30 s`)      | Re-auth handshake -> `session:ready` returns `activeMatchId` -> client emits `match:join` -> receives full `MatchSnapshot`; emits `RECONNECTED` | Proposed |
| One player stays disconnected past grace window     | Server finalizes match as `FORFEITED`; connected player receives `WIN` (`endReason: 'OPPONENT_DISCONNECT_TIMEOUT'`). XP rules owned by #4.      | Proposed |
| Both players stay disconnected past grace window    | Server finalizes match as `NO_RESULT` (`winnerUserId: null`). XP rules owned by #4.                                                             | Proposed |
| Player emits `match:leave` intentionally            | Server immediately finalizes match as `FORFEITED` (or `ABANDONED` if still pre-start) without waiting for the 30s grace window.                 | Proposed |
| Player reconnects **after** match already completed | `match:sync` returns persisted `MatchSnapshot` with `phase` set to terminal state and `completedResult` populated.                              | Proposed |
| Server restarts during active match                 | Follow-up hardening item: persist active match deadline state so recovery can reconcile orphaned matches safely.                                | Planned  |

---

## 7. Required Frontend Capability Mapping (RT-01 to RT-14)

| ID    | Capability                          | Mapped v0.1 Contract Element                                                                                               |
| ----- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| RT-01 | Connect and authenticate            | `/gameplay` handshake `auth: { token, contractVersion }`, `connect_error`, `session:ready`, `socket.disconnect()`          |
| RT-02 | Join and cancel matchmaking         | `queue:join`, `queue:cancel`, `queue:status`, `queue:updated`                                                              |
| RT-03 | Match formed / match started        | `match:found`, `match:started`, `match:join`                                                                               |
| RT-04 | Authoritative snapshot / resync     | `MatchSnapshot` via `match:join` ack, `match:sync` ack, `match:snapshot` event                                             |
| RT-05 | Question presented                  | `question:presented` (no correct answer) + `currentQuestion` in `MatchSnapshot`                                            |
| RT-06 | Answer submission & acknowledgement | `answer:submit` with `clientRequestId`, `SocketAck`, `ALREADY_ANSWERED` / `ANSWER_LATE` / `INVALID_OPTION` codes           |
| RT-07 | Question resolution / expiry        | `question:resolved` (`reason: 'ALL_ANSWERED' \| 'TIMEOUT'`) + `currentQuestion.resolution`                                 |
| RT-08 | Score updates                       | `score:updated`, `question:resolved.results[].newScore`, `participants[].score` in `MatchSnapshot`                         |
| RT-09 | Opponent status / progress          | `opponent:answered` (no chosen option), `presence:updated`, `currentQuestion.opponentAnswered`                             |
| RT-10 | Disconnect / reconnect              | `presence:updated` (`graceDeadlineAt`), `session:ready.activeMatchId`, `match:join`/`match:sync` full snapshot resync      |
| RT-11 | Match completion / official result  | `match:completed` (idempotent per `matchId`), `MatchSnapshot.completedResult`                                              |
| RT-12 | Progression refresh trigger         | `match:completed.progressionStatus` + `progressionRefetchHint`; optional `progression:updated` **reserved pending #4**     |
| RT-13 | Server and operation errors         | `connect_error`, `SocketAck` (`ok: false`), `server:error`, `SocketErrorCode` + `retryable` flag                           |
| RT-14 | Leave/abandon match                 | `match:leave` ack + `match:completed` (`FORFEITED` / `ABANDONED` / `NO_RESULT`) distinct from transient `DISCONNECTED`     |

---

## 8. Answers to Section 3 Open Questions

| #  | Question                                          | Proposed v0.1 Answer                                                                                         | Final?           |
| -- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------- |
| 1  | Exact namespace and event catalogue               | `/gameplay` namespace; events and schemas in [Section 4](#4-event-catalogue) and [Section 5](#5-payload-schemas-and-realistic-examples) | Proposed review  |
| 2  | JWT handshake & mid-match expiry                  | `handshake.auth.token` (never query string); active match continues on mid-match expiry, refresh on reconnect | Pending #2       |
| 3  | Identifiers for match, question & answer idempotency | `matchId`, `questionId` + `questionIndex`, and client UUID `clientRequestId` (deduped per `matchId+questionId+userId`) | Proposed review |
| 4  | Sequence/version fields & out-of-order handling   | `matchVersion` + `sequence`; drop stale/duplicate; `match:sync` on sequence gap                              | Proposed review  |
| 5  | Timing fields & clock offset                      | `startedAt`, `deadlineAt`, `durationMs`, `serverTime` (ISO 8601 UTC); client computes display-only offset    | Proposed review  |
| 6  | Lost answer ack & safe resubmission               | Yes — resend with same `clientRequestId` returns `ok: true, duplicate: true, status: 'ALREADY_ANSWERED'`     | Proposed review  |
| 7  | Immediate correctness & option shuffling          | Reveal correctness only at `question:resolved`; deterministic/shared option order per match                  | Open (Shravan)   |
| 8  | Disconnect grace window & forfeit/draw rules      | `30 s` grace window; one-side timeout = `FORFEITED`, both-side = `NO_RESULT`, `match:leave` = immediate forfeit | Open (#3 / #4) |
| 9  | Reconnect after match completion                  | `match:sync` returns persisted terminal `MatchSnapshot` with `completedResult`                               | Proposed review  |
| 10 | Multiple open tabs / duplicate connections        | Newest authenticated socket replaces older socket (`session:replaced`) and resyncs via snapshot              | Open (Shravan)   |
| 11 | Room IDs & direct room join/leave                 | Clients never emit raw room join/leave; only high-level `match:join`, `match:sync`, `match:leave`            | Proposed review  |
| 12 | Error codes & ack shapes                          | Discriminated `SocketAck<T>` union + stable `SocketErrorCode` enum in [Section 3](#3-acknowledgement-and-error-model) | Proposed review |
| 13 | Completion link to Prashik's progression (#4)     | Official result emitted first; `progressionStatus` + refetch hint included; `progression:updated` reserved   | Pending #4       |
| 14 | Contract versioning for rolling deployments       | `contractVersion: '0.1'`; additive changes in `0.x`; breaking changes use a new namespace                    | Proposed review  |

---

## 9. Invariants and Security Rules

- Correct answers (`correctOptionId`) and explanations are **never** sent before `question:resolved`.
- An opponent's selected option is **never** sent before `question:resolved`.
- The server alone validates answers, manages deadlines, calculates official scores, and decides winners, draws, forfeits, and no-results.
- Clients never trust local timers over server timestamps and never compute official scores or XP.
- Passwords, password hashes, JWTs, secrets, emails, and internal admin fields are **never** emitted in socket payloads or written to structured logs.
- Every client-to-server mutation (`queue:join`, `queue:cancel`, `answer:submit`, `match:leave`) is validated at runtime and idempotent or explicitly rejected.
- Every match-scoped operation verifies that `socket.data.user.userId` is one of the match's two participants (`MATCH_ACCESS_DENIED` otherwise).
- Reconnect always yields a complete `MatchSnapshot`; clients never reconstruct state by replaying missed events.
- Rate limits apply per user/socket on queue and answer events (exact thresholds tuned in #12).
- The same event name and payload shape are never reused with different semantics.

---

## 10. Integration Test Scenarios

Planned two-client automated Socket.IO integration tests (executed during [#12](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/12) and subsequent match-engine issues):

1. **Connect, auth success/failure, and version check:** valid JWT receives `session:ready`; missing/invalid/expired JWT receives `connect_error` with expected `code`.
2. **Matchmaking & match formation:** two authenticated players emit `queue:join` for the same category, receive `queue:updated` and identical `match:found`, and join via `match:join` receiving consistent `MatchSnapshot`s.
3. **Duplicate queue join & cancel:** repeating `queue:join` for the same category is idempotent; different category returns `ALREADY_IN_QUEUE`; `queue:cancel` twice returns `CANCELLED` then `NOT_QUEUED`.
4. **Question presentation without answer leakage:** `question:presented` and `MatchSnapshot` contain valid server timing fields and zero `correctOptionId` / `explanation` fields.
5. **Answer submit & opponent progress:** Player A submits an answer; ack confirms `RECORDED` without leaking `isCorrect`; Player B receives `opponent:answered` without `selectedOptionId`.
6. **Duplicate answer & lost-ack retry:** repeating `answer:submit` with the same `clientRequestId` returns `duplicate: true` and does not score twice; submitting a different option returns `ALREADY_ANSWERED`.
7. **Late answer & invalid option:** answer submitted after `deadlineAt` returns `ANSWER_LATE`; unknown option returns `INVALID_OPTION`.
8. **Question timeout resolution:** when neither or only one player answers before `deadlineAt`, server emits `question:resolved` (`reason: 'TIMEOUT'`) and `score:updated`.
9. **Disconnect & reconnect within grace window:** player disconnects mid-question, opponent sees `presence:updated` (`DISCONNECTED` + `graceDeadlineAt`), player reconnects within `30 s`, calls `match:join`, receives full `MatchSnapshot` and completes the match.
10. **Disconnect beyond grace window & intentional leave:** one player fails to reconnect within grace window (or emits `match:leave`) -> `FORFEITED` outcome; both players disconnect past grace window -> `NO_RESULT`.
11. **Duplicate tab replacement:** second authenticated socket connects for same user -> older socket receives `session:replaced` and disconnects; new socket resumes from snapshot.
12. **Match completion, draw, post-match reconnect, and #4 handoff:** win and draw matches both emit consistent `match:completed` payloads once (handled idempotently if redelivered); reconnecting after completion returns terminal `MatchSnapshot`; progression handoff path exercised per #4.
13. **Authorization & error handling:** non-participant emitting `match:join`/`answer:submit` receives `MATCH_ACCESS_DENIED`; invalid payloads return `VALIDATION_ERROR`.

---

## 11. Open Decisions Requiring Team Confirmation

| Decision                                             | Proposed Default                                                    | Owners to Confirm           |
| ---------------------------------------------------- | ------------------------------------------------------------------- | --------------------------- |
| JWT claim names, revocation & mid-match expiry rule  | `handshake.auth.token`; active match finishes, refresh on reconnect | Prashik (#2), Shravan       |
| Server-side late-answer transport buffer             | `0 ms` strict (or configurable small server-only buffer)            | Roshan, Shravan             |
| Disconnect grace window duration                     | `30000 ms` (30 s)                                                   | Roshan, Shravan             |
| Immediate per-answer correctness vs resolution-only  | Resolution-only (`question:resolved`)                               | Shravan, Roshan             |
| Separate `question:expired` event vs `reason` field  | Single `question:resolved` with `reason: 'TIMEOUT'`                 | Shravan                     |
| Option shuffling (shared/match-seed vs per-player)   | Deterministic match-seed / shared order                             | Roshan, Prashik             |
| Duplicate tab behavior                               | Newest connection replaces older (`session:replaced`)               | Shravan, Roshan             |
| Progression refresh / `progression:updated` event    | Official result first + refetch hint; event reserved for #4         | Roshan, Prashik, Shravan    |
| Forfeit / abandon / no-result XP eligibility         | Defined solely by Prashik in #4                                     | Prashik (#4)                |
| Rate-limit thresholds for queue & answer events      | Defined during #12 implementation                                   | Roshan                      |
| HTTP server attach point & reverse proxy WebSocket   | Confirm in `apps/api` scaffold PR (#10)                             | Prashik (#10), Roshan       |
| Match-history REST data source / read boundary       | Read from Roshan's persisted results via `MatchHistoryReader` (per #2 draft) | Roshan, Prashik (#2 / #4)   |
| Auth error code naming & `sid` disconnect hook       | Align `TOKEN_EXPIRED` / `ACCOUNT_DISABLED` / `ACCOUNT_SUSPENDED` & hook API  | Prashik (#2), Roshan (#12)  |

---

## 12. Sign-off

| Role                                  | Name                             | Decision | Date | Contract version |
| ------------------------------------- | -------------------------------- | -------- | ---- | ---------------- |
| Backend/realtime owner / author       | Roshan (@roshanthorat2208-hash)  | Pending  | -    | -                |
| Frontend reviewer                     | Shravan (@jayeshjadhav5672-spec) | Pending  | -    | -                |
| Auth/progression integration reviewer | Prashik (@prashikahire7-byte)    | Pending  | -    | -                |

Approval happens through the reviewed PR that closes [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3). Once all three sign-offs are recorded and the PR merges, [#12](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/12) (alongside #10) and frontend realtime integration tasks unblock.
