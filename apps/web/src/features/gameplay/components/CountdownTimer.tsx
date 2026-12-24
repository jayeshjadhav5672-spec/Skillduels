import { cx } from '@/utils/cx'
import styles from './CountdownTimer.module.css'

export type CountdownSize = 'sm' | 'md' | 'lg'

export interface CountdownTimerProps {
  secondsRemaining: number
  totalSeconds: number
  label?: string
  size?: CountdownSize
  className?: string
}

const RADIUS = 42
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/**
 * Presentational countdown ring. It renders whatever values are passed in and
 * runs no timer of its own. In a live match, values are derived from the
 * server-authoritative deadline (ADR-0002) and the client never decides expiry.
 */
export function CountdownTimer({
  secondsRemaining,
  totalSeconds,
  label = 'Time left',
  size = 'md',
  className,
}: CountdownTimerProps) {
  const safeTotal = totalSeconds > 0 ? totalSeconds : 1
  const safeRemaining = Math.max(0, secondsRemaining)
  const ratio = Math.min(1, safeRemaining / safeTotal)
  const displaySeconds = Math.max(0, Math.ceil(safeRemaining))
  const isExpired = safeRemaining <= 0
  const urgency = isExpired
    ? 'expired'
    : ratio <= 0.2
      ? 'urgent'
      : ratio <= 0.5
        ? 'warning'
        : 'calm'
  const dashOffset = CIRCUMFERENCE * (1 - (isExpired ? 0 : ratio))

  return (
    <div
      role="timer"
      aria-label={
        isExpired ? `${label}: time is up` : `${label}: ${displaySeconds} seconds remaining`
      }
      className={cx(styles.root, styles[size], styles[urgency], className)}
      data-urgency={urgency}
    >
      <div className={styles.ringWrap}>
        <svg viewBox="0 0 100 100" className={styles.ring} aria-hidden="true" focusable="false">
          <circle cx="50" cy="50" r={RADIUS} className={styles.track} />
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            className={styles.progress}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className={styles.value} aria-hidden="true">
          <span className={styles.seconds}>{displaySeconds}</span>
          <span className={styles.unit}>sec</span>
        </div>
      </div>
      <span className={styles.label}>{isExpired ? "Time's up" : label}</span>
    </div>
  )
}
