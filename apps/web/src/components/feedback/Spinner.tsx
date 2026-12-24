import { cx } from '@/utils/cx'
import styles from './Spinner.module.css'

export type SpinnerSize = 'sm' | 'md' | 'lg'

export interface SpinnerProps {
  size?: SpinnerSize
  label?: string
  showLabel?: boolean
  decorative?: boolean
  className?: string
}

export function Spinner({
  size = 'md',
  label = 'Loading',
  showLabel = false,
  decorative = false,
  className,
}: SpinnerProps) {
  if (decorative) {
    return (
      <span className={cx(styles.spinner, styles[size], className)} aria-hidden="true">
        <span className={styles.ring} />
      </span>
    )
  }

  return (
    <span role="status" className={cx(styles.spinner, styles[size], className)}>
      <span className={styles.ring} aria-hidden="true" />
      {showLabel ? (
        <span className={styles.label}>{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  )
}
