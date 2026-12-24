# SkillDuels — Agent Instructions

SkillDuels is an npm workspaces monorepo (`apps/web` React + TypeScript + Vite frontend; `apps/api` Express + MongoDB backend planned). Requires Node >= 24 and npm >= 11.

Installed skills live in `~/.config/opencode/opencode.json` (from `addyosmani/agent-skills`) and are available globally via the `skill` tool.

## Core Rules

- Before acting on any non-trivial request, check whether a skill applies and load it with `skill({ id: "<skill-id>" })`.
- Start with `using-agent-skills` to decide which workflow applies; `context-engineering` when starting or switching tasks.
- Follow the loaded skill's steps, quality gates, and verification requirements strictly. Do not partially apply a skill or skip tests, specs, or review to go faster.
- Surface assumptions, conflicts, and tradeoffs explicitly instead of guessing. Keep changes scoped to the request.
- Do not modify unrelated files, remove comments you do not understand, or weaken checks (`@ts-ignore`, `eslint-disable`, skipped tests, lowered thresholds).
- Verify before declaring done: run the relevant checks and cite concrete output — "looks right" is not evidence.

## Intent → Skill Mapping

| Work                                                | Skill(s)                                                    |
| --------------------------------------------------- | ----------------------------------------------------------- |
| Unclear or underspecified ask                       | `interview-me`, `idea-refine`                               |
| New feature, API, or significant change             | `spec-driven-development`                                   |
| Quality bar or project standards                    | `constraint-driven-development`                             |
| Spec or requirements into tasks                     | `planning-and-task-breakdown`                               |
| Multi-file implementation                           | `incremental-implementation`, `context-engineering`         |
| Logic, bug fix, or behavior change                  | `test-driven-development`, `debugging-and-error-recovery`   |
| REST contracts, Socket.IO events, module boundaries | `api-and-interface-design`                                  |
| UI, components, layouts, accessibility              | `frontend-ui-engineering`, `accessibility-engineering`      |
| Docs, ADRs, contract changes                        | `documentation-and-adrs`                                    |
| Dependency or input security review                 | `security-and-hardening`                                    |
| Performance or bundle concerns                      | `performance-optimization`, `browser-testing-with-devtools` |
| Before merging any change                           | `code-review-and-quality`, `code-simplification`            |
| Commit, branch, PR                                  | `git-workflow-and-versioning`                               |
| CI or deployment work                               | `ci-cd-and-automation`, `shipping-and-launch`               |
| Removing or replacing features                      | `deprecation-and-migration`                                 |
| High-stakes or irreversible decisions               | `doubt-driven-development`                                  |

## Lifecycle Slash Commands

`/spec`, `/plan`, `/build`, `/test`, `/constraints`, `/review`, `/webperf`, `/a11y`, `/code-simplify`, `/ship`

These invoke the corresponding skills above; a skill can also be loaded directly by ID.

## Project Commands

Run from the repository root:

- `npm run dev:web` — start the Vite dev server (`apps/web`)
- `npm run check` — format check, lint, typecheck, tests, production build (must pass before any PR)
- `npm run format` — apply Prettier formatting

On Windows PowerShell, `npm.ps1` may be blocked by execution policy; use `npm.cmd` when needed.

## Repository Boundaries

- Stay on the assigned feature branch; never push directly to `main`, self-approve, or merge without review.
- Use Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`).
- Follow the contracts in `docs/api/`, architecture in `docs/architecture/`, and ownership in `docs/architecture/ownership.md`; contract changes require review from the owning team.
- Never commit secrets, `.env` files, or `VITE_`-prefixed secrets. Add `.env.example` for any new required variable.
