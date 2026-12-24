import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from '@/utils/cx'
import { Icon } from './Icon'
import styles from './Input.module.css'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string
  hint?: string
  error?: string
  leadingIcon?: ReactNode
  trailingSlot?: ReactNode
  inputSize?: 'sm' | 'md'
  containerClassName?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    hint,
    error,
    leadingIcon,
    trailingSlot,
    inputSize = 'md',
    containerClassName,
    className,
    disabled,
    ...rest
  },
  ref,
) {
  const reactId = useId()
  const inputId = id ?? `input-${reactId}`
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cx(styles.field, containerClassName)}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <div
        className={cx(
          styles.control,
          inputSize === 'sm' && styles.controlSm,
          Boolean(error) && styles.controlError,
          disabled && styles.controlDisabled,
        )}
      >
        {leadingIcon ? (
          <span className={styles.leadingIcon} aria-hidden="true">
            {leadingIcon}
          </span>
        ) : null}
        <input
          {...rest}
          ref={ref}
          id={inputId}
          disabled={disabled}
          className={cx(styles.input, className)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          aria-errormessage={errorId}
        />
        {trailingSlot ? <span className={styles.trailingSlot}>{trailingSlot}</span> : null}
      </div>
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error} role="alert">
          <Icon name="alert" size={14} className={styles.errorIcon} />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  )
})
