import type { ReactNode } from 'react'
import { cx } from '@/utils/cx'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import styles from './ErrorState.module.css'

export interface ErrorStateProps {
  title?: string
  description?: ReactNode
  onRetry?: () => void
  retryLabel?: string
  action?: ReactNode
  referenceId?: string
  className?: string
}

export function ErrorState({
  title = 'Something went wrong',
  description = "We couldn't load this view. Try again, or come back in a moment.",
  onRetry,
  retryLabel = 'Try again',
  action,
  referenceId,
  className,
}: ErrorStateProps) {
  return (
    <div role="alert" className={cx(styles.root, className)}>
      <span className={styles.icon} aria-hidden="true">
        <Icon name="alert" size={22} />
      </span>
      <div className={styles.content}>
        <h3 className={styles.title}>{title}</h3>
        {description ? <p className={styles.description}>{description}</p> : null}
        {referenceId ? <p className={styles.reference}>Reference: {referenceId}</p> : null}
        {onRetry || action ? (
          <div className={styles.actions}>
            {onRetry ? (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Icon name="refresh" size={16} />}
                onClick={onRetry}
              >
                {retryLabel}
              </Button>
            ) : null}
            {action}
          </div>
        ) : null}
      </div>
    </div>
  )
}
