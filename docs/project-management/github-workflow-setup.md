# GitHub Workflow Setup and Board Runbook

Status snapshot: **2026-12-24**. This document records the actual repository configuration and the remaining manual step for the delivery board. Do not claim an item is configured unless it is listed as done here with evidence.

## 1. Repository and access

| Item                 | Actual state                                                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository           | `jayeshjadhav5672-spec/Skillduels` (public)                                                                                                     |
| Default branch       | `main`                                                                                                                                          |
| Bootstrap            | `main` created with empty commit `d11dc88` (`chore: initialize repository`) because the repository was empty. All real work is on branches/PRs. |
| Collaborators        | `jayeshjadhav5672-spec` (admin - Shravan), `prashikahire7-byte` (write - Prashik), `roshanthorat2208-hash` (write - Roshan)                     |
| Phase 0 branch       | `chore/1-phase-0-foundation`                                                                                                                    |
| Phase 0 pull request | [#9](https://github.com/jayeshjadhav5672-spec/Skillduels/pull/9) (open, reviewers requested: Prashik and Roshan)                                |

## 2. Labels

Default GitHub labels are retained (`bug`, `documentation`, `enhancement`, etc.). The following project labels are live:

| Group    | Labels                                                                                                                          |
| -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Area     | `area:frontend`, `area:auth-users`, `area:content-admin`, `area:progression`, `area:realtime`, `area:contracts`, `area:ci-docs` |
| Type     | `type: feature`, `type: bug`, `type: chore`, `type: docs`, `type: test`, `type: contract`                                       |
| Priority | `priority: critical`, `priority: high`, `priority: medium`, `priority: low`                                                     |
| Status   | `status: blocked`                                                                                                               |

## 3. Milestones

| Number | Title                             | Purpose                                                                           |
| ------ | --------------------------------- | --------------------------------------------------------------------------------- |
| 1      | M0 - Phase 0: Foundation          | Repository, architecture, contracts, templates and CI                             |
| 2      | M1 - Phase 1: Frontend Foundation | Routing, layouts, design system and auth screens                                  |
| 3      | M2 - Phase 2: Core Application    | Dashboard, profile, categories, matchmaking, leaderboards and admin               |
| 4      | M3 - Phase 3: Realtime Gameplay   | Socket.IO integration, live duel UI, timers, scores and results                   |
| 5      | M4 - Phase 4: Quality             | API integration, component, E2E, responsive, accessibility and reconnection tests |
| 6      | M5 - Phase 5: Release             | Deployment, production verification, documentation and demo                       |

## 4. Issues created in Phase 0

| Issue                                                              | Owner            | Milestone | Purpose                                                         |
| ------------------------------------------------------------------ | ---------------- | --------- | --------------------------------------------------------------- |
| [#1](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/1) | Shravan          | M0        | Phase 0 foundation task                                         |
| [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2) | Prashik          | M0        | REST API contract v0.1                                          |
| [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3) | Roshan           | M0        | Socket.IO gameplay contract v0.1                                |
| [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4) | Roshan + Prashik | M0        | Match-completion/progression handoff contract                   |
| [#5](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/5) | Shravan          | M1        | Design system and UI primitives                                 |
| [#6](https://github.com/jayeshjadhav5672-spec/SkillDuels/issues/6) | Shravan          | M1        | Routing, layouts and access guards                              |
| [#7](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/7) | Shravan          | M1        | API client, auth session and REST service layer (blocked by #2) |
| [#8](https://github.com/jayeshjadhav5672-spec/SkillDuels/issues/8) | Shravan          | M1        | Authentication screens (blocked by #2, #7)                      |

Issue #4 has two assignees (Roshan as lead, Prashik as co-owner) because it is a joint integration contract. Future Phase 2/3 tasks are tracked in [`backlog.md`](backlog.md) and will be opened as issues when their milestone is ready.

## 5. Branch protection on `main` (applied)

Applied through the GitHub branch protection API after CI first passed:

| Rule                                              | Setting                                                                                                                 |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Pull request required before merging              | Yes                                                                                                                     |
| Required approving reviews                        | 1 (from someone other than the author; self-approval is impossible on GitHub)                                           |
| Dismiss stale reviews when new commits are pushed | Yes                                                                                                                     |
| Require review from Code Owners                   | Off for now - CODEOWNERS is introduced by PR #9 and module paths are proposed; enable after backend layout is confirmed |
| Require status checks to pass                     | Yes - `Web quality gates`                                                                                               |
| Require branches to be up to date before merging  | Yes (strict)                                                                                                            |
| Require conversation resolution                   | Yes                                                                                                                     |
| Enforce rules for administrators                  | Yes                                                                                                                     |
| Allow force pushes / deletions                    | No                                                                                                                      |
| Required linear history                           | Not required (squash, merge or rebase allowed)                                                                          |

Consequences:

- Nobody, including Shravan as admin, can merge a PR without a non-author approval and green `Web quality gates`.
- Direct pushes to `main` are blocked.
- PR #9 must be reviewed and approved by Prashik and/or Roshan before merge. Shravan must not bypass this protection.

## 6. Delivery board (Projects v2) - NOT CREATED YET

**Status:** Blocked by tooling permission. The active GitHub CLI token has scopes `admin:org`, `gist`, `repo`, `workflow` but not `project` / `read:project`. `gh project list` fails with "missing required scopes [read:project]" and the classic repository projects REST endpoint returns 404. No delivery board exists yet; do not represent one as created.

### Runbook to finish (owner: Shravan)

1. **Grant project scope** (interactive browser/device flow):

   ```bash
   gh auth refresh -s project
   gh auth status
   ```

   Confirm `project` appears in token scopes.

2. **Create and link the project**:

   ```bash
   gh project create --owner jayeshjadhav5672-spec --title "SkillDuels Delivery Board"
   gh project link <PROJECT_NUMBER> --owner jayeshjadhav5672-spec --repo SkillDuels
   ```

3. **Configure the Status field** in the project UI (Project -> Settings -> Status):
   - Replace the default options with: `BACKLOG`, `READY`, `IN PROGRESS`, `IN REVIEW`, `BLOCKED`, `DONE` (in that order).
   - Suggested colors: BACKLOG grey, READY blue, IN PROGRESS yellow, IN REVIEW purple, BLOCKED red, DONE green.

4. **Enable built-in workflows** (Project -> Workflows):
   - Auto-add to project: repository `jayeshjadhav5672-spec/SkillDuels`, filter `is:issue is:open` (or `is:issue` if backlog should include closed items on creation).
   - Item closed -> status `DONE`.
   - Pull request merged -> linked issue status `DONE` (if available).
   - Item reopened -> status `BACKLOG` or `IN PROGRESS`.

5. **Add issues #1-#8** (UI or CLI) and set initial statuses:

   ```bash
   gh project item-add <PROJECT_NUMBER> --owner jayeshjadhav5672-spec --url https://github.com/jayeshjadhav5672-spec/Skillduels/issues/1
   # repeat for issues #2-#8
   ```

   Suggested initial statuses: #1 `IN REVIEW`; #2, #3, #5, #6 `BLOCKED` (waiting for #1 merge); #4 `BLOCKED` (by #2 and #3); #7, #8 `BLOCKED` (by #2 and dependencies). Move to `READY` as blockers close.

6. **Verify**:

   ```bash
   gh project view <PROJECT_NUMBER> --owner jayeshjadhav5672-spec
   gh project item-list <PROJECT_NUMBER> --owner jayeshjadhav5672-spec --format json
   ```

7. **Update this document** with the project number, URL and actual configured columns/workflows once verified. Then update the blocker row in `backlog.md`.

## 7. Working with the workflow

- Pick a `READY` issue, confirm owner/scope/dependencies/acceptance/tests, and move it to `IN PROGRESS`.
- Use the branch naming rules in [CONTRIBUTING.md](../../CONTRIBUTING.md#2-branch-naming).
- Open a PR using the template; link the issue and request a non-author reviewer. Move the issue to `IN REVIEW`.
- If blocked, move to `BLOCKED` and comment the exact blocker and owner.
- Merge only after approval, green checks and resolved threads. Move the issue to `DONE` only when acceptance criteria and required tests are verified.
- Never fabricate board state or bypass branch protection to unblock work.
