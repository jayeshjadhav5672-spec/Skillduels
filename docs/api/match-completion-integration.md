# Match-Completion, Progression and Leaderboard Integration

- Status: **DRAFT - NOT APPROVED**
- Owners: Roshan (@roshanthorat2208-hash, lead) and Prashik (@prashikahire7-byte, co-owner)
- Coordinator / frontend reviewer: Shravan (@jayeshjadhav5672-spec)
- Tracking issue: [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4)
- Last updated: 2026-12-24

> This document records the integration problem, proposed principles and open decisions. The mechanism, payload, eligibility rules and failure handling are **not agreed** until Roshan and Prashik finalize the design in #4 and all three members approve the PR.

## 1. Why this contract is needed

- Roshan's match engine owns the official match result and its persistence.
- Prashik's modules own XP, progression, badges, ranks and global/weekly leaderboards.
- The frontend must render the official result and refreshed progression without computing scores/XP itself or showing inconsistent state.

Without a single handoff contract, the team risks duplicate XP awards, lost updates on failure, slow or inconsistent leaderboards, and progression logic leaking into the frontend or match engine.

## 2. Proposed integration sequence (principles)

```text
Roshan (match engine)                 Prashik (progression)              Frontend
---------------------                 ---------------------              --------
1. Finalize official result
2. Persist match + result
3. Publish canonical completion
   payload (mechanism: TBD)  -------> 4. Validate eligibility
                                         (idempotent per match id)
                                      5. Apply XP, badges/ranks,
                                         leaderboard updates once  ----> 6. Official result event/snapshot
                                                                           renders result (already from Roshan)
                                                                        7. Refresh or receive updated profile,
                                                                           achievements and leaderboard data
                                                                           via approved interface
```

Non-negotiable principles:

1. **Single source of truth:** Roshan owns scores/winner/result; Prashik owns XP/badges/ranks/leaderboards. Neither duplicates the other's logic.
2. **Exactly-once progression per match:** retries, duplicate completion publications or client reconnects must not award XP/badges/leaderboard credit twice.
3. **Persist first, then hand off:** the official result is durable before progression is applied.
4. **Recoverable handoff:** if progression application fails or is delayed, the failure is observable and recoverable without corrupting the match result.
5. **No client calculation:** the frontend displays server state and refreshes through the approved interface.
6. **Consistent result for both players:** both clients receive the same official result; progression refresh may be eventually consistent if clearly specified.

## 3. Open decisions (owners to finalize in #4)

| Decision                      | Options / considerations                                                                                                                                                                                                      | Owner                       | Status |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------ |
| Handoff mechanism             | Direct in-process call from Roshan's match completion service to Prashik's progression service interface; domain event + persisted outbox/queue; other. Prefer the simplest reliable option within the modular monolith.      | Roshan + Prashik            | Open   |
| Canonical completion payload  | Exact fields, versioning, participant ordering, scores, outcome, category, completion time, question count, idempotency key. Draft fields below.                                                                              | Roshan (with Prashik input) | Open   |
| Persistence ordering          | Persist result before handoff; store progression-processing status or outbox event atomically as appropriate.                                                                                                                 | Roshan + Prashik            | Open   |
| Idempotency key               | `matchId` as the unique key for progression application; one progression record per player per match.                                                                                                                         | Prashik                     | Open   |
| Retry/failure handling        | Immediate retry, persisted pending state, reconciliation job or manual replay; logging/alerting; what happens if progression is down when a match finishes.                                                                   | Prashik + Roshan            | Open   |
| Eligibility rules             | Draws, zero-score players, forfeits/abandonment, no-shows, disconnects, minimum participation or question thresholds; XP values/formula (Prashik).                                                                            | Prashik                     | Open   |
| Badge/rank rules              | Which achievements/ranks derive from match results; when evaluated; threshold/idempotency rules.                                                                                                                              | Prashik                     | Open   |
| Leaderboard update timing     | Synchronous in handoff vs eventually consistent; how weekly periods and tie-breaking apply; when the frontend should refetch.                                                                                                 | Prashik                     | Open   |
| Frontend notification/refresh | Include progression summary in completion event, emit progression-updated socket event, or have frontend refetch profile/leaderboards (or a combination). Must be consistent with Socket.IO contract #3 and REST contract #2. | Roshan + Prashik + Shravan  | Open   |
| Eventual consistency UX       | If profile/leaderboards refresh after result, frontend shows "updating progress" state and retries/refetches; no fake XP values.                                                                                              | Shravan                     | Open   |
| Result correction/audit       | Whether results can be corrected; append-only audit/reversal rules for progression; logging identifiers.                                                                                                                      | Roshan + Prashik            | Open   |
| Security/abuse                | Only trusted server-side completion triggers progression; no client-supplied completion payload accepted as authoritative.                                                                                                    | Roshan + Prashik            | Open   |

## 4. Draft canonical completion payload (NOT FINAL)

The following candidate fields are listed only to speed up discussion in #4. Names and types must be agreed and moved to an approved contract/shared type before implementation.

| Candidate field                   | Purpose / notes                                                                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `schemaVersion`                   | Payload version for compatibility.                                                                                                               |
| `matchId`                         | Unique match identifier and progression idempotency key.                                                                                         |
| `categoryId`                      | Category played; useful for category stats if supported.                                                                                         |
| `completedAt`                     | Server timestamp (ISO 8601 UTC) when the match officially completed.                                                                             |
| `outcome`                         | Winner/draw/abandoned/no-result representation; exact enum TBD.                                                                                  |
| `participants[]`                  | For each player: `userId`, authoritative `score`, correctness/participation counts or eligibility metadata needed by Prashik, outcome indicator. |
| `questionCount`                   | Number of questions in the match.                                                                                                                |
| `rulesVersion` / `scoringVersion` | Identifies scoring/eligibility rules used, for auditability.                                                                                     |

## 5. Source-of-truth matrix

| Data item                                          | Source of truth                                                                                     | Others consume via                                                 |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Per-question correctness and official score        | Roshan's match engine                                                                               | Frontend display via socket events; Prashik via completion payload |
| Winner/draw/abandonment outcome                    | Roshan's match engine and persisted match result                                                    | Frontend; Prashik                                                  |
| XP amounts, levels/ranks, badges, streaks          | Prashik's progression module                                                                        | Frontend via REST/refresh or approved event                        |
| Global and weekly leaderboards                     | Prashik's leaderboard module                                                                        | Frontend via REST                                                  |
| Match history list/detail                          | Roshan's persisted results, exposed through agreed API (REST module boundary to be agreed in #2/#4) | Frontend via REST                                                  |
| Profile summary combining identity and progression | Prashik's profile module                                                                            | Frontend via REST                                                  |

## 6. Edge cases to define

- Draw, 0-0 result, player answers no questions.
- Opponent disconnects or abandons; forfeit vs no-result outcome and XP eligibility for both players.
- Server restarts or progression application fails after result persistence.
- Duplicate completion publication or duplicate socket completion delivery.
- Player reconnects after the match completed and after progression was applied.
- Weekly leaderboard boundary crossing during a match (period assigned by completion time or start time — Prashik decides).
- Question/category archived or edited after the match.
- Future rematch or result correction workflows (out of scope unless approved).

## 7. Verification plan (required before Done)

- **Unit tests:** Prashik's apply-progression logic is idempotent per `matchId`/player; eligibility rules for win/loss/draw/forfeit; badge threshold evaluation.
- **Integration tests:** two authenticated users complete a match; official result is persisted by Roshan; XP/badges/leaderboard update exactly once; duplicate completion call/event does not double-apply.
- **Failure/recovery tests:** simulated failure in progression application followed by retry/reconciliation; no lost or duplicated progression.
- **Frontend/E2E tests:** both users see the official result; profile XP/rank and leaderboards refresh to the expected values without client-side score/XP computation.
- **Evidence:** test names/results recorded in the PRs closing the implementation issues and checked in the Phase 4 quality milestone.

## 8. Sign-off

| Role                           | Name                             | Decision | Date | Version |
| ------------------------------ | -------------------------------- | -------- | ---- | ------- |
| Match/results owner            | Roshan (@roshanthorat2208-hash)  | Pending  | -    | -       |
| Progression/leaderboards owner | Prashik (@prashikahire7-byte)    | Pending  | -    | -       |
| Frontend/integration reviewer  | Shravan (@jayeshjadhav5672-spec) | Pending  | -    | -       |

Approval happens through the reviewed PR that closes #4. Progression refresh integration and realtime result-to-progression E2E tasks remain blocked until sign-off.
