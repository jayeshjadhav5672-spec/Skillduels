import { useId, type ReactNode } from 'react'
import { cx } from '@/utils/cx'
import styles from './QuestionCard.module.css'

export interface QuestionCardProps {
  questionNumber: number
  totalQuestions: number
  prompt: string
  category?: string
  eyebrow?: string
  timer?: ReactNode
  footer?: ReactNode
  children?: ReactNode
  className?: string
}

export function QuestionCard({
  questionNumber,
  totalQuestions,
  prompt,
  category,
  eyebrow = 'Choose the best answer',
  timer,
  footer,
  children,
  className,
}: QuestionCardProps) {
  const promptId = useId()

  return (
    <section aria-labelledby={promptId} className={cx(styles.card, className)}>
      <header className={styles.header}>
        <div className={styles.meta}>
          <p className={styles.counter}>
            Question <strong>{questionNumber}</strong> of {totalQuestions}
          </p>
          {category ? <span className={styles.category}>{category}</span> : null}
        </div>
        {timer ? <div className={styles.timerSlot}>{timer}</div> : null}
      </header>
      <div className={styles.body}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h2 id={promptId} className={styles.prompt}>
          {prompt}
        </h2>
        {children ? (
          <div role="group" aria-labelledby={promptId} className={styles.options}>
            {children}
          </div>
        ) : null}
        {footer ? <footer className={styles.footer}>{footer}</footer> : null}
      </div>
    </section>
  )
}
