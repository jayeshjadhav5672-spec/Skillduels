import { cx } from '@/utils/cx'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonStyleOptions {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  iconOnly?: boolean
}

export function buttonClassName(
  {
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    iconOnly = false,
  }: ButtonStyleOptions = {},
  extra?: string,
): string {
  return cx(
    styles.button,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    iconOnly && styles.iconOnly,
    extra,
  )
}
