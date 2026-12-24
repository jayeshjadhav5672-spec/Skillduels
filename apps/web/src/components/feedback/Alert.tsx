import type { ReactNode } from 'react'
import { cx } from '@/utils/cx'
import { Icon, type IconName } from '@/components/ui/Icon'
import styles from './Alert.module.css'

export type AlertTone = 'info' | 'success' | 'warning' | 'danger'

export interface AlertProps {
  tone?: AlertTone
  title: string
  children?: ReactNode
  action?: ReactNode
  onDismiss?: () => void
  dismissLabel?: string
  className?: string
  role?: 'alert' | 'status'
}

const TONE_META: Record<AlertTone, { icon: IconName; role: 'alert' | 'status' }> = {
  info: { icon: 'info', role: 'status' },
  success: { icon: 'checkCircle', role: 'status' },
  warning: { icon: 'alert', role: 'alert' },
  danger: { icon: 'alert', role: 'alert' },
}

/**
 * Inline banner for persistent contextual feedback. Use Toast for transient
 * confirmations and ErrorState for view-level failures.
 */
export function Alert({
  tone = 'info',
  title,
  children,
  action,
  onDismiss,
  dismissLabel = 'Dismiss alert',
  className,
  role,
}: AlertProps) {
  const meta = TONE_META[tone]

  return (
    <div role={role ?? meta.role} className={cx(styles.alert, styles[tone], className)}>
      <span className={styles.icon} aria-hidden="true">
        <Icon name={meta.icon} size={18} />
      </span>
      <div className={styles.content}>
        <p className={styles.title}>{title}</p>
        {children ? <div className={styles.body}>{children}</div> : null}
        {action ? <div className={styles.action}>{action}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          className={styles.dismiss}
          onClick={onDismiss}
          aria-label={dismissLabel}
        >
          <Icon name="close" size={16} />
        </button>
      ) : null}
    </div>
  )
}
