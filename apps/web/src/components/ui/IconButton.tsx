import { forwardRef, type ReactNode } from 'react'
import { Button, type ButtonProps } from './Button'

export interface IconButtonProps extends Omit<
  ButtonProps,
  'children' | 'leftIcon' | 'rightIcon' | 'iconOnly' | 'aria-label'
> {
  /** Accessible name for the icon-only control. */
  label: string
  icon: ReactNode
}

/**
 * Square, icon-only button that always carries an accessible label.
 */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, variant = 'ghost', size = 'md', ...rest },
  ref,
) {
  return (
    <Button
      {...rest}
      ref={ref}
      variant={variant}
      size={size}
      iconOnly
      leftIcon={icon}
      aria-label={label}
    />
  )
})
