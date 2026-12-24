import { Link } from 'react-router'
import { cx } from '@/utils/cx'
import styles from './BrandMark.module.css'

export interface BrandMarkProps {
  onNavigate?: () => void
  className?: string
}

/**
 * SkillDuels identity: two opposing brackets around a dotted duel axis.
 */
export function BrandMark({ onNavigate, className }: BrandMarkProps) {
  return (
    <Link
      to="/"
      onClick={onNavigate}
      className={cx(styles.brand, className)}
      aria-label="SkillDuels home"
    >
      <svg viewBox="0 0 40 40" className={styles.mark} aria-hidden="true" focusable="false">
        <rect className={styles.backplate} x="1" y="1" width="38" height="38" rx="11" />
        <path className={styles.bracketBlue} d="M17.5 11.5 9.5 20l8 8.5" />
        <path className={styles.bracketGold} d="m22.5 11.5 8 8.5-8 8.5" />
        <path className={styles.axis} d="M20 15.5v9" strokeDasharray="1 3.6" />
      </svg>
      <span className={styles.wordmark}>
        <span className={styles.name}>
          Skill<span className={styles.nameAccent}>Duels</span>
        </span>
        <span className={styles.tagline}>Competitive learning</span>
      </span>
    </Link>
  )
}
