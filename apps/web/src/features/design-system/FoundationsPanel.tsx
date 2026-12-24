import { Card, CardHeader } from '@/components/ui/Card'
import { cx } from '@/utils/cx'
import shared from './showcase.module.css'
import styles from './FoundationsPanel.module.css'

interface ColorToken {
  token: string
  name: string
  usage: string
}

const COLOR_TOKENS: ColorToken[] = [
  { token: '--color-bg-canvas', name: 'Canvas', usage: 'Application background' },
  { token: '--color-bg-surface', name: 'Surface', usage: 'Cards, sidebar, sheets' },
  { token: '--color-bg-surface-raised', name: 'Raised', usage: 'Elevated panels, active items' },
  { token: '--color-bg-inset', name: 'Inset', usage: 'Inputs, wells, preview boards' },
  { token: '--color-border-default', name: 'Border', usage: 'Structure and dividers' },
  { token: '--color-border-strong', name: 'Border strong', usage: 'Control outlines (3:1+)' },
  { token: '--color-text-primary', name: 'Text primary', usage: 'Headings and key values' },
  { token: '--color-text-secondary', name: 'Text secondary', usage: 'Body copy and labels' },
  { token: '--color-text-muted', name: 'Text muted', usage: 'Metadata and hints' },
  { token: '--color-primary', name: 'Primary · Arc Blue', usage: 'Primary actions and links' },
  {
    token: '--color-secondary',
    name: 'Secondary · Laurel Gold',
    usage: 'Focus, XP and achievement',
  },
  {
    token: '--color-accent',
    name: 'Accent · Rally Teal',
    usage: 'Live, progress and success cues',
  },
  { token: '--color-success', name: 'Success', usage: 'Correct and completed states' },
  { token: '--color-warning', name: 'Warning', usage: 'Reconnecting and time warnings' },
  { token: '--color-danger', name: 'Danger', usage: 'Errors and destructive actions' },
  { token: '--color-info', name: 'Information', usage: 'Neutral notices and help' },
]

const SPACE_STEPS = ['1', '2', '3', '4', '5', '6', '8', '10', '12', '16']

const RADIUS_TOKENS = [
  { name: 'xs', className: styles.radiusXs },
  { name: 'sm', className: styles.radiusSm },
  { name: 'md', className: styles.radiusMd },
  { name: 'lg', className: styles.radiusLg },
  { name: 'xl', className: styles.radiusXl },
  { name: 'full', className: styles.radiusPill },
]

export function FoundationsPanel() {
  return (
    <div className={shared.stack}>
      <section aria-labelledby="tokens-color-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>Color</p>
          <h2 id="tokens-color-heading" className={shared.title}>
            Semantic palette
          </h2>
          <p className={shared.description}>
            Dark-first ink surfaces with Arc Blue actions, Laurel Gold for focus and achievement,
            and Rally Teal for live signals. Components consume semantic roles — never raw hex
            values. Every body, muted, action and status pair shown here is verified at WCAG AA or
            better in the design-system reference.
          </p>
        </div>
        <ul role="list" className={styles.swatchGrid}>
          {COLOR_TOKENS.map((color) => (
            <li key={color.token} className={styles.swatchItem}>
              <span
                className={styles.swatchChip}
                style={{ backgroundColor: `var(${color.token})` }}
                aria-hidden="true"
              />
              <div className={styles.swatchText}>
                <p className={styles.swatchName}>{color.name}</p>
                <p className={styles.swatchToken}>{color.token}</p>
                <p className={styles.swatchUsage}>{color.usage}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="tokens-type-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>Typography</p>
          <h2 id="tokens-type-heading" className={shared.title}>
            Editorial display, calm body, scoreboard numbers
          </h2>
          <p className={shared.description}>
            Bricolage Grotesque carries personality in headings; Instrument Sans keeps questions and
            controls highly readable; JetBrains Mono makes scores, timers and labels feel like a
            ledger.
          </p>
        </div>
        <Card padding="md">
          <div className={styles.specimenList}>
            <div className={styles.specRow}>
              <div className={styles.specMeta}>
                <span className={styles.specName}>Display</span>
                <span className={styles.specToken}>--font-size-display-xl</span>
              </div>
              <p className={styles.typeDisplay}>Fast minds. Fair fights.</p>
            </div>
            <div className={styles.specRow}>
              <div className={styles.specMeta}>
                <span className={styles.specName}>Page heading</span>
                <span className={styles.specToken}>--font-size-h1</span>
              </div>
              <p className={styles.typePage}>The arena floor is set.</p>
            </div>
            <div className={styles.specRow}>
              <div className={styles.specMeta}>
                <span className={styles.specName}>Section heading</span>
                <span className={styles.specToken}>--font-size-h2</span>
              </div>
              <p className={styles.typeSection}>Built to feel like a real contest.</p>
            </div>
            <div className={styles.specRow}>
              <div className={styles.specMeta}>
                <span className={styles.specName}>Body</span>
                <span className={styles.specToken}>--font-size-body</span>
              </div>
              <p className={styles.typeBody}>
                SkillDuels turns study into a head-to-head contest — clear questions, real stakes
                and progress you can see.
              </p>
            </div>
            <div className={styles.specRow}>
              <div className={styles.specMeta}>
                <span className={styles.specName}>Body small</span>
                <span className={styles.specToken}>--font-size-body-sm</span>
              </div>
              <p className={styles.typeSmall}>
                Supporting copy explains state without competing with the question or the clock.
              </p>
            </div>
            <div className={styles.specRow}>
              <div className={styles.specMeta}>
                <span className={styles.specName}>Label</span>
                <span className={styles.specToken}>--font-size-label</span>
              </div>
              <p className={styles.typeLabel}>Foundation build · Phase 1</p>
            </div>
            <div className={styles.specRow}>
              <div className={styles.specMeta}>
                <span className={styles.specName}>Numeric</span>
                <span className={styles.specToken}>--font-size-numeric-lg</span>
              </div>
              <div className={styles.typeNumeric}>
                <span className={styles.numericScore}>
                  240
                  <span className={styles.numericUnit}>pts</span>
                </span>
                <span className={styles.numericTimer}>00:18</span>
              </div>
            </div>
          </div>
        </Card>
      </section>

      <section aria-labelledby="tokens-space-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>Space, shape & motion</p>
          <h2 id="tokens-space-heading" className={shared.title}>
            A 4px rhythm and restrained depth
          </h2>
          <p className={shared.description}>
            Spacing steps keep dense game moments readable. Radii, shadows and durations are
            tokenized so new screens inherit the same calm, polished feel.
          </p>
        </div>
        <div className={shared.grid2}>
          <Card padding="md">
            <CardHeader
              eyebrow="Spacing"
              title="4px base scale"
              description="Spacing tokens run from 4px to 96px; the bars below match each token's real width."
            />
            <ul role="list" className={styles.spaceList}>
              {SPACE_STEPS.map((step) => (
                <li key={step} className={styles.spaceRow}>
                  <span className={styles.spaceLabel}>--space-{step}</span>
                  <span
                    className={styles.spaceBar}
                    style={{ width: `var(--space-${step})` }}
                    aria-hidden="true"
                  />
                </li>
              ))}
            </ul>
            <p className={cx(shared.note, styles.labelSpaced)}>
              Layout tokens: sidebar 264px, header 68px, controls 40 / 44 / 52px. Breakpoints:
              mobile below 768px, tablet 768–1023px, laptop 1024–1279px, desktop 1280px and up.
            </p>
          </Card>

          <Card padding="md">
            <CardHeader
              eyebrow="Shape & motion"
              title="Radius, elevation, tempo"
              description="Soft corners and low-contrast shadows keep focus on content, not decoration."
            />
            <p className={shared.subLabel}>Radius</p>
            <div className={styles.radiusRow}>
              {RADIUS_TOKENS.map((radius) => (
                <div key={radius.name} className={styles.radiusSample}>
                  <span className={cx(styles.radiusTile, radius.className)} aria-hidden="true" />
                  <span className={styles.tickLabel}>{radius.name}</span>
                </div>
              ))}
            </div>

            <p className={cx(shared.subLabel, styles.labelSpaced)}>Elevation</p>
            <div className={styles.shadowRow}>
              <span className={cx(styles.shadowTile, styles.shadowSm)}>sm</span>
              <span className={cx(styles.shadowTile, styles.shadowMd)}>md</span>
              <span className={cx(styles.shadowTile, styles.shadowLg)}>lg</span>
            </div>

            <p className={styles.motionNote}>
              <strong>Motion:</strong> 80ms press, 120ms micro-interactions, 180ms enters, 260ms
              emphasis with the standard curve. Every animation and transition has a reduced-motion
              fallback.
            </p>
          </Card>
        </div>
      </section>
    </div>
  )
}
