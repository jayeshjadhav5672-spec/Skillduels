import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from '@/utils/cx'
import styles from './Card.module.css'

export type CardVariant = 'default' | 'raised' | 'accent' | 'interactive'
export type CardPadding = 'none' | 'sm' | 'md' | 'lg'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  padding?: CardPadding
}

const PADDING_CLASSES: Record<CardPadding, string | undefined> = {
  none: styles.paddingNone,
  sm: styles.paddingSm,
  md: styles.paddingMd,
  lg: styles.paddingLg,
}

export function Card({
  variant = 'default',
  padding = 'md',
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      {...rest}
      className={cx(styles.card, styles[variant], PADDING_CLASSES[padding], className)}
    >
      {children}
    </div>
  )
}

export interface CardHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode
  description?: ReactNode
  eyebrow?: ReactNode
  action?: ReactNode
  titleAs?: 'h2' | 'h3' | 'h4'
}

export function CardHeader({
  title,
  description,
  eyebrow,
  action,
  titleAs: Title = 'h3',
  className,
  ...rest
}: CardHeaderProps) {
  return (
    <div {...rest} className={cx(styles.header, className)}>
      <div className={styles.headerText}>
        {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
        <Title className={styles.title}>{title}</Title>
        {description ? <p className={styles.description}>{description}</p> : null}
      </div>
      {action ? <div className={styles.headerAction}>{action}</div> : null}
    </div>
  )
}
