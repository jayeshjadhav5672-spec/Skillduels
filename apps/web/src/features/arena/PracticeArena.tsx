import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { useSearchParams } from 'react-router'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import { AnswerOption, type AnswerOptionState } from '@/features/gameplay/components/AnswerOption'
import { CountdownTimer } from '@/features/gameplay/components/CountdownTimer'
import { MatchResultCard, type MatchOutcome } from '@/features/gameplay/components/MatchResultCard'
import {
  BASE_POINTS,
  PRACTICE_CATEGORIES,
  PRACTICE_QUESTIONS,
  PRACTICE_ROUNDS,
  PRACTICE_SECONDS,
  SPEED_BONUS_PER_SECOND,
  getPracticeCategory,
  isArenaCategoryId,
  scoreAnswer,
  type ArenaCategoryId,
} from './practiceQuestions'
import styles from './PracticeArena.module.css'

type PracticeStage = 'lobby' | 'battle' | 'result'

interface RoundRecord {
  questionId: string
  prompt: string
  selectedOptionId: string | null
  selectedOptionText: string | null
  correctOptionText: string
  correct: boolean
  playerPoints: number
  rivalPoints: number
  rivalCorrect: boolean
  explanation: string
}

const OPTION_LABELS = ['A', 'B', 'C', 'D']
const OPTION_KEYS = ['1', '2', '3', '4']
const RIVAL_NAME = 'Nova'

/**
 * Interactive local practice duel: lobby/category picker, five timed rounds
 * with simulated rival scoring, instant explanations, round review and a
 * result card. All timing/scoring here is clearly labeled local practice only;
 * no backend, socket, account or XP behavior is connected.
 */
export function PracticeArena() {
  const [searchParams] = useSearchParams()
  const categoryParam = searchParams.get('category')
  const initialCategory: ArenaCategoryId = isArenaCategoryId(categoryParam) ? categoryParam : 'web'

  const [stage, setStage] = useState<PracticeStage>('lobby')
  const [categoryId, setCategoryId] = useState<ArenaCategoryId>(initialCategory)
  const [questionIndex, setQuestionIndex] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(PRACTICE_SECONDS)
  const [playerScore, setPlayerScore] = useState(0)
  const [rivalScore, setRivalScore] = useState(0)
  const [roundResult, setRoundResult] = useState<RoundRecord | null>(null)
  const [history, setHistory] = useState<RoundRecord[]>([])

  const stageRef = useRef<HTMLElement>(null)
  const nextButtonRef = useRef<HTMLButtonElement>(null)
  const promptRef = useRef<HTMLHeadingElement>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  const category = getPracticeCategory(categoryId)
  const questions = useMemo(() => PRACTICE_QUESTIONS[categoryId], [categoryId])
  const currentQuestion = questions[questionIndex]
  const totalQuestions = questions.length
  const isLastQuestion = questionIndex >= totalQuestions - 1
  const playerLeading = playerScore > rivalScore
  const rivalLeading = rivalScore > playerScore

  const startDuel = () => {
    setStage('battle')
    setQuestionIndex(0)
    setSecondsLeft(PRACTICE_SECONDS)
    setPlayerScore(0)
    setRivalScore(0)
    setRoundResult(null)
    setHistory([])
  }

  const backToLobby = () => {
    setStage('lobby')
    setRoundResult(null)
    setSecondsLeft(PRACTICE_SECONDS)
  }

  const submitAnswer = useCallback(
    (selectedOptionId: string | null) => {
      if (!currentQuestion || roundResult) {
        return
      }
      const correct = selectedOptionId === currentQuestion.correctOptionId
      const playerPoints = scoreAnswer(correct, secondsLeft)
      const rivalCorrect = currentQuestion.rivalOptionId === currentQuestion.correctOptionId
      const rivalPoints = scoreAnswer(rivalCorrect, currentQuestion.rivalSecondsRemaining)
      const selectedOption = currentQuestion.options.find(
        (option) => option.id === selectedOptionId,
      )
      const correctOption = currentQuestion.options.find(
        (option) => option.id === currentQuestion.correctOptionId,
      )

      const record: RoundRecord = {
        questionId: currentQuestion.id,
        prompt: currentQuestion.prompt,
        selectedOptionId,
        selectedOptionText: selectedOption?.text ?? null,
        correctOptionText: correctOption?.text ?? '',
        correct,
        playerPoints,
        rivalPoints,
        rivalCorrect,
        explanation: currentQuestion.explanation,
      }

      setPlayerScore((current) => current + playerPoints)
      setRivalScore((current) => current + rivalPoints)
      setRoundResult(record)
      setHistory((current) => [...current, record])
    },
    [currentQuestion, roundResult, secondsLeft],
  )

  // Local practice countdown. Stops as soon as the round is locked in.
  useEffect(() => {
    if (stage !== 'battle' || roundResult || !currentQuestion) {
      return
    }
    const timer = window.setTimeout(() => {
      if (secondsLeft <= 1) {
        setSecondsLeft(0)
        submitAnswer(null)
      } else {
        setSecondsLeft(secondsLeft - 1)
      }
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [currentQuestion, roundResult, secondsLeft, stage, submitAnswer])

  // Keyboard shortcuts 1-4 for quick lock-in during the battle screen.
  useEffect(() => {
    if (stage !== 'battle' || roundResult || !currentQuestion) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) {
        return
      }
      const target = event.target
      if (
        target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
      ) {
        return
      }
      const optionIndex = OPTION_KEYS.indexOf(event.key)
      if (optionIndex < 0) {
        return
      }
      const option = currentQuestion.options[optionIndex]
      if (option) {
        event.preventDefault()
        submitAnswer(option.id)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [currentQuestion, roundResult, stage, submitAnswer])

  // Anchor the battle stage under the sticky header and move focus to the
  // prompt when a round begins/changes. Then focus the next action once the
  // round resolves, and the result summary at the end.
  useEffect(() => {
    if (stage !== 'battle') {
      return
    }
    stageRef.current?.scrollIntoView?.({ block: 'start' })
    promptRef.current?.focus({ preventScroll: true })
  }, [questionIndex, stage])

  useEffect(() => {
    if (roundResult) {
      nextButtonRef.current?.focus()
    }
  }, [roundResult])

  useEffect(() => {
    if (stage !== 'result') {
      return
    }
    resultRef.current?.scrollIntoView?.({ block: 'start' })
    resultRef.current?.focus({ preventScroll: true })
  }, [stage])

  const handleNext = () => {
    if (isLastQuestion) {
      setStage('result')
      return
    }
    setQuestionIndex((current) => current + 1)
    setSecondsLeft(PRACTICE_SECONDS)
    setRoundResult(null)
  }

  const getOptionState = (optionId: string): AnswerOptionState => {
    if (!roundResult || !currentQuestion) {
      return 'default'
    }
    if (optionId === currentQuestion.correctOptionId) {
      return 'correct'
    }
    if (optionId === roundResult.selectedOptionId) {
      return 'incorrect'
    }
    return 'disabled'
  }

  const handleCategoryKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
      return
    }
    event.preventDefault()
    const currentIndex = PRACTICE_CATEGORIES.findIndex((item) => item.id === categoryId)
    const direction = event.key === 'ArrowRight' ? 1 : -1
    const nextIndex =
      (currentIndex + direction + PRACTICE_CATEGORIES.length) % PRACTICE_CATEGORIES.length
    const nextCategory = PRACTICE_CATEGORIES[nextIndex]
    if (nextCategory) {
      setCategoryId(nextCategory.id)
      const buttons =
        event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
          '[data-category-option]',
        )
      buttons?.[nextIndex]?.focus()
    }
  }

  if (stage === 'lobby') {
    return (
      <section className={styles.lobby} aria-labelledby="practice-lobby-title">
        <div className={styles.lobbyIntro}>
          <div className={styles.lobbyCopy}>
            <p className={styles.eyebrow}>Practice mode · Solo warm-up</p>
            <h2 id="practice-lobby-title" className={styles.lobbyTitle}>
              Pick your battlefield. Face Nova. Five rapid rounds.
            </h2>
            <p className={styles.lobbyText}>
              No sign-up, no waiting room. Choose a discipline, lock in answers against a local
              rival and see exactly why each answer was right or wrong.
            </p>
          </div>
          <dl className={styles.lobbyStats} aria-label="Practice duel format">
            <div className={styles.stat}>
              <dt>Rounds</dt>
              <dd>{PRACTICE_ROUNDS.toString().padStart(2, '0')}</dd>
            </div>
            <div className={styles.stat}>
              <dt>Per question</dt>
              <dd>{PRACTICE_SECONDS}s</dd>
            </div>
            <div className={styles.stat}>
              <dt>Speed bonus</dt>
              <dd>+{SPEED_BONUS_PER_SECOND}/s</dd>
            </div>
          </dl>
        </div>

        <div className={styles.categories} role="group" aria-label="Choose a practice discipline">
          {PRACTICE_CATEGORIES.map((item) => {
            const selected = item.id === categoryId
            return (
              <button
                key={item.id}
                type="button"
                data-category-option
                data-category={item.id}
                aria-pressed={selected}
                className={cx(styles.categoryCard, selected && styles.categorySelected)}
                onClick={() => {
                  setCategoryId(item.id)
                }}
                onKeyDown={handleCategoryKeyDown}
              >
                <span className={styles.categoryTop}>
                  <span className={styles.categoryIcon} aria-hidden="true">
                    <Icon name={item.icon} size={22} />
                  </span>
                  <span className={styles.categoryTick} aria-hidden="true">
                    {selected ? <Icon name="check" size={16} /> : null}
                  </span>
                </span>
                <span className={styles.categoryName}>{item.name}</span>
                <span className={styles.categoryTagline}>{item.tagline}</span>
                <span className={styles.categorySample}>“{item.samplePrompt}”</span>
                <span className={styles.categoryMeta}>{PRACTICE_ROUNDS} sample rounds</span>
              </button>
            )
          })}
        </div>

        <div className={styles.lobbyFooter}>
          <p className={styles.lobbyNote}>
            Practice arena is a local browser demo. No live opponent, account or XP is connected yet
            — perfect for warming up.
          </p>
          <div className={styles.lobbyAction}>
            <Button
              variant="primary"
              size="lg"
              onClick={startDuel}
              leftIcon={<Icon name="swords" size={20} />}
              rightIcon={<Icon name="arrowRight" size={18} />}
            >
              Start practice duel
            </Button>
          </div>
        </div>
      </section>
    )
  }

  if (stage === 'result') {
    const outcome: MatchOutcome =
      playerScore > rivalScore ? 'win' : playerScore < rivalScore ? 'loss' : 'draw'
    const correctCount = history.filter((item) => item.correct).length
    const accuracy = history.length > 0 ? Math.round((correctCount / history.length) * 100) : 0

    return (
      <div ref={resultRef} tabIndex={-1} className={styles.resultShell}>
        <MatchResultCard
          outcome={outcome}
          category={category.name}
          player={{ name: 'You', score: playerScore }}
          opponent={{ name: RIVAL_NAME, score: rivalScore }}
          note="Practice run complete. Scores are simulated locally in your browser; live matches and XP connect later."
          actions={
            <>
              <Button
                variant="primary"
                onClick={startDuel}
                leftIcon={<Icon name="refresh" size={16} />}
              >
                Rematch {RIVAL_NAME}
              </Button>
              <Button
                variant="secondary"
                onClick={backToLobby}
                leftIcon={<Icon name="swords" size={16} />}
              >
                Change arena
              </Button>
              <ButtonLink
                to="/leaderboard"
                variant="ghost"
                leftIcon={<Icon name="leaderboard" size={16} />}
              >
                See the ladder
              </ButtonLink>
            </>
          }
        />

        <section className={styles.review} aria-labelledby="practice-review-title">
          <div className={styles.reviewHead}>
            <div>
              <p className={styles.eyebrow}>Round review</p>
              <h2 id="practice-review-title" className={styles.reviewTitle}>
                Every lock-in, unpacked.
              </h2>
            </div>
            <div className={styles.reviewStats} aria-label="Practice accuracy">
              <span>
                {correctCount}/{history.length} correct
              </span>
              <span>{accuracy}% accuracy</span>
            </div>
          </div>
          <ol className={styles.reviewList}>
            {history.map((item, index) => (
              <li key={item.questionId} className={styles.reviewItem}>
                <span
                  className={cx(
                    styles.reviewMark,
                    item.correct ? styles.reviewMarkCorrect : styles.reviewMarkMiss,
                  )}
                  aria-hidden="true"
                >
                  <Icon name={item.correct ? 'check' : 'close'} size={15} />
                </span>
                <div className={styles.reviewText}>
                  <p className={styles.reviewPrompt}>
                    {index + 1}. {item.prompt}
                  </p>
                  <p className={styles.reviewAnswer}>
                    {item.selectedOptionText
                      ? `You locked ${item.selectedOptionText}.`
                      : 'You ran out of time.'}{' '}
                    {item.correct ? '' : `Correct answer: ${item.correctOptionText}. `}
                    {item.explanation}
                  </p>
                </div>
                <span className={styles.reviewPoints}>
                  <strong>+{item.playerPoints}</strong>
                  <span>Nova +{item.rivalPoints}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    )
  }

  if (!currentQuestion) {
    return null
  }

  const timedOut = roundResult !== null && roundResult.selectedOptionId === null
  const feedbackTitle = roundResult?.correct
    ? `Locked in — +${roundResult.playerPoints} pts`
    : timedOut
      ? 'Time’s up!'
      : 'Not quite — round resolved'
  const feedbackDetail = roundResult
    ? roundResult.correct
      ? roundResult.explanation
      : `The correct answer was ${roundResult.correctOptionText}. ${roundResult.explanation}`
    : ''
  const rivalSummary = roundResult
    ? roundResult.rivalCorrect
      ? `${RIVAL_NAME} answered correctly (+${roundResult.rivalPoints}).`
      : `${RIVAL_NAME} missed this round.`
    : ''

  return (
    <section ref={stageRef} className={styles.arenaStage} aria-label="Practice duel">
      <div className={styles.arenaBar}>
        <div className={styles.arenaBarLeft}>
          <Badge tone="accent" size="sm" dot>
            Practice · local demo
          </Badge>
          <span className={styles.roundLabel}>
            Round {questionIndex + 1} of {totalQuestions}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={backToLobby}
          leftIcon={<Icon name="close" size={15} />}
        >
          Leave arena
        </Button>
      </div>

      <div className={styles.battleBoard}>
        <div
          role="group"
          aria-label={`You, ${playerScore} points${playerLeading ? ', leading' : ''}`}
          className={cx(
            styles.battlePlate,
            styles.youPlate,
            !roundResult && styles.battlePlateActive,
            playerLeading && styles.battlePlateLeading,
          )}
        >
          <Avatar name="You" size="md" />
          <div className={styles.battleIdentity}>
            <span className={styles.battleRole}>Challenger</span>
            <span className={styles.battleName}>You</span>
            <span className={styles.battleState}>
              {roundResult
                ? roundResult.correct
                  ? 'Correct lock-in'
                  : timedOut
                    ? 'Timed out'
                    : 'Missed'
                : 'On the clock'}
            </span>
          </div>
          <span className={styles.battleScore}>
            {playerScore}
            <small>pts</small>
          </span>
        </div>

        <div className={styles.battleClash} aria-hidden="true">
          <span className={styles.battleVs}>VS</span>
          <span className={styles.roundChip}>
            {questionIndex + 1}/{totalQuestions}
          </span>
        </div>

        <div
          role="group"
          aria-label={`${RIVAL_NAME}, ${rivalScore} points${rivalLeading ? ', leading' : ''}`}
          className={cx(
            styles.battlePlate,
            styles.rivalPlate,
            roundResult && styles.battlePlateDone,
            rivalLeading && styles.battlePlateLeading,
          )}
        >
          <Avatar name={RIVAL_NAME} size="md" />
          <div className={styles.battleIdentity}>
            <span className={styles.battleRole}>Rival</span>
            <span className={styles.battleName}>{RIVAL_NAME}</span>
            <span className={styles.battleState}>
              {roundResult ? 'Answer locked' : 'Reading the prompt'}
            </span>
          </div>
          <span className={styles.battleScore}>
            {rivalScore}
            <small>pts</small>
          </span>
        </div>
      </div>

      <div className={styles.questionPanel}>
        <div className={styles.questionHead}>
          <div className={styles.questionMeta}>
            <span className={styles.questionCount}>
              Question {questionIndex + 1} of {totalQuestions}
            </span>
            <span className={styles.categoryChip}>{category.name}</span>
          </div>
          <CountdownTimer
            secondsRemaining={secondsLeft}
            totalSeconds={PRACTICE_SECONDS}
            size="md"
          />
        </div>

        <div className={styles.questionContent}>
          <p className={styles.questionEyebrow}>
            {roundResult ? 'Round resolved' : 'Lock in your answer'}
          </p>
          <h2
            id="practice-question-prompt"
            ref={promptRef}
            tabIndex={-1}
            className={styles.questionPrompt}
          >
            {currentQuestion.prompt}
          </h2>

          <div
            className={styles.optionGrid}
            role="group"
            aria-labelledby="practice-question-prompt"
          >
            {currentQuestion.options.map((option, index) => (
              <AnswerOption
                key={option.id}
                label={OPTION_LABELS[index] ?? ''}
                text={option.text}
                state={getOptionState(option.id)}
                onSelect={
                  roundResult
                    ? undefined
                    : () => {
                        submitAnswer(option.id)
                      }
                }
              />
            ))}
          </div>

          {roundResult ? (
            <div
              className={cx(
                styles.roundFeedback,
                roundResult.correct ? styles.feedbackCorrect : styles.feedbackWrong,
              )}
              role="status"
              aria-live="polite"
            >
              <span className={styles.feedbackIcon} aria-hidden="true">
                <Icon name={roundResult.correct ? 'checkCircle' : 'alert'} size={20} />
              </span>
              <div className={styles.feedbackCopy}>
                <p className={styles.feedbackTitle}>{feedbackTitle}</p>
                <p className={styles.feedbackDetail}>{feedbackDetail}</p>
                <p className={styles.feedbackMeta}>{rivalSummary}</p>
              </div>
            </div>
          ) : (
            <div className={styles.liveHint}>
              <p>
                <Icon name="bolt" size={15} />
                Correct = {BASE_POINTS} pts + {SPEED_BONUS_PER_SECOND} pts per second left. Wrong or
                late = 0.
              </p>
              <p className={styles.keyboardHint}>
                <kbd>1</kbd>
                <kbd>2</kbd>
                <kbd>3</kbd>
                <kbd>4</kbd>
                quick lock-in
              </p>
            </div>
          )}

          {roundResult ? (
            <div className={styles.nextRow}>
              <Button
                ref={nextButtonRef}
                variant="primary"
                size="lg"
                onClick={handleNext}
                rightIcon={<Icon name="arrowRight" size={18} />}
              >
                {isLastQuestion ? 'See duel result' : 'Next question'}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
