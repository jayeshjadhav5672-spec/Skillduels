# SkillDuels Design System — "The Duel Ledger"

Status: **Implemented in UI-ARCH-001** (Phase 1 design-system foundation) with **FE-002** layouts/guards and the **Arena game experience** UX layer stacked in review.
Owner: Shravan (@jayeshjadhav5672-spec)
Scope: all 15 required UI primitives plus supporting `Icon` (27 glyphs), `ButtonLink`, `IconButton` and `Alert` components, the responsive app shell, presentational gameplay components and the interactive Practice Arena / lobby compositions.
Source of truth: `apps/web/src/styles/tokens.css` and the components beside it.

Related: [frontend-architecture.md](frontend-architecture.md), [ADR-0003](adr/0003-frontend-application-architecture.md), [ADR-0002](adr/0002-authoritative-match-state.md).

## 1. Design philosophy

SkillDuels is a competitive learning arena, not an admin dashboard and not an arcade. The visual identity is **"The Duel Ledger"**: the prestige of a varsity tournament, the precision of a score sheet and the pace of a modern competitive game.

| Brand attribute           | How the interface expresses it                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Competition               | Mirrored player plates, a split-axis brand mark, tabular scoreboard numerals, gold "Leading" and "Winner" markers.       |
| Intelligence & learning   | Editorial display typography, generous reading measure for questions, quiet surfaces that keep content in front.         |
| Progression & achievement | Laurel Gold reserved for focus, achievement, XP and winners; never sprayed across the UI.                                |
| Trust & clarity           | Explicit text labels for every status, accessible focus rings, predictable controls, no dark-pattern flourishes.         |
| Modern gaming             | Dark-first ink surfaces, taut spacing, crisp state transitions and a restrained live-signal palette — without neon glow. |

### Signature elements

1. **Split-axis mark** — two opposing brackets (Arc Blue and Laurel Gold) around a dotted duel axis. Used in the logo, the VS badges and the result-card separator.
2. **Laurel Gold focus** — a single high-contrast gold focus ring (`--color-focus`) across every interactive element. Focus is part of the identity, not an afterthought.
3. **Scoreboard numerals** — JetBrains Mono with `font-variant-numeric: tabular-nums` for scores, timers, XP and ledger indices.
4. **The Duel Stage** — split Axis score plates around a gold VS medallion, tactical grid atmosphere and an interactive question board with instant lock-in feedback. Used in the arena lobby hero, the full Practice Arena and the ladder preview; motion stays restrained and stops under reduced motion.

### What to avoid

- Neon outer glows, heavy glassmorphism, multiple competing gradients or rainbow status colors.
- Generic dashboard patterns that bury the competition (KPI card walls, undifferentiated grey cards).
- Inconsistent radii, one-off buttons/inputs, arbitrary spacing or raw hex values inside component CSS.
- Color-only state: every answer, connection and match state pairs color with text and/or an icon.
- Decorative motion in the live duel; all motion respects `prefers-reduced-motion`.

## 2. Color system

Tokens are layered: **primitive palette → semantic roles → components**. Components consume semantic tokens only. Values live in `apps/web/src/styles/tokens.css`.

### 2.1 Semantic color tokens (dark-first)

| Group                   | Token                                             | Value                                              | Purpose                                               |
| ----------------------- | ------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------- |
| Canvas                  | `--color-bg-canvas`                               | `#070b14`                                          | Page background                                       |
| Surface                 | `--color-bg-surface`                              | `#0d1424`                                          | Cards, sidebar, sheets                                |
| Raised                  | `--color-bg-surface-raised`                       | `#141e33`                                          | Elevated panels, active items, menus                  |
| Raised hover            | `--color-bg-surface-hover`                        | `#1b2942`                                          | Secondary button hover                                |
| Inset                   | `--color-bg-inset`                                | `#0a101d`                                          | Inputs, wells, preview boards, skeleton base          |
| Overlay                 | `--color-bg-overlay`                              | `rgba(2, 6, 14, 0.78)`                             | Modal and drawer backdrops                            |
| Hover / active tint     | `--color-bg-hover`, `--color-bg-active`           | `rgba(124,151,255,0.08)`, `rgba(124,151,255,0.14)` | Ghost/nav/menu hover and pressed states               |
| Text primary            | `--color-text-primary`                            | `#f4f7fd`                                          | Headings, key values, focus-on-dark text              |
| Text secondary          | `--color-text-secondary`                          | `#b9c4da`                                          | Body copy, labels, descriptions                       |
| Text muted              | `--color-text-muted`                              | `#8491ac`                                          | Metadata, hints, placeholder text                     |
| Border subtle           | `--color-border-subtle`                           | `#18233a`                                          | Quiet dividers, sidebar edge, cards                   |
| Border default          | `--color-border-default`                          | `#22304a`                                          | Control and card structure                            |
| Border strong           | `--color-border-strong`                           | `#566c94`                                          | Input/control outlines (meets 3:1 non-text contrast)  |
| Border hover            | `--color-border-hover`                            | `#6680aa`                                          | Hover outlines                                        |
| Primary · Arc Blue      | `--color-primary`                                 | `#7c97ff`                                          | Primary actions, active links, selection              |
| Primary hover / active  | `--color-primary-hover`, `--color-primary-active` | `#94acff`, `#6b86f0`                               | Primary button states                                 |
| On primary              | `--color-on-primary`                              | `#070b14`                                          | Text/icons on Arc Blue fills                          |
| Secondary · Laurel Gold | `--color-secondary`                               | `#f5c451`                                          | Focus ring, XP, winners, achievements, eyebrow labels |
| Secondary hover         | `--color-secondary-hover`                         | `#ffd978`                                          | Secondary emphasis hover                              |
| On secondary            | `--color-on-secondary`                            | `#1b1404`                                          | Text/icons on gold fills                              |
| Accent · Rally Teal     | `--color-accent`                                  | `#45dcc8`                                          | Live signals, progress, answered/locked state         |
| On accent               | `--color-on-accent`                               | `#04201c`                                          | Text/icons on teal fills                              |
| Success                 | `--color-success`                                 | `#4ade80`                                          | Correct answers, completed/positive states            |
| Warning                 | `--color-warning`                                 | `#ffb454`                                          | Reconnecting, time warnings, caution                  |
| Danger                  | `--color-danger`                                  | `#ff7e8a`                                          | Errors, incorrect answers, destructive intent         |
| Information             | `--color-info`                                    | `#7dd3fc`                                          | Neutral notices and help                              |
| Focus                   | `--color-focus`                                   | `#f5c451`                                          | 2px keyboard focus ring, 2px offset                   |
| Selection               | `--color-selection-bg`                            | `rgba(124,151,255,0.32)`                           | Text selection                                        |
| Skeleton                | `--color-skeleton`, `--color-skeleton-highlight`  | `#141e33`, `rgba(244,247,253,0.07)`                | Loading placeholders                                  |

Each brand/status role also has soft, border and solid variants (`--color-*-soft`, `--color-*-border`, `--color-danger-solid`) for badges, alerts and icons. Soft fills are built from the same hue at roughly 12–13% opacity over dark surfaces.

### 2.2 Verified contrast pairs

Ratios were calculated with the WCAG 2.x relative-luminance formula. All body/label usage targets AA (≥ 4.5:1); outlines target 3:1; focus indicators target 3:1 or better.

| Pair                                                                               | Ratio                                          | Target       |
| ---------------------------------------------------------------------------------- | ---------------------------------------------- | ------------ |
| Text primary on canvas / surface / raised                                          | 18.34 / 17.13 / 15.49                          | AA+          |
| Text secondary on canvas / surface / raised                                        | 11.22 / 10.48 / 9.48                           | AA+          |
| Text muted on canvas / surface / raised                                            | 6.21 / 5.80 / 5.25                             | AA           |
| On primary `#070b14` on Arc Blue / hover                                           | 6.99 / 8.69                                    | AA+          |
| On secondary `#1b1404` on Laurel Gold                                              | 11.23                                          | AA+          |
| On accent `#04201c` on Rally Teal                                                  | 10.03                                          | AA+          |
| Primary, secondary, accent as text on canvas                                       | 7.24 / 12.09 / 11.55                           | AA+          |
| Primary, secondary, accent as text on surface                                      | 6.76 / 11.29 / 10.79                           | AA+          |
| Success / warning / danger / info as text on canvas                                | 11.29 / 11.16 / 8.06 / 11.80                   | AA+          |
| Success / warning / danger / info as text on surface                               | 10.55 / 10.42 / 7.53 / 11.02                   | AA+          |
| `--color-border-strong` on surface / canvas / raised                               | 3.47 / 3.72 / 3.14                             | 3:1 non-text |
| Focus gold on canvas / surface / raised                                            | 12.09 / 11.29 / 10.21                          | 3:1+         |
| Soft badge tones (primary/secondary/accent/success/warning/danger/info) on surface | 5.57 / 8.93 / 8.52 / 8.40 / 8.36 / 6.34 / 8.63 | AA           |

Do not introduce a new semantic color without checking it against every surface and state where it appears.

### 2.3 Theme compatibility

The initial theme is **dark-first by design**. Components consume only semantic tokens, so a light theme can be added by overriding semantic tokens under `[data-theme='light']` (or a theme provider) while keeping primitives and component CSS unchanged. Before shipping a light theme: verify every pair above against light surfaces, re-check focus rings and soft badges, and add screenshots/tests for both themes. No partial light theme is shipped in this task.

## 3. Typography

### 3.1 Families

| Role                    | Family                       | Token            | Notes                                                                                                |
| ----------------------- | ---------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------- |
| Display & headings      | Bricolage Grotesque Variable | `--font-display` | Characterful, tightly tracked editorial display face. 600–700 weights for titles; 400–600 for names. |
| Body & controls         | Instrument Sans Variable     | `--font-body`    | Highly legible for question prompts adjacent UI, labels, descriptions and buttons.                   |
| Numerals & micro-labels | JetBrains Mono Variable      | `--font-mono`    | Scores, countdowns, XP, ledger indices, uppercase eyebrows and labels. Always tabular for numbers.   |

Fonts are self-hosted from npm (`@fontsource-variable/*`) so the app has no runtime Google Fonts dependency. Body base is **16px**; labels/captions never drop below **12px**.

### 3.2 Type scale

| Role                        | Token                          | Size                                                   | Weight / notes                               |
| --------------------------- | ------------------------------ | ------------------------------------------------------ | -------------------------------------------- |
| Display XL                  | `--font-size-display-xl`       | `clamp(2.75rem, 5.4vw, 4.5rem)`                        | 700, line-height 1.04, tracking −0.035em     |
| Display LG                  | `--font-size-display-lg`       | `clamp(2.125rem, 4.2vw, 3.375rem)`                     | 700, tight display treatment                 |
| Page heading (H1)           | `--font-size-h1`               | `clamp(1.875rem, 3vw, 2.5rem)`                         | 700, line-height 1.15, tracking −0.02em      |
| Section heading (H2)        | `--font-size-h2`               | `clamp(1.35rem, 2vw, 1.625rem)`                        | 700, line-height 1.15                        |
| Card/component title (H3)   | `--font-size-h3`               | `1.125rem`                                             | 600, line-height 1.25–1.3                    |
| Body large                  | `--font-size-body-lg`          | `1.0625rem` (17px)                                     | 400/500, line-height 1.55                    |
| Body                        | `--font-size-body`             | `1rem` (16px)                                          | 400, line-height 1.6                         |
| Body small                  | `--font-size-body-sm`          | `0.875rem` (14px)                                      | 400/500, line-height 1.55                    |
| Label / eyebrow             | `--font-size-label`            | `0.75rem` (12px)                                       | Mono, 600, uppercase, tracking 0.1em         |
| Caption                     | `--font-size-caption`          | `0.75rem` (12px)                                       | Mono or body, line-height 1.4–1.45           |
| Numeric medium / large / XL | `--font-size-numeric-md/lg/xl` | `1.625rem` / `2.25rem` / `clamp(2.5rem, 5vw, 3.75rem)` | Mono 700, tabular numerals, tracking −0.04em |

Rules:

- One `<h1>` per page via `PageContainer`; section headings use `<h2>`, cards use `<h3>` (or pass `titleAs`).
- Display faces are for headings, names and signature moments — not long body copy.
- Numbers that update or compare (scores, timers, XP, ranks) use `--font-mono` + tabular figures.
- Uppercase micro-labels are short (1–4 words) and use tracking, not bold contrast, for emphasis.

## 4. Spacing, layout and shape

### 4.1 Spacing scale (4px base)

| Token       | px  | rem  | Token        | px  | rem |
| ----------- | --- | ---- | ------------ | --- | --- |
| `--space-1` | 4   | 0.25 | `--space-8`  | 32  | 2   |
| `--space-2` | 8   | 0.5  | `--space-10` | 40  | 2.5 |
| `--space-3` | 12  | 0.75 | `--space-12` | 48  | 3   |
| `--space-4` | 16  | 1    | `--space-14` | 56  | 3.5 |
| `--space-5` | 20  | 1.25 | `--space-16` | 64  | 4   |
| `--space-6` | 24  | 1.5  | `--space-20` | 80  | 5   |
| `--space-7` | 28  | 1.75 | `--space-24` | 96  | 6   |

Layout tokens: content widths `78rem` default / `88rem` wide / `46rem` narrow; sidebar `16.5rem` (264px); header `4.25rem` (68px); controls `2.5rem` small (40px, compact desktop only), `2.75rem` medium (44px, touch minimum), `3.25rem` large (52px).

### 4.2 Responsive breakpoints

| Tier            | Width       | Shell behaviour                                                                                                               |
| --------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Mobile-friendly | < 768px     | Sidebar hidden; header shows menu + brand; drawer navigation with profile; 1-column grids, stacked scoreboard/results.        |
| Tablet          | 768–1023px  | Drawer navigation; header shows menu + brand + profile chip; 2–3 column cards where space allows; question options 2 columns. |
| Laptop          | 1024–1279px | Persistent sidebar; header shows context + status + profile; dense multi-column reference grids.                              |
| Desktop         | ≥ 1280px    | Maximum content width; overview teaser splits into two columns.                                                               |

Breakpoints are documented as `--breakpoint-*` tokens for reference and used as literal values in `@media` queries (custom properties cannot be used in media conditions). Keep the values consistent: `768px`, `1024px`, `1280px`; mobile-first base styles with `min-width` upgrades, plus a few `max-width` fallbacks for dense components (question options, result scoreboard).

### 4.3 Radius, shadow and elevation

| Token           | Value | Use                                              |
| --------------- | ----- | ------------------------------------------------ |
| `--radius-xs`   | 6px   | Tiny markers, text skeletons                     |
| `--radius-sm`   | 8px   | Compact buttons, nav items, small controls       |
| `--radius-md`   | 12px  | Default controls, cards inside cards, icon tiles |
| `--radius-lg`   | 16px  | Cards, results, preview boards                   |
| `--radius-xl`   | 22px  | Feature panels, question card, modal panel       |
| `--radius-full` | 999px | Badges, avatars, progress tracks, pills          |

Shadows are restrained: `--shadow-xs/sm/md/lg` are dark, low-spread elevation layers; cards default to a 1px border + `--shadow-highlight` (a faint top inset highlight) rather than heavy drop shadows. No colored glow shadows are part of the system.

### 4.4 Motion

| Token                | Value                           | Use                                    |
| -------------------- | ------------------------------- | -------------------------------------- |
| `--duration-instant` | 80ms                            | Press feedback                         |
| `--duration-fast`    | 120ms                           | Hover, focus, menu transitions         |
| `--duration-normal`  | 180ms                           | Modal/drawer/toast enters, tabs, cards |
| `--duration-slow`    | 260ms                           | Progress width changes                 |
| `--ease-standard`    | `cubic-bezier(0.2, 0, 0, 1)`    | Default UI transitions                 |
| `--ease-out`         | `cubic-bezier(0.16, 1, 0.3, 1)` | Entrances                              |
| `--ease-in`          | `cubic-bezier(0.4, 0, 1, 1)`    | Exits                                  |

Motion is limited to state feedback and short entrances (≤ 260ms). No looping/decorative motion except loading indicators (spinner, skeleton shimmer, indeterminate progress, reconnect icon), all of which have reduced-motion fallbacks. Under `prefers-reduced-motion: reduce`, base CSS removes non-essential animation/transition and components explicitly stop motion.

### 4.5 z-index scale

`--z-sticky` 100, `--z-drawer-backdrop` 200, `--z-drawer` 210, `--z-dropdown` 300, `--z-modal-backdrop` 400, `--z-modal` 410, `--z-toast` 500, `--z-tooltip` 600, `--z-skip-link` 700. Never use arbitrary high z-index values in components.

## 5. Component conventions

- Each component lives beside its `*.module.css` and `*.test.tsx` file under `apps/web/src/components/{ui,feedback,layout}` (layout/overlays) or `features/<area>/components` (domain components).
- Props are typed `interfaces` extending native element attributes where sensible; variant/size unions are explicit; refs are forwarded for `Button` and `Input`. `ButtonLink` shares the button visual contract for router navigation.
- Class names are composed with `cx()` (`src/utils/cx.ts`); CSS Modules use camelCase class names.
- Raw hex/rgba values are not allowed in component CSS — use semantic tokens (soft/border variants exist for state tints).
- Variants/tones reserve meaning:
  - `Button`: `primary` (one main action), `secondary` (neutral outlined), `ghost` (quiet toolbar/row action), `danger` (destructive intent); sizes `sm/md/lg`; `isLoading` keeps the label and sets `aria-busy` + `disabled`.
  - `Badge`: tones `neutral/primary/secondary/accent/success/warning/danger/info`; optional decorative dot; text always present.
  - `Card`: `default`, `raised`, `accent`, `interactive` (only when the whole card is clickable); padding `none/sm/md/lg`; `CardHeader` renders eyebrow, title (`h2/h3/h4` configurable), description and action.
  - `Alert`/inline messages: use `ErrorState` for view-level failures, `Input` error slot for field errors, and `Toast` for transient confirmations.
- Every interactive element is a native `button`/`a`/`input` with a visible gold `:focus-visible` ring. Icon-only buttons must pass `aria-label`; decorative icons use `aria-hidden`.
- Async/status components are explicit: spinners expose `role="status"` with a label unless `decorative`; skeleton wrappers are `aria-hidden`; errors use `role="alert"`; toasts announce politely except `danger` (assertive).
- No component holds business data or invents API/socket values. Demo actions in the design-system gallery only show toasts; static gameplay preview content is labeled "Preview".

## 6. Component inventory

### 6.1 Reusable primitives (`src/components/ui`)

| Component             | Variants / key props                                                                                                        | Accessibility & behaviour                                                                                                                                               |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`              | `variant`, `size`, `isLoading`, `disabled`, `leftIcon`, `rightIcon`, `fullWidth`                                            | Native button, default `type="button"`, `aria-busy` while loading, label preserved, icons decorative.                                                                   |
| `ButtonLink`          | Same visual contract + router `to`, icons                                                                                   | Renders React Router `Link`; use for navigation instead of click-handler navigation.                                                                                    |
| `Icon`                | 27 line glyphs (`IconName`), including arena set `swords`, `crown`, `bolt`, `code`, `flask`, `globe`; `size`, `strokeWidth` | `aria-hidden` and `focusable="false"` by default; 24px grid, 1.8 stroke.                                                                                                |
| `IconButton`          | required `label`, `icon`, Button `variant`/`size`, loading/disabled                                                         | Square icon-only control reusing Button styling and states; accessible name comes from the required `label`; icon stays decorative.                                     |
| `Input`               | `label`, `hint`, `error`, `leadingIcon`, `trailingSlot`, `inputSize`                                                        | Always-visible linked label; hint/error via `aria-describedby`; `aria-invalid` + `aria-errormessage`; error role `alert`; focus-within ring; disabled styling.          |
| `Card` / `CardHeader` | `variant`, `padding`; header title/eyebrow/description/action/titleAs                                                       | Semantic heading levels; flagships surfaces.                                                                                                                            |
| `Badge`               | 8 tones, `sm/md`, `dot`                                                                                                     | Text-forward status; dot decorative.                                                                                                                                    |
| `Avatar`              | `name`, `src`, `alt`, `size xs–xl`, `status online/away/offline`                                                            | Deterministic initials fallback; handles image load errors; presence text in `.sr-only`; accessible image/name labeling.                                                |
| `Modal`               | `open`, `onClose`, `title`, `description`, `size`, `footer`, `initialFocusRef`                                              | Portal; `role="dialog" aria-modal="true"`; labelled/described; focus trap; Escape + backdrop dismissal; body scroll lock; focus restoration; reduced motion.            |
| `Dropdown`            | `label`, typed `items` (icon, description, danger tone, disabled), alignment, trigger variant/size                          | `aria-haspopup="menu"`, `aria-expanded/controls`; roving focus with Arrow keys, Home/End, Escape, Tab; outside click; disabled items skipped; focus returns to trigger. |
| `Tabs`                | typed `items` (label, icon, content, disabled), controlled/uncontrolled                                                     | `tablist/tab/tabpanel`; roving tabindex; Left/Right/Home/End; disabled tabs skipped; panel labelled by active tab.                                                      |
| `ProgressBar`         | `label`, `value?`, `max`, `tone`, `size`, `showValue`, `valueFormatter`                                                     | `role="progressbar"` with min/max/now/valuetext; indeterminate omits `aria-valuenow`; clamps values.                                                                    |
| `PageContainer`       | `eyebrow`, `title`, `description`, `actions`, `size`, children                                                              | One `h1` per page, consistent max-width/padding, responsive action wrapping.                                                                                            |

### 6.2 Feedback primitives (`src/components/feedback`)

| Component                    | Behaviour                                                                                                                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Alert`                      | tone info/success/warning/danger, title, children, action, optional dismiss                                                                                                                                                                                   | Inline banner; warning/danger use `role="alert"`, info/success use `role="status"` (overridable); dismiss button is labelled; tone accent + icon + text. |
| `Spinner`                    | Sizes `sm/md/lg`; `role="status"` with sr-only label by default; `showLabel`; `decorative` hides from AT.                                                                                                                                                     |
| `Skeleton`                   | Text lines, rectangle, circle; `aria-hidden`; shimmer stops under reduced motion.                                                                                                                                                                             |
| `EmptyState`                 | Icon tile, title, explanation, optional action(s); invites a next step rather than just reporting absence.                                                                                                                                                    |
| `ErrorState`                 | `role="alert"`, alert icon tile, title, recovery description, optional retry (`onRetry`) and secondary action, optional reference ID.                                                                                                                         |
| `ToastProvider` / `useToast` | Context-managed queue (max 4 visible), tones `info/success/warning/danger`, optional description, 5s default auto-dismiss (0 = persistent), dismiss button, bottom-right fixed region, `role="status"`/`role="alert"`, focus stays on the triggering control. |

### 6.3 Layout components (`src/components/layout` + `src/app/layouts`)

| Component             | Responsibility                                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BrandMark`           | Router link home with split-bracket SVG mark, "SkillDuels" wordmark and tagline.                                                                     |
| `SidebarNav`          | Typed nav groups with active gold ledger marker and optional footer slot. Reused by the player/admin console shells and mobile drawer.               |
| `ShellHeader`         | Sticky header with mobile menu trigger, mobile brand, context eyebrow/title, optional status badge and header user area (account menu).              |
| `MobileNavDrawer`     | Portal drawer with backdrop, focus trap via `useFocusTrap`, Escape/backdrop/nav close, focus restoration and optional footer content.                |
| `ProfilePreview`      | Session-driven player summary (real `principal` name/avatar from the injected session adapter); never fabricates an identity.                        |
| `AccountMenu`         | Accessible dropdown for authenticated sessions: profile link, admin entry only when server-confirmed, and logout delegated to the session interface. |
| `PublicLayout`        | Public top navigation, responsive header/mobile drawer, main landmark and accessible footer for public/unauthenticated routes.                       |
| `ConsoleLayout`       | Shared responsive console shell (skip link, sticky sidebar, header, main, Suspense fallback, mobile drawer) composed by the player/admin layouts.    |
| `AuthenticatedLayout` | Signed-in player workspace with session profile, account menu/logout and player navigation.                                                          |
| `AdminLayout`         | Restricted administration console with dedicated admin navigation and server-confirmed admin context; only mounted after `AdminGuard` approval.      |

`useFocusTrap` (`src/hooks/useFocusTrap.ts`) is shared by the drawer; Modal keeps its own equivalent trap because it focuses the dialog panel and supports `initialFocusRef`. See [route guards and session interface](route-guards-and-session.md) for route groups, guard states and the #7 adapter boundary.

### 6.4 Arena experience surfaces (`src/features/arena` + public pages)

| Surface                          | Responsibility                                                                                                                                                                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HeroDuel`                       | Interactive one-question duel preview on the lobby hero: split You/Nova score plates, gold VS medallion, answer lock-in, score swing, correct/incorrect feedback and reset. Uses `AnswerOption`/`Avatar`/`Badge` primitives; links to the full practice duel. |
| `PracticeArena`                  | Full local practice experience at `/play`: lobby with category picker (`?category=web                                                                                                                                                                         | science | history`), 5 timed rounds (20s), rival Nova with deterministic simulated responses, speed scoring (100 + 5/second), 1–4 keyboard lock-in, instant explanation, focus/scroll management, result card, round-by-round review and rematch. |
| `practiceQuestions`              | Sample question bank for Web & Code, Science and World History (5 questions each) with correct ids, explanations and rival behavior. Explicitly preview content, not a backend contract.                                                                      |
| Arena lobby (`OverviewPage`)     | Game-focused `/` composition: hero with `HeroDuel`, "Three moves. One crown." rhythm, selectable discipline cards linking to `/play?category=...`, arena-code fairness notes and final practice CTA.                                                          |
| Arena ladder (`LeaderboardPage`) | Preview-only ladder (`/leaderboard`): clearly labelled sample standings, top-three podium, climb list, sample-data alert and practice CTA. No real rankings or API calls.                                                                                     |

**Local-only boundary:** the Practice Arena simulator (countdown, rival answers, speed points, result) runs entirely in browser state and is clearly labelled "Practice · local demo" in the UI. It is not the live game engine, does not connect to Socket.IO/XP/leaderboards and does not replace the server-authoritative rules in ADR-0002. `DuelPreview` remains at `features/gameplay/preview/DuelPreview.tsx` as the static component-state reference.

## 7. Gameplay interface specification

All gameplay components live in `apps/web/src/features/gameplay/components/` and are **presentational only**. `/play` now composes them inside the local interactive `PracticeArena`; `DuelPreview` (`features/gameplay/preview/DuelPreview.tsx`) remains the static state-reference assembly built from sample data with no sockets, timers or official scoring logic.

### 7.1 Layout blueprint

```text
┌──────────────────────────────────────────────────────────────────────┐
│ [Match live] [Category badge] [Preview data]          [Connected]    │  arena bar
├──────────────────────────────────────────────────────────────────────┤
│ ┌──────────────────┐    ┆    ┌──────────────────┐                    │
│ │ Avatar  Maya     │    VS    │     Arjun Avatar │                    │  mirrored
│ │ On the clock  240│    ┆    │180  Answer locked│                    │  score plates
│ └──────────────────┘    ┆    └──────────────────┘                    │
├──────────────────────────────────────────────────────────────────────┤
│ Question 3 of 5 · Category                              ◯ 18 sec    │  question card
│ CHOOSE THE BEST ANSWER                                               │
│ Which particle carries a negative charge in an atom?                │
│ [A Proton          ]  [B Neutron         ]                           │
│ [C Electron  Selected] [D Photon          ]                          │
│ [Arjun · Answer locked]              [footer note]                   │
└──────────────────────────────────────────────────────────────────────┘
```

Future screens compose the same primitives around Roshan's contract (#3); the UI must never become the source of truth for scores, answers or deadlines.

### 7.2 Component specifications

| Component                | Props / variants                                                                                               | Visual & interaction rules                                                                                                                                                                                                                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **PlayerScoreCard**      | `name`, `score`, `avatarSrc?`, `align left/right`, `state waiting/active/answered/disconnected`, `isLeader?`   | Mirrored layout for left/right players; 56px avatar; mono score with `pts`; colored state dot + text label; leader gets gold trophy + "Leading" + gold score; accessible `article` label includes formatted score and leading state.                                                                                                |
| **OpponentStatus**       | `name`, `status waiting/answering/answered/disconnected/reconnecting`                                          | Compact pill with xs avatar and icon+text status; reconnecting icon spins unless reduced motion; `role="status"`.                                                                                                                                                                                                                   |
| **CountdownTimer**       | `secondsRemaining`, `totalSeconds`, `label?`, `size sm/md/lg`                                                  | SVG ring + tabular number. Urgency from ratio: calm (> 0.5) Arc Blue; warning (≤ 0.5) Laurel Gold; urgent (≤ 0.2) coral; expired (≤ 0) muted with "Time's up". `role="timer"`; `aria-label` includes remaining seconds or "time is up"; **no internal interval**.                                                                   |
| **QuestionCard**         | `questionNumber`, `totalQuestions`, `prompt`, `category?`, `eyebrow?`, `timer?`, `footer?`, children           | Section labelled by prompt `h2`; counter "Question N of M" + category pill; timer slot; options in a labelled group; 2-column options at ≥ 768px, 1 column below; footer slot for opponent status/notes.                                                                                                                            |
| **AnswerOption**         | `label` (A–D), `text`, `state default/selected/correct/incorrect/disabled`, `onSelect?`, `disabled?`           | Native button; key tile (decorative) + answer text + text tags (`Selected`, `Correct`, `Incorrect`). Selected uses Arc Blue border/soft fill + `aria-pressed="true"`; correct uses success; incorrect uses danger; disabled dims without implying correctness. Without `onSelect` it renders disabled for static previews.          |
| **MatchStatusIndicator** | `phase waiting/starting/live/reconnecting/completed/error`, `label?`                                           | `Badge`-based status: neutral waiting, primary starting, accent live, warning reconnecting, gold completed, danger error. `role="status"`, text label always visible.                                                                                                                                                               |
| **ConnectionStatus**     | `status connected/reconnecting/offline`, `label?`                                                              | Tinted pill with Wi-Fi / refresh / Wi-Fi-off icon and text; `role="status" aria-live="polite"`.                                                                                                                                                                                                                                     |
| **MatchResultCard**      | `outcome win/loss/draw`, `player`, `opponent` (`name`, `score`), `category?`, `xpEarned?`, `note?`, `actions?` | Top border + eyebrow tone by outcome (gold victory, blue defeat, teal draw). Headline, explanatory note, optional XP chip (sr-only "120 XP earned", visible `+120`), split scoreboard with gold winner side + "Winner" tag only for win/loss, hidden VS axis on mobile. Winning and losing are never signaled by red error styling. |

### 7.3 Live-state integration rules (future work)

- State comes from the server snapshot/events defined in Roshan's approved contract (#3); components receive derived props through a match state machine (SD-110).
- Countdown displays derive from server deadlines and clock offset. When local display reaches zero the UI shows "Time's up" and waits for the server's resolution event — it never decides expiry or correctness.
- Answer selection is local UI until submitted; `selected` must not imply correctness. Server acknowledgements and resolution events drive `correct`, `incorrect`, score updates and completion.
- Reconnect shows `ConnectionStatus` + `MatchStatusIndicator.phase="reconnecting"` and replaces state from a fresh snapshot. Duplicate/late events must be ignored via contract sequence/version rules.
- Result cards render only official completion payloads; XP appears only if progression delivers it (#4). The frontend never computes winners, scores or XP.
- Live-match components must avoid full-page re-renders on every timer tick: isolate ticking values in a small subscriber component/hook.

## 8. Responsive and accessibility conventions

### Responsive behaviour

- **Shell:** persistent sidebar (264px) at ≥ 1024px; below 1024px the sidebar is replaced by a header menu button and a left drawer (min(19.5rem, 88vw)) with backdrop. The drawer and header are present in the DOM; visibility switches via CSS breakpoints, and drawer state closes on navigation, Escape or backdrop click.
- **Content:** `PageContainer` caps width at 78rem and uses fluid padding (`clamp`); wide reference tables become auto-fit grids; question options drop from two columns to one below 768px; duel scoreboard and result scoreboard stack vertically below 768px/600px respectively; modal becomes a bottom-anchored sheet below 768px.
- **Touch targets:** medium buttons/controls are 44px; compact 40px controls are limited to dense desktop toolbars. Option buttons are at least 56px tall. Icon-only controls are 40–44px square.
- **Overflow:** long names/answers wrap; body chooses `text-wrap: balance` only on headings; code/tokens wrap with `overflow-wrap: anywhere`; no fixed-width containers cause horizontal page scroll. Menus constrain to viewport (`calc(100vw - 2rem)`).

### Accessibility conventions

- **Landmarks & headings:** skip link → sidebar/nav + header → `<main id="main-content" tabIndex={-1}>` → one `<h1>` per page; section headings `<h2>`; component titles `<h3>`.
- **Routing:** route change updates `document.title` from route handle metadata and moves focus to `<main>`; initial load does not steal focus. Sidebar/drawer use `NavLink` with `aria-current="page"`.
- **Keyboard:** all controls are native buttons/links/inputs. Modal traps Tab/Shift+Tab, closes on Escape/backdrop and restores focus. Dropdown supports Arrow keys, Home/End, Escape, Tab and type-safe selection via Enter/Space. Tabs support roving tabindex and Left/Right/Home/End. Drawer traps focus and closes on Escape.
- **Focus visibility:** global 2px Laurel Gold outline at 2px offset on `:focus-visible`; input wrappers show a gold outline + primary border on `:focus-within`.
- **Forms:** visible `<label htmlFor>`, hint association, error association, `aria-invalid`, `aria-errormessage`, focusable native input; errors announced with `role="alert"`.
- **Announcements:** `Spinner` (`role="status"`), `ConnectionsStatus`/`MatchStatusIndicator`/`OpponentStatus` (`role="status"`), `ErrorState`/danger toast/field errors (`role="alert"`), polite toast region for other tones. Live-match UI should avoid announcing every countdown tick; announce phase changes and submissions only.
- **Color independence:** every state pairs color with text (and often an icon): "Selected", "Correct", "Incorrect", "Connected", "Reconnecting…", "Time's up", "Winner", "Leading".
- **Reduced motion:** global override in `base.css` plus component-level fallbacks for spinner, skeleton shimmer, progress, modal/drawer/toast/menu entrances and rotating reconnect icons.
- **Images:** meaningful images need `alt`; decorative icons are `aria-hidden`; avatars fall back to named initials when an image is missing or fails.

## 9. Testing and verification

- **Unit/component tests:** colocated Vitest + React Testing Library suites cover every primitive's visible behavior, roles, keyboard paths and edge states; gameplay components and the static preview are covered separately.
- **Router/shell tests:** overview rendering, document title, route focus, skip link, current nav state, drawer focus/escape/navigation, lazy routes, not-found page, design-system tab/modal/toast integration; FE-002 adds auth/admin guard, safe return-path, layout/logout and route-error-boundary suites.
- **Current evidence (Arena game experience branch):** 23 test files / 114 tests passing (`npm run test`), strict TypeScript, ESLint zero warnings, production build (`npm run build`). Arena browser QA (Chrome DevTools Protocol, 20/20 checks, zero console errors, zero horizontal overflow at 1440×1000 desktop and 390×844 mobile) is captured in [`docs/project-management/evidence/arena-experience/`](../project-management/evidence/arena-experience/) with 18 screenshots: `arena-home-desktop.png`, `arena-home-desktop-full.png`, `arena-home-mobile.png`, `arena-home-duel-mobile.png`, `arena-home-duel-won-desktop.png`, `arena-home-duel-won-mobile.png`, `arena-navigation-drawer-mobile.png`, `practice-lobby-desktop.png`, `practice-lobby-mobile.png`, `practice-battle-desktop.png`, `practice-battle-mobile.png`, `practice-feedback-desktop.png`, `practice-feedback-mobile.png`, `practice-result-desktop.png`, `practice-result-desktop-full.png`, `arena-ladder-desktop.png`, `arena-ladder-mobile.png`, `arena-ladder-mobile-full.png`.
- **Prior evidence:** FE-002 browser QA (Chrome DevTools Protocol, 41/41 checks, zero console errors, zero horizontal overflow at 1440×1000 desktop and 390×844 mobile) is captured in [`docs/project-management/evidence/fe-002/`](../project-management/evidence/fe-002/) with screenshots for public, login placeholder, player, admin, forbidden and loading states. UI-ARCH-001 browser evidence (Chrome DevTools device emulation, zero console errors, zero horizontal overflow at 390px / 768px / 1440px) is captured in [`docs/project-management/evidence/ui-arch-001/`](../project-management/evidence/ui-arch-001/) and the UI-ARCH-001 pull request:
  - `overview-desktop.png`, `overview-tablet.png`, `overview-mobile.png`, `navigation-drawer-mobile.png`
  - `design-tokens-desktop.png`, `design-components-desktop.png`, `design-feedback-desktop.png`, `design-modal-desktop.png`
  - `duel-preview-desktop.png`, `duel-states-desktop.png`, `duel-results-desktop.png`, `duel-preview-mobile.png`
- **What tests cannot prove visually:** contrast was verified numerically; responsive layout and focus visibility were also checked in a real browser (see PR evidence). Future feature PRs must re-verify new screens at desktop/laptop/tablet widths.

## 10. Extension guide

1. **New feature slice:** create `apps/web/src/features/<feature>/` with `components/`, `hooks/` and tests only when needed; compose pages from `components/ui` and `PageContainer`.
2. **New visual need:** first look for an existing primitive or token. If a new token is required, add it to `tokens.css` with semantic naming and a verified contrast entry here.
3. **New icon:** add a 24×24 stroke glyph to `ICON_GLYPHS` in `components/ui/Icon.tsx` with a semantic name; keep `aria-hidden` unless standalone meaning is needed.
4. **Overlays:** reuse `Modal`/`Dropdown`; do not hand-roll focus traps. For new dialog-like surfaces, reuse `useFocusTrap`.
5. **Providers:** `SessionProvider` (FE-002) accepts an injected `SessionAdapter` in `app/providers/AppProviders.tsx`; issue #7 supplies the real adapter and TanStack Query provider, and Phase 3 adds the Socket provider. Keep providers split so high-frequency match state does not re-render the shell.
6. **Routing & guards:** route groups, `AuthenticationGuard`, `AdminGuard` and safe `/login?next=` handling are implemented in `app/router/routes.tsx` and `app/guards/` (FE-002). Extend guard tests with `TestSessionProvider` and keep the session adapter boundary documented in [route-guards-and-session.md](route-guards-and-session.md).
7. **Services:** create `services/` and `lib/` when #7 introduces the centralized API client; no component should call `fetch` or create sockets directly.
8. **Light theme:** add semantic overrides under `[data-theme='light']`, verify contrast pairs, and extend gallery/QA evidence; keep dark as default until product approves theme switching.
9. **Storybook:** intentionally not added in this task to avoid extra tooling; `/design` is the living reference. Revisit only if component count and team workflow justify it.
10. **Do not:** introduce Tailwind/CSS-in-JS alongside CSS Modules, duplicate button/input/modal implementations, hardcode hex values, or couple presentational gameplay components to sockets/timers.

## 11. Known limitations (after UI-ARCH-001 + FE-002 + Arena experience)

- No real authentication, API calls, Socket.IO client or official live scoring/XP is implemented yet. `/profile`, `/login` and `/admin*` remain explicit placeholders; `/leaderboard` shows clearly labelled sample standings; `/design` is the component gallery.
- `/` and `/play` are interactive game experiences, but the hero duel and Practice Arena timer/rival/scoring/results run **locally in browser state only** and are labelled as a local demo. Live duels wire to Roshan's approved contract (#3) in Phase 3 and must preserve server authority (ADR-0002).
- Route layouts and access guards are implemented (FE-002), but production uses an honest `unconfigured` session adapter until issue #7 supplies the real session adapter; session state never comes from fake users or local role flags.
- `ProfilePreview` is session-driven and renders the real principal from the injected adapter; it shows nothing invented when no authenticated session exists.
- Tabs support horizontal orientation only; theme switching is not implemented yet; no Storybook or virtualization layer was added.
- Gameplay components consume presentational props; wiring them to Roshan's contract (#3) happens in Phase 3 and must preserve the invariants above.
