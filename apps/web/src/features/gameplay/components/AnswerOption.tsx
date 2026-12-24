import { Icon } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import styles from './AnswerOption.module.css'

export type AnswerOptionState = 'default' | 'selected' | 'correct' | 'incorrect' | 'disabled'

export interface AnswerOptionProps {
  label: string
  text: string
  state?: AnswerOptionState
  onSelect?: () => void
  disabled?: boolean
  className?: string
}

const STATE_CLASSES: Record<AnswerOptionState, string | undefined> = {
  default: undefined,
  selected: styles.selected,
  correct: styles.correct,
  incorrect: styles.incorrect,
  disabled: styles.disabled,
}

export function AnswerOption({
  label,
  text,
  state = 'default',
  onSelect,
  disabled = false,
  className,
}: AnswerOptionProps) {
  const isDisabled = disabled || state === 'disabled' || !onSelect
  const pressed = state === 'selected' ? true : state === 'default' ? false : undefined

  return (
    <button
      type="button"
      className={cx(styles.option, STATE_CLASSES[state], className)}
      disabled={isDisabled}
      aria-pressed={pressed}
      onClick={onSelect}
    >
      <span className={styles.key} aria-hidden="true">
        {label}
      </span>
      <span className={styles.text}>{text}</span>{' '}
      {state === 'selected' ? (
        <span className={cx(styles.tag, styles.tagSelected)}>Selected</span>
      ) : null}
      {state === 'correct' ? (
        <span className={cx(styles.tag, styles.tagCorrect)}>
          <Icon name="check" size={14} />
          Correct
        </span>
      ) : null}
      {state === 'incorrect' ? (
        <span className={cx(styles.tag, styles.tagIncorrect)}>
          <Icon name="close" size={14} />
          Incorrect
        </span>
      ) : null}
    </button>
  )
}
