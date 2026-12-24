import { useId, type ReactNode } from 'react'
import { Badge, type BadgeTone } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import styles from './MatchResultCard.module.css'

export type MatchOutcome = 'win' | 'loss' | 'draw'

export interface MatchResultPlayer {
  name: string
  score: number
}

export interface MatchResultCardProps {
  outcome: MatchOutcome
  player: MatchResultPlayer
  opponent: MatchResultPlayer
  category?: string
  xpEarned?: number
  note?: string
  actions?: ReactNode
  className?: string
}

const OUTCOME_META: Record<
  MatchOutcome,
  { label: string; headline: string; tone: BadgeTone; note: string }
> = {
  win: {
    label: 'Victory',
    headline: 'You took the duel.',
    tone: 'secondary',
    note: 'Official scores are final once the server closes the match.',
  },
  loss: {
    label: 'Defeat',
    headline: 'Your opponent edged this one.',
    tone: 'neutral',
    note: 'Review the round and come back sharper.',
  },
  draw: {
    label: 'Draw',
    headline: 'Dead even on the board.',
    tone: 'accent',
    note: 'Neither player broke the tie.',
  },
}

export function MatchResultCard({
  outcome,
  player,
  opponent,
  category,
  xpEarned,
  note,
  actions,
  className,
}: MatchResultCardProps) {
  const headingId = useId()
  const meta = OUTCOME_META[outcome]
  const playerWon = outcome === 'win'
  const opponentWon = outcome === 'loss'

  return (
    <section aria-labelledby={headingId} className={cx(styles.card, styles[outcome], className)}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Official result</p>
          <p className={styles.sub}>Match complete{category ? ` · ${category}` : ''}</p>
        </div>
        <Badge tone={meta.tone} size="md" dot>
          {meta.label}
        </Badge>
      </header>

      <div className={styles.headlineRow}>
        <div>
          <h2 id={headingId} className={styles.headline}>
            {meta.headline}
          </h2>
          <p className={styles.note}>{note ?? meta.note}</p>
        </div>
        {xpEarned !== undefined ? (
          <div className={styles.xp}>
            <span className="sr-only">{xpEarned.toLocaleString('en-US')} XP earned</span>
            <span className={styles.xpValue} aria-hidden="true">
              +{xpEarned.toLocaleString('en-US')}
            </span>
            <span className={styles.xpLabel} aria-hidden="true">
              XP earned
            </span>
          </div>
        ) : null}
      </div>

      <div className={styles.scoreboard}>
        <div className={cx(styles.side, playerWon && styles.winner)}>
          <div className={styles.sideTop}>
            <span className={styles.sideRole}>You</span>
            {playerWon ? (
              <span className={styles.winnerTag}>
                <Icon name="trophy" size={14} />
                Winner
              </span>
            ) : null}
          </div>
          <p className={styles.playerName}>{player.name}</p>
          <p className={styles.playerScore}>
            {player.score.toLocaleString('en-US')}
            <span className={styles.pts}>pts</span>
          </p>
        </div>

        <div className={styles.axis} aria-hidden="true">
          <span className={styles.vs}>VS</span>
        </div>

        <div className={cx(styles.side, styles.sideRight, opponentWon && styles.winner)}>
          <div className={styles.sideTop}>
            <span className={styles.sideRole}>Opponent</span>
            {opponentWon ? (
              <span className={styles.winnerTag}>
                <Icon name="trophy" size={14} />
                Winner
              </span>
            ) : null}
          </div>
          <p className={styles.playerName}>{opponent.name}</p>
          <p className={styles.playerScore}>
            {opponent.score.toLocaleString('en-US')}
            <span className={styles.pts}>pts</span>
          </p>
        </div>
      </div>

      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </section>
  )
}
