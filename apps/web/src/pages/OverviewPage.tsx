import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Card } from '@/components/ui/Card'
import { Icon, type IconName } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'
import { CountdownTimer } from '@/features/gameplay/components/CountdownTimer'
import { MatchStatusIndicator } from '@/features/gameplay/components/MatchStatusIndicator'
import { OpponentStatus } from '@/features/gameplay/components/OpponentStatus'
import { PlayerScoreCard } from '@/features/gameplay/components/PlayerScoreCard'
import { cx } from '@/utils/cx'
import styles from './OverviewPage.module.css'

interface Pillar {
  index: string
  kicker: string
  title: string
  body: string
  icon: IconName
  iconClassName?: string
}

const PILLARS: Pillar[] = [
  {
    index: '01',
    kicker: 'Focus',
    title: 'Cerebral, not arcade.',
    body: 'Ink-navy surfaces and expressive display type create a varsity-arena mood without neon clutter. Competition feels sharp, studious and modern.',
    icon: 'spark',
  },
  {
    index: '02',
    kicker: 'Clarity',
    title: 'A scoreboard you can read.',
    body: 'Arc Blue marks actions, Laurel Gold marks achievement and focus, Rally Teal marks live progress. Every interactive state pairs color with text.',
    icon: 'leaderboard',
    iconClassName: styles.pillarIconGold,
  },
  {
    index: '03',
    kicker: 'Composure',
    title: 'Built for pressure.',
    body: 'Mirrored player plates, tabular numerals and explicit waiting, connection and expiry states keep players oriented while the clock runs.',
    icon: 'timer',
    iconClassName: styles.pillarIconTeal,
  },
]

const LEDGER_ROWS = [
  {
    index: '01',
    title: 'Design tokens',
    body: 'Ink-navy surfaces, Arc Blue actions, Laurel Gold focus and achievement, Rally Teal live signals. Text and control pairs are contrast-verified against every surface.',
    meta: 'styles/tokens.css',
  },
  {
    index: '02',
    title: 'UI primitives & feedback',
    body: 'Seventeen reusable components with typed props, keyboard support and component tests — from buttons and inputs to modals, dropdowns, tabs, alerts, toasts and empty/error states.',
    meta: 'components/ui · feedback',
  },
  {
    index: '03',
    title: 'Responsive application shell',
    body: 'Sidebar navigation on desktop and laptop, an accessible drawer on tablet and mobile, skip link, route titles and focus management on navigation.',
    meta: 'app · components/layout',
  },
  {
    index: '04',
    title: 'Duel interface components',
    body: 'Static score plates, countdown ring, question card, answer states, connection and match signals, and an official result card — ready for approved Socket.IO events.',
    meta: 'features/gameplay · preview',
  },
]

const TEASER_POINTS = [
  'Server-authoritative scores and deadlines, never calculated on the client.',
  'Countdown states for calm, warning, urgent and expired moments.',
  'Official victory, defeat and draw cards with optional XP reporting.',
]

export default function OverviewPage() {
  return (
    <PageContainer
      eyebrow="Phase 1 · Frontend foundation"
      title="The arena floor is set."
      description="SkillDuels now has one shared visual language, accessible primitives and a static duel interface — ready for authentication, approved contracts and feature screens."
      actions={
        <>
          <ButtonLink to="/play" leftIcon={<Icon name="duel" size={18} />}>
            Preview the duel UI
          </ButtonLink>
          <ButtonLink to="/design" variant="secondary" leftIcon={<Icon name="design" size={18} />}>
            Explore the design system
          </ButtonLink>
        </>
      }
    >
      <div className={styles.stack}>
        <section aria-labelledby="pillars-heading">
          <div className={styles.sectionHead}>
            <p className={styles.sectionEyebrow}>Design pillars</p>
            <h2 id="pillars-heading" className={styles.sectionTitle}>
              Built to feel like a real contest.
            </h2>
          </div>
          <div className={styles.pillars}>
            {PILLARS.map((pillar, position) => (
              <Card
                key={pillar.index}
                variant={position === 1 ? 'raised' : 'default'}
                padding="lg"
                className={styles.pillar}
              >
                <div className={styles.pillarTop}>
                  <span className={cx(styles.pillarIcon, pillar.iconClassName)} aria-hidden="true">
                    <Icon name={pillar.icon} size={22} />
                  </span>
                  <span className={styles.pillarIndex} aria-hidden="true">
                    {pillar.index}
                  </span>
                </div>
                <p className={styles.pillarKicker}>{pillar.kicker}</p>
                <h3 className={styles.pillarTitle}>{pillar.title}</h3>
                <p className={styles.pillarBody}>{pillar.body}</p>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="ledger-heading">
          <Card padding="none" className={styles.ledger}>
            <div className={styles.ledgerHead}>
              <div>
                <p className={styles.sectionEyebrow}>Foundation ledger</p>
                <h2 id="ledger-heading" className={styles.ledgerTitle}>
                  Four layers, one arena.
                </h2>
              </div>
              <Badge tone="primary" size="md" dot>
                Phase 1 foundation
              </Badge>
            </div>
            <ol className={styles.ledgerList}>
              {LEDGER_ROWS.map((row) => (
                <li key={row.index} className={styles.ledgerRow}>
                  <span className={styles.ledgerIndex} aria-hidden="true">
                    {row.index}
                  </span>
                  <div>
                    <h3 className={styles.ledgerRowTitle}>{row.title}</h3>
                    <p className={styles.ledgerRowText}>{row.body}</p>
                  </div>
                  <span className={styles.ledgerMeta}>{row.meta}</span>
                </li>
              ))}
            </ol>
          </Card>
        </section>

        <section aria-labelledby="teaser-heading">
          <Card variant="raised" padding="lg" className={styles.teaser}>
            <div>
              <p className={styles.sectionEyebrow}>Gameplay UI · Static preview</p>
              <h2 id="teaser-heading" className={styles.teaserTitle}>
                A live duel, mapped for calm under pressure.
              </h2>
              <p className={styles.teaserText}>
                The scoreboard, countdown and answer states are built as presentational components.
                They will consume Roshan&apos;s approved Socket.IO contract — the client never
                becomes a second game engine.
              </p>
              <ul className={styles.teaserList}>
                {TEASER_POINTS.map((point) => (
                  <li key={point}>
                    <Icon name="checkCircle" size={16} />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className={styles.teaserActions}>
                <ButtonLink to="/play" leftIcon={<Icon name="duel" size={18} />}>
                  Open duel preview
                </ButtonLink>
                <ButtonLink
                  to="/design"
                  variant="secondary"
                  leftIcon={<Icon name="design" size={18} />}
                >
                  Explore components
                </ButtonLink>
              </div>
            </div>

            <div className={styles.teaserBoard} aria-label="Static duel scoreboard preview">
              <div className={styles.teaserBoardTop}>
                <MatchStatusIndicator phase="live" />
                <Badge tone="neutral" size="sm">
                  Preview
                </Badge>
              </div>
              <div className={styles.teaserPlates}>
                <PlayerScoreCard name="Maya Chen" score={240} state="active" isLeader />
                <PlayerScoreCard name="Arjun Patel" score={180} align="right" state="answered" />
              </div>
              <div className={styles.teaserBoardBottom}>
                <OpponentStatus name="Arjun Patel" status="answered" />
                <CountdownTimer secondsRemaining={18} totalSeconds={30} size="sm" />
              </div>
              <p className={styles.teaserCaption}>
                Static preview components — no live data, sockets or timer logic.
              </p>
            </div>
          </Card>
        </section>
      </div>
    </PageContainer>
  )
}
