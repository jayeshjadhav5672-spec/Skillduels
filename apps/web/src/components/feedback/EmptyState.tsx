import type { ReactNode } from 'react'
import { cx } from '@/utils/cx'
import { Icon, type IconName } from '@/components/ui/Icon'
import styles from './EmptyState.module.css'

export interface EmptyStateProps {
  title: string
  description?: ReactNode
  icon?: IconName
  action?: ReactNode
  className?: string
}

export function EmptyState({
  title,
  description,
  icon = 'spark',
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cx(styles.root, className)}>
      <span className={styles.icon} aria-hidden="true">
        <Icon name={icon} size={24} />
      </span>
      <h3 className={styles.title}>{title}</h3>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  )
}
