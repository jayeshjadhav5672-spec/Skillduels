# Architecture Decision Records

Architecture Decision Records (ADRs) capture significant technical decisions, their context, trade-offs and approval status.

## Status lifecycle

- **Proposed** - documented and under review; not yet binding.
- **Accepted** - approved by the required reviewers; implementation may rely on it.
- **Superseded** - replaced by a newer ADR (link it).
- **Deprecated** - no longer applicable.

An ADR becomes Accepted after the responsible reviewers approve the PR that introduces or updates it. Do not describe proposed decisions as final in code or other docs.

## Index

| ADR                                               | Title                                              | Status   | Reviewers                        |
| ------------------------------------------------- | -------------------------------------------------- | -------- | -------------------------------- |
| [0001](0001-monorepo-and-tech-stack.md)           | Monorepo and technology stack                      | Accepted | Shravan, Prashik, Roshan         |
| [0002](0002-authoritative-match-state.md)         | Authoritative match state, timers and reconnection | Accepted | Roshan (owner), Shravan, Prashik |
| [0003](0003-frontend-application-architecture.md) | Frontend application architecture                  | Accepted | Shravan (owner), Prashik, Roshan |

All three ADRs were accepted in Phase 0 via PR [#9](https://github.com/jayeshjadhav5672-spec/Skillduels/pull/9) (2026-12-24) under Shravan's team-lead review responsibility. Backend module paths and concrete contract details remain owned and confirmed by Prashik and Roshan through issues #10, #2, #3 and #4.

## Template

```markdown
# ADR-NNNN: Title

- Status: Proposed
- Date: YYYY-MM-DD
- Deciders: names / GitHub handles
- Related issues: #N

## Context

What problem or force requires a decision?

## Decision

What is being decided?

## Consequences

Positive, negative and follow-up consequences.

## Alternatives considered

Options considered and why they were not chosen.

## Approval

Who must approve and current status.
```
