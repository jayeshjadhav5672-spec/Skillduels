import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Card, CardHeader } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { Tabs, type TabItem } from '@/components/ui/Tabs'
import { AnswerOption, type AnswerOptionState } from '../components/AnswerOption'
import { ConnectionStatus, type ConnectionState } from '../components/ConnectionStatus'
import { CountdownTimer } from '../components/CountdownTimer'
import { MatchResultCard } from '../components/MatchResultCard'
import { MatchStatusIndicator, type MatchPhase } from '../components/MatchStatusIndicator'
import { OpponentStatus } from '../components/OpponentStatus'
import { PlayerScoreCard } from '../components/PlayerScoreCard'
import { QuestionCard } from '../components/QuestionCard'
import styles from './DuelPreview.module.css'

interface OptionSample {
  id: string
  label: string
  text: string
  state: AnswerOptionState
}

const LIVE_OPTIONS: OptionSample[] = [
  { id: 'a', label: 'A', text: 'Proton', state: 'default' },
  { id: 'b', label: 'B', text: 'Neutron', state: 'default' },
  { id: 'c', label: 'C', text: 'Electron', state: 'selected' },
  { id: 'd', label: 'D', text: 'Photon', state: 'default' },
]

const ANSWER_STATE_SAMPLES: OptionSample[] = [
  { id: 'correct', label: 'A', text: 'Electron', state: 'correct' },
  { id: 'incorrect', label: 'B', text: 'Neutron', state: 'incorrect' },
  { id: 'selected', label: 'C', text: 'Proton', state: 'selected' },
  { id: 'disabled', label: 'D', text: 'Photon', state: 'disabled' },
]

const TIMER_SAMPLES = [
  { seconds: 24, total: 30, label: 'Calm' },
  { seconds: 12, total: 30, label: 'Warning' },
  { seconds: 4, total: 30, label: 'Urgent' },
  { seconds: 0, total: 30, label: 'Expired' },
]

const CONNECTION_STATES: ConnectionState[] = ['connected', 'reconnecting', 'offline']

const MATCH_PHASES: MatchPhase[] = [
  'waiting',
  'starting',
  'live',
  'reconnecting',
  'completed',
  'error',
]

function ResultActions() {
  return (
    <>
      <ButtonLink
        to="/leaderboard"
        variant="primary"
        leftIcon={<Icon name="leaderboard" size={16} />}
      >
        View leaderboards
      </ButtonLink>
      <ButtonLink to="/" variant="secondary" leftIcon={<Icon name="overview" size={16} />}>
        Back to overview
      </ButtonLink>
    </>
  )
}

function ResultTabs() {
  const items: TabItem[] = [
    {
      id: 'win',
      label: 'Victory',
      icon: 'trophy',
      content: (
        <MatchResultCard
          outcome="win"
          category="Science · Chemistry"
          player={{ name: 'Maya Chen', score: 420 }}
          opponent={{ name: 'Arjun Patel', score: 350 }}
          xpEarned={120}
          note="Static preview. Official scores arrive from the match engine; XP values come from Prashik's progression rules."
          actions={<ResultActions />}
        />
      ),
    },
    {
      id: 'loss',
      label: 'Defeat',
      content: (
        <MatchResultCard
          outcome="loss"
          category="Science · Chemistry"
          player={{ name: 'Maya Chen', score: 280 }}
          opponent={{ name: 'Arjun Patel', score: 410 }}
          note="Static preview. Loss states stay constructive — no red alarm styling for a normal competitive outcome."
          actions={<ResultActions />}
        />
      ),
    },
    {
      id: 'draw',
      label: 'Draw',
      content: (
        <MatchResultCard
          outcome="draw"
          category="Science · Chemistry"
          player={{ name: 'Maya Chen', score: 360 }}
          opponent={{ name: 'Arjun Patel', score: 360 }}
          note="Static preview. Draws are explicit official outcomes, never inferred on the client."
          actions={<ResultActions />}
        />
      ),
    },
  ]

  return <Tabs items={items} ariaLabel="Match result outcome preview" defaultValue="win" />
}

/**
 * Static presentation of the future live-duel interface.
 * Deliberately contains no sockets, timers, scoring or API calls.
 */
export function DuelPreview() {
  return (
    <div className={styles.preview}>
      <section aria-label="Live duel preview" className={styles.arena}>
        <div className={styles.arenaBar}>
          <div className={styles.arenaBarLeft}>
            <MatchStatusIndicator phase="live" />
            <Badge tone="secondary" size="md" dot>
              Preview data
            </Badge>
          </div>
          <ConnectionStatus status="connected" />
        </div>

        <div className={styles.scoreboard}>
          <PlayerScoreCard name="Maya Chen" score={240} align="left" state="active" isLeader />
          <div className={styles.vsAxis} aria-hidden="true">
            <span className={styles.vsBadge}>VS</span>
          </div>
          <PlayerScoreCard name="Arjun Patel" score={180} align="right" state="answered" />
        </div>

        <QuestionCard
          questionNumber={3}
          totalQuestions={5}
          category="Science · Chemistry"
          prompt="Which particle carries a negative charge in an atom?"
          timer={<CountdownTimer secondsRemaining={18} totalSeconds={30} size="lg" />}
          footer={
            <>
              <OpponentStatus name="Arjun Patel" status="answered" />
              <span className={styles.footNote}>
                Correctness appears only after the server resolves the question.
              </span>
            </>
          }
        >
          {LIVE_OPTIONS.map((option) => (
            <AnswerOption
              key={option.id}
              label={option.label}
              text={option.text}
              state={option.state}
            />
          ))}
        </QuestionCard>
      </section>

      <section aria-labelledby="duel-states-heading" className={styles.section}>
        <div className={styles.sectionHeader}>
          <p className={styles.sectionEyebrow}>State reference</p>
          <h2 id="duel-states-heading" className={styles.sectionTitle}>
            Every match signal, mapped.
          </h2>
          <p className={styles.sectionDescription}>
            Presentational states only. Socket.IO events from Roshan&apos;s approved contract will
            drive these components in production; until then they consume static props.
          </p>
        </div>

        <div className={styles.referenceGrid}>
          <Card variant="raised" padding="md">
            <CardHeader
              eyebrow="Timer"
              title="Countdown urgency"
              description="Server deadlines set the value. The ring and number are display only."
            />
            <div className={styles.timerGrid}>
              {TIMER_SAMPLES.map((sample) => (
                <CountdownTimer
                  key={sample.label}
                  secondsRemaining={sample.seconds}
                  totalSeconds={sample.total}
                  label={sample.label}
                  size="sm"
                />
              ))}
            </div>
          </Card>

          <Card variant="raised" padding="md">
            <CardHeader
              eyebrow="Realtime"
              title="Connection & match status"
              description="Every state pairs color with a clear text label."
            />
            <div className={styles.signalStack}>
              <div className={styles.signalRow}>
                {CONNECTION_STATES.map((status) => (
                  <ConnectionStatus key={status} status={status} />
                ))}
              </div>
              <div className={styles.signalRow}>
                {MATCH_PHASES.map((phase) => (
                  <MatchStatusIndicator key={phase} phase={phase} />
                ))}
              </div>
            </div>
          </Card>

          <Card variant="raised" padding="md">
            <CardHeader
              eyebrow="Answers"
              title="Answer feedback states"
              description="Selection, correctness and disability never rely on color alone."
            />
            <div className={styles.answerStates}>
              {ANSWER_STATE_SAMPLES.map((option) => (
                <AnswerOption
                  key={option.id}
                  label={option.label}
                  text={option.text}
                  state={option.state}
                />
              ))}
            </div>
          </Card>
        </div>
      </section>

      <section aria-labelledby="duel-result-heading" className={styles.section}>
        <div className={styles.sectionHeader}>
          <p className={styles.sectionEyebrow}>Result screen</p>
          <h2 id="duel-result-heading" className={styles.sectionTitle}>
            Official outcomes, one component.
          </h2>
          <p className={styles.sectionDescription}>
            Victory, defeat and draw share the same result card. The winner is never calculated on
            the client, and XP appears only when progression reports it.
          </p>
        </div>
        <ResultTabs />
      </section>
    </div>
  )
}
