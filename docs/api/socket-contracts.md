# Socket.IO Gameplay Contract - Status and Frontend Capability Requirements

- Contract version: **none yet (v0.1 pending)**
- Status: **DRAFT - NOT APPROVED. No events, payloads or namespaces are defined in this document.**
- Owner: Roshan (@roshanthorat2208-hash)
- Frontend reviewer: Shravan (@jayeshjadhav5672-spec)
- Tracking issue: [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3)
- Last updated: 2026-12-24

> **Do not implement the realtime client or backend gateway against this document yet.** It records the capabilities the frontend requires and the questions Roshan must answer. Roshan will replace the `TBD` contract columns with the approved v0.1 specification (connection, event catalogue, payload schemas, acknowledgements, errors, reconnect rules, examples) and record sign-off before realtime integration tasks unblock.

## 1. Connection and protocol decisions needed from Roshan

| Topic                        | Decision needed                                                                                                                                                | Status |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Endpoint/namespace           | Socket URL/namespace, environment configuration, versioning strategy                                                                                           | TBD    |
| Handshake authentication     | How the JWT from the auth contract is supplied (handshake auth/header/query is discouraged unless justified), failure codes and client behavior on auth expiry | TBD    |
| Serialization & event naming | Event name conventions and shared type definitions                                                                                                             | TBD    |
| Acknowledgement style        | Which client-to-server operations use Socket.IO acknowledgements; ack payloads, timeouts and error codes                                                       | TBD    |
| Error model                  | Machine-readable socket error codes, messages and correlation to match/question/operation                                                                      | TBD    |
| Ordering & idempotency       | Event sequence/version fields per match, duplicate/out-of-order handling, answer idempotency key/behavior                                                      | TBD    |
| Server clock/timers          | How question start/deadline timestamps and any server clock offset are delivered; expiry event semantics                                                       | TBD    |
| Reconnect                    | Resume/rejoin flow, full snapshot delivery, grace window, disconnected opponent feedback, duplicate-tab behavior                                               | TBD    |
| Matchmaking                  | Queue join/cancel events, queue status, match-found payload, timeout/cancel errors                                                                             | TBD    |
| Completion                   | Completion event payload and client synchronization path; link to #4 for progression refresh                                                                   | TBD    |
| Transport/version            | Transports supported, heartbeat/timeout expectations, backwards-compatibility policy                                                                           | TBD    |

## 2. Required client capabilities

Each row describes behavior the frontend must be able to implement from the contract. Event names and payloads are intentionally left as `TBD` for Roshan to define in #3.

| ID    | Required capability                 | Frontend behavior                                                                                                                                                                                 | Approved contract (owner fills) |
| ----- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| RT-01 | Connect and authenticate            | Connect with valid session credentials; show connecting/authenticated/error states; disconnect cleanly on logout.                                                                                 | TBD - #3                        |
| RT-02 | Join and cancel matchmaking         | Join a queue for a selected category; cancel before a match forms; receive queue status or errors.                                                                                                | TBD - #3                        |
| RT-03 | Match formed / match started        | Receive match identity, participants and start state; navigate/transition to the live match.                                                                                                      | TBD - #3                        |
| RT-04 | Authoritative snapshot / resync     | On join, resume or reconnect, replace local state with a complete match snapshot sufficient to render the current phase, scores, question state and timers.                                       | TBD - #3                        |
| RT-05 | Question presented                  | Receive current question (never the correct answer), question number/total, answer options and server start/deadline timing.                                                                      | TBD - #3                        |
| RT-06 | Answer submission & acknowledgement | Submit one selected answer with idempotency; disable duplicate submits while pending; render accepted, rejected, already-answered or late feedback from server acks/events.                       | TBD - #3                        |
| RT-07 | Question resolution / expiry        | Receive official resolution after answers or timer expiry, including whether each player answered correctly and score changes; handle question expiry distinctly.                                 | TBD - #3                        |
| RT-08 | Score updates                       | Update both players' displayed scores only from server events/snapshots.                                                                                                                          | TBD - #3                        |
| RT-09 | Opponent status / progress          | Show that the opponent answered (without revealing their chosen option before resolution, if applicable) and opponent connected/disconnected state as the contract allows.                        | TBD - #3                        |
| RT-10 | Disconnect / reconnect              | Detect own disconnect, show accessible status, reconnect with backoff as configured, resume per contract and resynchronize from snapshot; show opponent disconnect/reconnect states per contract. | TBD - #3                        |
| RT-11 | Match completion / official result  | Receive and render official scores, winner/draw and completion metadata; handle duplicate completion events idempotently.                                                                         | TBD - #3                        |
| RT-12 | Progression refresh trigger         | Learn when progression/leaderboard data may have changed (event, field in completion payload, or refresh via REST) per #4.                                                                        | TBD - #3 / #4                   |
| RT-13 | Server and operation errors         | Render recoverable vs terminal error states for auth failure, invalid operation, rate limiting, match not found, internal errors and ack timeouts.                                                | TBD - #3                        |
| RT-14 | Leave/abandon match                 | Leave intentionally where allowed, distinguish navigation from disconnect, and render server-decided abandonment/forfeit outcomes.                                                                | TBD - #3                        |

## 3. Open questions for Roshan

1. What is the exact namespace/event catalogue (client-to-server and server-to-client) with payload schemas and examples?
2. How is the JWT supplied at handshake, and what happens when it expires mid-connection or mid-match?
3. What identifiers does the client use for match, question and answer submission idempotency?
4. What sequence/version fields let the client ignore duplicated or stale events? What happens if events arrive out of order?
5. What exact timing fields accompany a question? Is a server clock offset provided, or should the client use deadline timestamps and a measured offset?
6. What happens if an answer acknowledgement is lost? Is resubmission with the same idempotency key safe, and what response does the server return?
7. Does the answer payload reveal correctness immediately or only at resolution? Are answer options shuffled per player or shared?
8. What is the disconnect grace window, and how are forfeits, abandoned matches, draws and no-shows decided and reported?
9. What should a client do if it reconnects after the match has already completed?
10. Can a player have multiple open tabs? How are duplicate connections handled?
11. What queue/room identifiers are exposed, and should clients ever emit room join/leave directly or only high-level operations?
12. What are the error codes and acknowledgement shapes for every client-to-server operation?
13. How does the completion event connect to Prashik's progression updates (#4), and what should the frontend refresh or wait for?
14. How are contract changes versioned so the frontend can handle rolling deployment windows?

## 4. Invariants the contract and implementation must preserve

- The client never receives the correct answer before a question is resolved.
- The server alone validates answers, resolves expiry, calculates scores, and decides winners/draws.
- The client never trusts local timers for answer deadlines; server timestamps/deadlines are authoritative and the server rejects late answers.
- Every client-to-server mutation (answer submission, queue join/cancel, leave) is safe under retries/duplicates or has explicit rejection semantics.
- Reconnect always yields a full snapshot; the client does not need to replay missed events.
- The same event name/payload shape is never reused with different semantics.

## 5. Scenarios the contract must support (for integration testing)

1. Two authenticated players connect, join the same category queue and are matched.
2. Both receive a consistent snapshot and question with server timing and no correct answer leaked.
3. A player submits an answer; ack confirms receipt; another player's status updates without leaking their choice.
4. Duplicate answer submission (double click or retry after lost ack) does not score twice.
5. A player disconnects mid-question, reconnects within the grace window and resumes from a full snapshot with correct scores/timers.
6. A player disconnects beyond the grace window; the server decides the outcome and both clients render it.
7. A question expires with no answer; the server resolves it and emits score updates.
8. The match completes with a win and with a draw; both clients render the same official result; progression refresh path from #4 is exercised.
9. Auth failure and invalid operations return defined error shapes that the client can render.

## 6. Sign-off

| Role                                  | Name                             | Decision | Date | Contract version |
| ------------------------------------- | -------------------------------- | -------- | ---- | ---------------- |
| Backend/realtime owner / author       | Roshan (@roshanthorat2208-hash)  | Pending  | -    | -                |
| Frontend reviewer                     | Shravan (@jayeshjadhav5672-spec) | Pending  | -    | -                |
| Auth/progression integration reviewer | Prashik (@prashikahire7-byte)    | Pending  | -    | -                |

Approval happens through the reviewed PR that closes #3. The realtime client layer and live-match integration tasks remain blocked until this sign-off is complete.
