import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon, type IconName } from '@/components/ui/Icon'
import { HeroDuel } from '@/features/arena/HeroDuel'
import { PRACTICE_CATEGORIES } from '@/features/arena/practiceQuestions'
import styles from './OverviewPage.module.css'

interface BattleStep {
  number: string
  title: string
  body: string
  icon: IconName
}

const BATTLE_STEPS: BattleStep[] = [
  {
    number: '01',
    icon: 'duel',
    title: 'Pick your battlefield',
    body: 'Choose a discipline from the practice bank, then step into the arena against Nova.',
  },
  {
    number: '02',
    icon: 'bolt',
    title: 'Lock in before the clock',
    body: 'Every question gives you 20 seconds. Correct answers score 100 points plus 5 for every second left.',
  },
  {
    number: '03',
    icon: 'crown',
    title: 'Take the crown',
    body: 'Five rounds. The higher total takes the duel. Review every answer and come back sharper.',
  },
]

interface FairPoint {
  icon: IconName
  title: string
  body: string
}

const FAIR_POINTS: FairPoint[] = [
  {
    icon: 'checkCircle',
    title: 'No spoilers before lock-in',
    body: 'Correctness stays hidden until you answer. Lock in first, then learn from the breakdown.',
  },
  {
    icon: 'timer',
    title: 'Same prompt. Same clock.',
    body: 'Both players face the same question and time window. Faster correct answers earn the bonus.',
  },
  {
    icon: 'crown',
    title: 'Official results live on the server',
    body: 'When live duels launch, the backend scores every round and owns the final outcome.',
  },
]

export default function OverviewPage() {
  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="arena-hero-title">
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <div className={styles.heroBadgeRow}>
              <Badge tone="accent" size="md" dot>
                Practice arena open
              </Badge>
              <span className={styles.heroKicker}>No sign-up needed</span>
            </div>
            <h1 id="arena-hero-title" className={styles.heroTitle}>
              Outthink your rival. <span className={styles.heroTitleAccent}>Take the crown.</span>
            </h1>
            <p className={styles.heroText}>
              Five rapid rounds of head-to-head questions. Lock in fast, defend your score and find
              out who blinks first — right here in your browser.
            </p>
            <div className={styles.heroActions}>
              <ButtonLink
                to="/play"
                size="lg"
                leftIcon={<Icon name="swords" size={20} />}
                rightIcon={<Icon name="arrowRight" size={18} />}
              >
                Start a practice duel
              </ButtonLink>
              <ButtonLink
                to="/leaderboard"
                variant="secondary"
                size="lg"
                leftIcon={<Icon name="leaderboard" size={18} />}
              >
                Peek at the ladder
              </ButtonLink>
            </div>
            <ul className={styles.heroFacts} aria-label="Practice duel highlights">
              <li>
                <Icon name="bolt" size={16} />
                <span>
                  <strong>5 rounds</strong> · rapid-fire
                </span>
              </li>
              <li>
                <Icon name="timer" size={16} />
                <span>
                  <strong>20 sec</strong> per question
                </span>
              </li>
              <li>
                <Icon name="checkCircle" size={16} />
                <span>
                  <strong>Instant</strong> answer breakdown
                </span>
              </li>
            </ul>
          </div>
          <div className={styles.heroStage}>
            <HeroDuel />
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="rhythm-heading">
        <div className={styles.sectionInner}>
          <div className={styles.sectionHead}>
            <p className={styles.eyebrow}>The battle rhythm</p>
            <h2 id="rhythm-heading" className={styles.sectionTitle}>
              Three moves. One crown.
            </h2>
            <p className={styles.sectionText}>
              A duel should feel fast to learn and tense to play. Every round follows the same
              rhythm.
            </p>
          </div>
          <ol className={styles.rhythmGrid}>
            {BATTLE_STEPS.map((step) => (
              <li key={step.number} className={styles.rhythmCard}>
                <div className={styles.rhythmTop}>
                  <span className={styles.rhythmNumber} aria-hidden="true">
                    {step.number}
                  </span>
                  <span className={styles.rhythmIcon} aria-hidden="true">
                    <Icon name={step.icon} size={22} />
                  </span>
                </div>
                <h3 className={styles.rhythmTitle}>{step.title}</h3>
                <p className={styles.rhythmBody}>{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.sectionTight} aria-labelledby="disciplines-heading">
        <div className={styles.sectionInner}>
          <div className={styles.sectionHeadRow}>
            <div className={styles.sectionHead}>
              <p className={styles.eyebrow}>Choose your battlefield</p>
              <h2 id="disciplines-heading" className={styles.sectionTitle}>
                Pick a discipline. Start swinging.
              </h2>
              <p className={styles.sectionText}>
                Sample rounds from the practice arena — each one comes with an immediate
                explanation.
              </p>
            </div>
            <Badge tone="neutral" size="md">
              Preview question bank
            </Badge>
          </div>
          <div className={styles.disciplineGrid}>
            {PRACTICE_CATEGORIES.map((category) => (
              <article
                key={category.id}
                className={styles.disciplineCard}
                data-category={category.id}
              >
                <div className={styles.disciplineTop}>
                  <span className={styles.disciplineIcon} aria-hidden="true">
                    <Icon name={category.icon} size={24} />
                  </span>
                  <span className={styles.disciplineRounds}>5 rounds</span>
                </div>
                <h3 className={styles.disciplineName}>{category.name}</h3>
                <p className={styles.disciplineAgenda}>{category.tagline}</p>
                <p className={styles.disciplinePrompt}>“{category.samplePrompt}”</p>
                <ButtonLink
                  to={`/play?category=${category.id}`}
                  variant="secondary"
                  size="sm"
                  rightIcon={<Icon name="arrowRight" size={15} />}
                  className={styles.disciplineAction}
                >
                  Practice {category.name}
                </ButtonLink>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="fair-heading">
        <div className={styles.sectionInner}>
          <div className={styles.fairPanel}>
            <div className={styles.fairCopy}>
              <p className={styles.eyebrow}>Arena code</p>
              <h2 id="fair-heading" className={styles.sectionTitle}>
                Fast, fair and impossible to fake.
              </h2>
              <p className={styles.sectionText}>
                Practice is a local demo today. When live duels arrive, the server owns the clock,
                the answers and the official score — the client only renders the contest.
              </p>
            </div>
            <ul className={styles.fairGrid}>
              {FAIR_POINTS.map((point) => (
                <li key={point.title} className={styles.fairItem}>
                  <span className={styles.fairIcon} aria-hidden="true">
                    <Icon name={point.icon} size={20} />
                  </span>
                  <div>
                    <h3 className={styles.fairItemTitle}>{point.title}</h3>
                    <p className={styles.fairItemText}>{point.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className={styles.finale} aria-labelledby="finale-heading">
        <div className={styles.finaleInner}>
          <div>
            <p className={styles.finaleEyebrow}>Your move</p>
            <h2 id="finale-heading" className={styles.finaleTitle}>
              The arena is open. Warm up now.
            </h2>
            <p className={styles.finaleText}>
              Five questions, one rival and instant feedback. No account needed for practice.
            </p>
          </div>
          <div className={styles.finaleActions}>
            <ButtonLink
              to="/play"
              size="lg"
              leftIcon={<Icon name="swords" size={20} />}
              rightIcon={<Icon name="arrowRight" size={18} />}
            >
              Enter practice arena
            </ButtonLink>
            <ButtonLink to="/design" variant="secondary" size="lg">
              See the design system
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  )
}
