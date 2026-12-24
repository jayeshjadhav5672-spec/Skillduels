import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '@/utils/cx'
import styles from './PageContainer.module.css'

export type PageContainerSize = 'default' | 'wide' | 'narrow'

export interface PageContainerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode
  eyebrow?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  size?: PageContainerSize
}

export function PageContainer({
  title,
  eyebrow,
  description,
  actions,
  size = 'default',
  className,
  children,
  ...rest
}: PageContainerProps) {
  return (
    <div {...rest} className={cx(styles.container, styles[size], className)}>
      <header className={styles.header}>
        <div className={styles.headingGroup}>
          {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
          <h1 className={styles.title}>{title}</h1>
          {description ? <p className={styles.description}>{description}</p> : null}
        </div>
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </header>
      <div className={styles.content}>{children}</div>
    </div>
  )
}
