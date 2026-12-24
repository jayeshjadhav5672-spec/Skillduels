# API and Socket.IO Contract Registry

Status: **Governance defined; contracts not yet approved.** Last updated: 2026-12-24.

This directory is the written source of truth for SkillDuels interfaces between the frontend and backend modules.

## 1. Current contract status

| Contract                                                                  | Owner                                     | Document                                                           | Status                                         | Blocking issue                                                     |
| ------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------ |
| REST API v0.1 (auth, profiles, content, admin, progression, leaderboards) | Prashik (@prashikahire7-byte)             | [rest-contracts.md](rest-contracts.md)                             | **Draft v0.1** - awaiting review and sign-off  | [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2) |
| Socket.IO gameplay v0.1 (matchmaking, live match, reconnect, completion)  | Roshan (@roshanthorat2208-hash)           | [socket-contracts.md](socket-contracts.md)                         | **Not defined** - capability requirements only | [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3) |
| Match completion, XP/progression and leaderboard integration              | Roshan + Prashik (coordinated by Shravan) | [match-completion-integration.md](match-completion-integration.md) | **Not defined** - open decisions recorded      | [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4) |
| Shared TypeScript contract package (`packages/contracts`)                 | Jointly reviewed                          | Not created                                                        | Planned after contracts v0.1 are approved      | Follows #2, #3, #4                                                 |

> **Do not implement production integration against draft placeholders.** The frontend may build UI primitives and non-integrated layouts, but API/socket integration code must wait for the owning engineer's approved contract. The owning engineer updates the relevant contract document through a reviewed PR, marks it Approved with a version and sign-offs, and only then is integration unblocked.

## 2. Contract ownership

| Area                                                                                | Author / decision owner                          | Required reviewers                                                                              |
| ----------------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| REST endpoints, payloads, error envelope, auth header/roles, pagination             | Prashik                                          | Shravan (frontend impact), Roshan (where match data/progression handoff is involved)            |
| Socket.IO events, acks, errors, snapshots, reconnect rules, question/timer payloads | Roshan                                           | Shravan (frontend impact), Prashik (where auth/user identity or completion handoff is involved) |
| Match-completion payload and handoff to progression                                 | Roshan (lead) + Prashik                          | Shravan                                                                                         |
| Shared TypeScript types in `packages/contracts`                                     | Author follows the backend owner of the contract | Shravan + affected backend owner(s)                                                             |

No frontend engineer invents endpoints or events. No backend engineer unilaterally changes a contract that the frontend or another module already implements.

## 3. Contract content requirements

Every approved contract must define:

1. **Version and status** (Draft / Approved / Deprecated) and changelog.
2. **Transport details**: base URL/namespace, versioning, content type, authentication handshake/header and token lifecycle behavior relevant to clients.
3. **Authorization rules**: which roles (guest, player, admin) may call each operation, and which checks are enforced server-side.
4. **Schemas and examples**: exact field names, types, optionality, nullability, enums, timestamps (ISO 8601 UTC strings unless justified otherwise) and realistic examples.
5. **Error model**: HTTP status/ack error code, machine-readable code, human-readable message, field details, request/match correlation id where applicable.
6. **Pagination/filtering/sorting** for list operations.
7. **Edge cases**: duplicates, idempotency, ordering, late/expired operations, disconnect/reconnect, partial failure and rate limiting.
8. **Security constraints**: fields that must never be returned (password hashes, correct answers before resolution, internal admin fields) and trust boundaries.
9. **Test implications**: integration/e2e evidence required before dependent tasks are marked Done.

## 4. Standard REST error envelope (Draft v0.1 - not approved)

Proposed in [rest-contracts.md](rest-contracts.md#21-standard-response-envelopes-proposed) (Issue #2) and pending Shravan's final sign-off:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "email",
        "message": "Enter a valid email address."
      }
    ],
    "requestId": "optional-correlation-id"
  }
}
```

Socket.IO acknowledgement errors need an equivalent machine-readable shape defined by Roshan in #3. Error codes must be stable identifiers that the frontend can map to user-facing messages.

## 5. Frontend capability coverage

The frontend requires the following capability groups. Detailed requirement IDs are listed in each contract document; the backend owner maps each ID to approved endpoints/events.

| Group                    | REST (Prashik, #2 - Draft v0.1)                                                 | Socket.IO (Roshan, #3)                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication & session | Register, login, logout, logout-all, current user, refresh cookie rotation      | Authenticated connection handshake, auth error handling                                                                                         |
| Player profile           | Own/public profile read, update, paginated match history read (via #4 boundary) | Player identity/display data within match snapshots                                                                                             |
| Categories & content     | Active categories list/details; admin category and question CRUD/moderation     | Category/question data delivered during a match                                                                                                 |
| Matchmaking & live match | Match history read via Roshan's `MatchHistoryReader` interface                  | Queue join/cancel, match found, snapshot, question, answer submit/ack, resolve/expiry, score/opponent updates, disconnect/reconnect, completion |
| XP, badges & ranks       | Progression summary, earned badges, achievements catalogue, XP history ledger   | Result-triggered refresh path via #4 (if event-based)                                                                                           |
| Leaderboards             | Global and weekly leaderboards with pagination and UTC ISO-week metadata        | None required unless contract decides otherwise                                                                                                 |
| System                   | Health check (`GET /api/v1/health`)                                             | Connection/server error events                                                                                                                  |

## 6. Change process

1. **Propose:** open or update the owning issue (contract template or linked issue) describing the needed change and frontend impact.
2. **Author:** the owning backend engineer updates the contract document on a branch (`docs/<issue>-...` or `feature/<issue>-...`), bumps the version and adds examples.
3. **Review:** Shravan confirms frontend implementability and coverage; the other backend owner reviews where modules interact. Breaking changes need all three.
4. **Approve:** PR is approved and merged; the document status becomes Approved with version and date. For v0.1, sign-off tables in each contract must be completed.
5. **Propagate:** add or update shared types in `packages/contracts` and update affected services/tests in coordinated PRs.
6. **Implement:** frontend/backend implementation PRs reference the contract version and pass integration tests.

Breaking changes (renamed/removed fields, changed types, changed event names, altered error semantics) require a new version, migration notes and coordinated rollout. Additive, backward-compatible fields still require the same review and version note.

## 7. Definition of Ready for integration tasks

A frontend integration task (API client, live match, progression refresh) is ready only when:

- Its dependency contract issue is Approved with a version.
- Every request/response/event it consumes is specified with examples and error cases.
- Auth/role rules and any token lifecycle behavior are explicit.
- Shravan has confirmed the contract covers loading, error, reconnect and edge states needed by the UI.
- Shared types are defined or a plan for adding them in the same sprint exists.
