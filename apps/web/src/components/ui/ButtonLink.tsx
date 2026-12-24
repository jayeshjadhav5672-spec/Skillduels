import type { ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { buttonClassName, type ButtonStyleOptions } from './Button.styles'
import styles from './Button.module.css'

export interface ButtonLinkProps extends LinkProps, ButtonStyleOptions {
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

/**
 * Router-aware link styled with the Button visual contract.
 * Use for navigation actions; use Button for commands.
 */
export function ButtonLink({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  leftIcon,
  rightIcon,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link {...rest} className={buttonClassName({ variant, size, fullWidth }, className)}>
      {leftIcon ? (
        <span className={styles.icon} aria-hidden="true">
          {leftIcon}
        </span>
      ) : null}
      {children}
      {rightIcon ? (
        <span className={styles.icon} aria-hidden="true">
          {rightIcon}
        </span>
      ) : null}
    </Link>
  )
}
