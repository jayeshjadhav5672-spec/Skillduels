import type { HTMLAttributes } from 'react'
import { cx } from '@/utils/cx'
import styles from './ProgressBar.module.css'

export type ProgressTone = 'primary' | 'secondary' | 'accent'
export type ProgressSize = 'sm' | 'md'

export interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> {
  label: string
  value?: number
  max?: number
  showValue?: boolean
  tone?: ProgressTone
  size?: ProgressSize
  valueFormatter?: (value: number, max: number) => string
}

function defaultFormatter(value: number, max: number): string {
  const percentage = Math.round(Math.min(1, Math.max(0, value / max)) * 100)
  return `${percentage}%`
}

export function ProgressBar({
  label,
  value,
  max = 100,
  showValue = false,
  tone = 'primary',
  size = 'md',
  valueFormatter = defaultFormatter,
  className,
  ...rest
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100
  const clampedValue = value === undefined ? undefined : Math.min(safeMax, Math.max(0, value))
  const isIndeterminate = clampedValue === undefined
  const percentage = isIndeterminate ? 0 : (clampedValue / safeMax) * 100
  const formattedValue =
    clampedValue === undefined ? undefined : valueFormatter(clampedValue, safeMax)

  return (
    <div {...rest} className={cx(styles.root, styles[tone], className)}>
      <div className={styles.meta}>
        <span className={styles.label}>{label}</span>
        {showValue && formattedValue ? (
          <span className={styles.value}>{formattedValue}</span>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clampedValue}
        aria-valuetext={formattedValue}
        className={cx(styles.track, styles[size], isIndeterminate && styles.indeterminate)}
      >
        <div
          className={styles.fill}
          style={isIndeterminate ? undefined : { width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}
