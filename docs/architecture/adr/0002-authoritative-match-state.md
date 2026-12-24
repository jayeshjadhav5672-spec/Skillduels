# ADR-0002: Authoritative Match State, Timers and Reconnection

- Status: Accepted (2026-12-24, Phase 0 PR #9)
- Date: 2026-12-24
- Deciders: Roshan (@roshanthorat2208-hash, match engine owner), Shravan (@jayeshjadhav5672-spec, frontend), Prashik (@prashikahire7-byte, progression integration)
- Related issues: [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3), [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4)

## Context

Quiz battles are real-time, competitive and vulnerable to clock skew, network loss, duplicate events and client tampering. Players may disconnect and reconnect mid-match. The frontend must render live duel state without becoming a second game engine, and progression (XP, badges, leaderboards) must be applied exactly once per completed match.

The concrete event names, payloads and grace-period rules are defined in Roshan's Socket.IO contract (#3) and the joint completion contract (#4). This ADR records the principles those contracts and implementations must satisfy.

## Decision

1. **The server is authoritative for all match outcomes.**
   - Roshan's game engine owns match lifecycle, question presentation timing, accepted answers, scores, winner/draw resolution, result persistence and the official match snapshot.
   - Client-submitted answers are requests, not results. The client never computes official scores, winners or XP.
2. **The client renders an authoritative snapshot and server events.**
   - Joining or resuming a match yields a complete snapshot sufficient to render the match.
   - The live-match UI is modeled as an explicit state machine driven by server events/acks, with separate local display states (for example "submitting" or "awaiting server") that never masquerade as official state.
3. **Timers are server-owned.**
   - Question start and deadline timestamps come from the server, with a defined reference/clock-offset mechanism if needed.
   - The client may run a local interval only to display remaining time. When it reaches zero, the UI shows that time has expired and waits for the server's resolve/expire event.
   - Late answers are decided by the server.
4. **Events and submissions are safe under duplication and reordering.**
   - Answer submissions carry an idempotency key or equivalent duplicate protection defined in #3; retries and double clicks cannot score twice.
   - Server events carry sequence/version or state identifiers where needed so the client can ignore stale/duplicate updates.
   - Reconnect always resynchronizes from the full snapshot; the client does not attempt to patch missed events.
5. **Question payloads do not leak answers.**
   - The correct answer is never sent to players with the active question. Resolution events include only the information required after the question closes.
6. **Match completion is finalized once and handed off idempotently.**
   - Roshan persists the official result, then publishes the canonical completion payload.
   - Prashik applies XP, badges, ranks and leaderboard updates at most once per match using the match id/idempotency key. Retries and duplicate completion attempts are reconciled safely.
   - The frontend shows the official result from Roshan's completion event and refreshes profile/leaderboards via the approved interface (#4).
7. **Disconnect handling is explicit.**
   - The contract defines connection status, a reconnect grace window, opponent-disconnected feedback and server-decided outcome (resume, forfeit, abandon or no-result) for every case.

## Consequences

### Positive

- Fair competition: clients cannot decide scores, winners or deadlines.
- Consistent recovery after network interruptions.
- No duplicated scoring or progression logic; clear ownership between Roshan and Prashik.
- Testable invariants (idempotency, snapshot resync, no answer leakage) for integration and E2E tests.

### Negative / risks

- The server must maintain enough match state to rebuild snapshots; Roshan owns persistence/recovery design.
- The client must handle more UI states (reconnecting, awaiting server, expired, opponent disconnected).
- Additional contract fields (sequence/version, idempotency keys, timestamps) are required and must be kept consistent across #3, #4 and shared types.

### Follow-ups

- Roshan defines concrete events, acks, error codes, timestamps/clock reference, idempotency and grace-period rules in #3.
- Roshan and Prashik define the completion handoff mechanism and eligibility rules in #4.
- Shravan implements the socket client/state machine against the approved contract and verifies duplicate/reconnect cases in Phase 4 tests.

## Alternatives considered

- **Client-authoritative timers or scoring:** rejected; insecure and inconsistent under latency or tampering.
- **Optimistic local transitions with post-hoc server correction:** rejected for official scores/outcomes; only clearly labeled non-authoritative pending UI states are allowed.
- **Patching local state on reconnect from missed events:** rejected; a full snapshot resync is simpler and safer.

## Approval

Accepted in principle in Phase 0 via PR #9 under Shravan's team-lead review responsibility. Concrete event names, acknowledgements, timing fields, idempotency keys and grace-period rules remain owned and finalized by Roshan in #3 (Socket.IO contract), with the progression handoff finalized jointly with Prashik in #4. Any deviation from these authoritative-state principles requires an approved contract change and follow-up review.
