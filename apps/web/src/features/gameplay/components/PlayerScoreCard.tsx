import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import styles from './PlayerScoreCard.module.css'

export type PlayerCardState = 'active' | 'waiting' | 'answered' | 'disconnected'
export type PlayerCardAlign = 'left' | 'right'

export interface PlayerScoreCardProps {
  name: string
  score: number
  avatarSrc?: string
  align?: PlayerCardAlign
  state?: PlayerCardState
  isLeader?: boolean
  className?: string
}

const STATE_LABELS: Record<PlayerCardState, string> = {
  active: 'On the clock',
  waiting: 'Waiting to answer',
  answered: 'Answer locked',
  disconnected: 'Disconnected',
}

export function PlayerScoreCard({
  name,
  score,
  avatarSrc,
  align = 'left',
  state = 'waiting',
  isLeader = false,
  className,
}: PlayerScoreCardProps) {
  const formattedScore = score.toLocaleString('en-US')

  return (
    <article
      className={cx(
        styles.card,
        align === 'right' && styles.right,
        state === 'active' && styles.active,
        state === 'disconnected' && styles.disconnected,
        isLeader && styles.leading,
        className,
      )}
      aria-label={`${name}, ${formattedScore} points${isLeader ? ', leading' : ''}`}
    >
      <Avatar
        name={name}
        src={avatarSrc}
        size="lg"
        status={state === 'disconnected' ? 'offline' : undefined}
      />
      <div className={styles.identity}>
        <div className={styles.nameRow}>
          <h3 className={styles.name}>{name}</h3>
          {isLeader ? (
            <span className={styles.leader}>
              <Icon name="trophy" size={14} />
              Leading
            </span>
          ) : null}
        </div>
        <p className={styles.state} data-state={state}>
          <span className={styles.stateDot} aria-hidden="true" />
          {STATE_LABELS[state]}
        </p>
      </div>
      <p className={styles.score}>
        <span className={styles.scoreValue}>{formattedScore}</span>
        <span className={styles.scoreUnit}>pts</span>
      </p>
    </article>
  )
}
