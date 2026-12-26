import { useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import { AnswerOption, type AnswerOptionState } from '@/features/gameplay/components/AnswerOption'
import { PRACTICE_QUESTIONS } from './practiceQuestions'
import styles from './HeroDuel.module.css'

const PREVIEW_QUESTION = PRACTICE_QUESTIONS.web[0]!
const OPTION_LABELS = ['A', 'B', 'C', 'D']
const BASE_YOU_SCORE = 140
const BASE_NOVA_SCORE = 180
const PREVIEW_BONUS = 125

/**
 * Interactive hero preview for the arena lobby. It runs entirely locally on
 * one sample question and clearly links to the full practice duel; no match
 * service, socket or account state is involved.
 */
export function HeroDuel() {
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null)
  const answered = selectedOptionId !== null
  const isCorrect = selectedOptionId === PREVIEW_QUESTION.correctOptionId
  const youScore = BASE_YOU_SCORE + (answered && isCorrect ? PREVIEW_BONUS : 0)
  const novaScore = BASE_NOVA_SCORE
  const youLeading = youScore > novaScore
  const novaLeading = novaScore > youScore

  const getOptionState = (optionId: string): AnswerOptionState => {
    if (!answered) {
      return 'default'
    }
    if (optionId === PREVIEW_QUESTION.correctOptionId) {
      return 'correct'
    }
    if (optionId === selectedOptionId) {
      return 'incorrect'
    }
    return 'disabled'
  }

  return (
    <section className={styles.stage} aria-labelledby="hero-duel-title">
      <div className={styles.topBar}>
        <div className={styles.topGroup}>
          <Badge tone="accent" size="sm" dot>
            Arena preview
          </Badge>
          <span className={styles.round}>Round 1 / 5</span>
        </div>
        <span className={styles.liveLabel}>
          <span className={styles.liveDot} aria-hidden="true" />
          Tap to play
        </span>
      </div>

      <div className={styles.scoreRow}>
        <div
          role="group"
          aria-label={`You, ${youScore} points${youLeading ? ', leading' : ''}`}
          className={cx(styles.plate, youLeading && styles.leading)}
        >
          <Avatar name="You" size="sm" />
          <div className={styles.plateText}>
            <span className={styles.plateName}>
              You
              {youLeading ? <Icon name="crown" size={13} aria-hidden="true" /> : null}
            </span>
            <span className={styles.plateState}>
              {answered ? (isCorrect ? 'Crown move' : 'Locked in') : 'Your move'}
            </span>
          </div>
          <span className={styles.scoreValue}>
            {youScore}
            <small>pts</small>
          </span>
        </div>

        <div className={styles.clash} aria-hidden="true">
          <span className={styles.vs}>VS</span>
        </div>

        <div
          role="group"
          aria-label={`Nova, ${novaScore} points${novaLeading ? ', leading' : ''}`}
          className={cx(styles.plate, styles.rivalPlate, novaLeading && styles.leading)}
        >
          <Avatar name="Nova" size="sm" />
          <div className={styles.plateText}>
            <span className={styles.plateName}>
              Nova
              {novaLeading ? <Icon name="crown" size={13} aria-hidden="true" /> : null}
            </span>
            <span className={styles.plateState}>
              {answered ? 'Answered' : 'Reading the prompt'}
            </span>
          </div>
          <span className={styles.scoreValue}>
            {novaScore}
            <small>pts</small>
          </span>
        </div>
      </div>

      <div className={styles.questionCard}>
        <div className={styles.questionMeta}>
          <span className={styles.category}>Web &amp; Code</span>
          <span className={styles.timerPill}>
            <Icon name="timer" size={14} />
            14s left
          </span>
        </div>
        <h2 id="hero-duel-title" className={styles.prompt}>
          {PREVIEW_QUESTION.prompt}
        </h2>
        <div className={styles.options} role="group" aria-label="Preview answer options">
          {PREVIEW_QUESTION.options.map((option, index) => (
            <AnswerOption
              key={option.id}
              label={OPTION_LABELS[index] ?? ''}
              text={option.text}
              state={getOptionState(option.id)}
              onSelect={
                answered
                  ? undefined
                  : () => {
                      setSelectedOptionId(option.id)
                    }
              }
            />
          ))}
        </div>
      </div>

      <div className={styles.feedbackSlot} aria-live="polite">
        {answered ? (
          <div
            className={cx(styles.feedback, isCorrect ? styles.feedbackWin : styles.feedbackMiss)}
          >
            <span className={styles.feedbackIcon} aria-hidden="true">
              <Icon name={isCorrect ? 'checkCircle' : 'alert'} size={18} />
            </span>
            <div className={styles.feedbackText}>
              <p className={styles.feedbackTitle}>
                {isCorrect ? 'Crown move — 201 Created.' : 'Not quite — the answer is 201 Created.'}
              </p>
              <p className={styles.feedbackBody}>
                {isCorrect
                  ? 'Fast and correct. +125 points and the lead.'
                  : 'The new resource sits at 201. Reset the preview and go again.'}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedOptionId(null)
              }}
            >
              Reset
            </Button>
          </div>
        ) : (
          <div className={styles.hintRow}>
            <span>
              <Icon name="bolt" size={15} />
              Fast + correct = bonus points
            </span>
            <span className={styles.hintWeak}>A–D on screen · 1–4 in the full duel</span>
          </div>
        )}
      </div>

      <div className={styles.stageFooter}>
        <span className={styles.footerNote}>Local preview · no sign-up</span>
        <ButtonLink
          to="/play"
          variant="primary"
          size="sm"
          rightIcon={<Icon name="arrowRight" size={15} />}
        >
          Play the full duel
        </ButtonLink>
      </div>
    </section>
  )
}
