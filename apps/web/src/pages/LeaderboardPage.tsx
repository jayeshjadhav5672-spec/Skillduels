import { Alert } from '@/components/feedback/Alert'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'
import { cx } from '@/utils/cx'
import styles from './LeaderboardPage.module.css'

interface PreviewPlayer {
  rank: number
  name: string
  handle: string
  xp: number
  wins: number
  streak: number
}

const PREVIEW_PLAYERS: PreviewPlayer[] = [
  { rank: 1, name: 'Nova', handle: 'nova', xp: 2480, wins: 18, streak: 5 },
  { rank: 2, name: 'Maya Chen', handle: 'mayac', xp: 2350, wins: 17, streak: 3 },
  { rank: 3, name: 'Arjun Patel', handle: 'arjunp', xp: 2210, wins: 15, streak: 4 },
  { rank: 4, name: 'Priya Nair', handle: 'priyan', xp: 1980, wins: 13, streak: 2 },
  { rank: 5, name: 'Leo Park', handle: 'leop', xp: 1840, wins: 12, streak: 1 },
]

const TOP_THREE = PREVIEW_PLAYERS.slice(0, 3)

export default function LeaderboardPage() {
  return (
    <PageContainer
      size="wide"
      eyebrow="Arena ladder · Preview board"
      title="Arena ladder"
      description="Sample standings from the arena floor. Live rankings will climb here once the game backend opens the season — until then, warm up in the practice arena."
      actions={
        <ButtonLink to="/play" leftIcon={<Icon name="swords" size={18} />}>
          Start a practice duel
        </ButtonLink>
      }
    >
      <div className={styles.stack}>
        <Alert tone="info" title="Preview standings">
          These entries are illustrative sample data. Live rankings, seasons and XP arrive with the
          approved leaderboard API — no real player results are shown.
        </Alert>

        <ol className={styles.podium} aria-label="Top three preview standings">
          {TOP_THREE.map((player) => (
            <li key={player.handle} className={cx(styles.podiumCard, styles[`rank${player.rank}`])}>
              <div className={styles.podiumTop}>
                <span className={styles.rankBadge}>
                  {player.rank === 1 ? <Icon name="crown" size={13} /> : null}#{player.rank} on the
                  ladder
                </span>
              </div>
              <Avatar name={player.name} size="lg" className={styles.podiumAvatar} />
              <p className={styles.podiumName}>{player.name}</p>
              <p className={styles.podiumHandle}>@{player.handle}</p>
              <p className={styles.podiumXp}>
                {player.xp.toLocaleString('en-US')}
                <small>XP</small>
              </p>
              <span className={styles.podiumStreak}>
                <Icon name="bolt" size={14} />
                {player.wins} wins · {player.streak}-win streak
              </span>
            </li>
          ))}
        </ol>

        <section className={styles.board} aria-labelledby="ladder-board-title">
          <header className={styles.boardHead}>
            <div>
              <p className={styles.eyebrow}>The climb</p>
              <h2 id="ladder-board-title" className={styles.boardTitle}>
                Road to the top
              </h2>
            </div>
            <Badge tone="neutral" size="md">
              Sample preview
            </Badge>
          </header>
          <ol className={styles.rows}>
            {PREVIEW_PLAYERS.map((player) => (
              <li key={player.handle} className={styles.row}>
                <span className={styles.rank} aria-label={`Rank ${player.rank}`}>
                  {player.rank}
                </span>
                <Avatar name={player.name} size="sm" />
                <div className={styles.player}>
                  <span className={styles.playerName}>{player.name}</span>
                  <span className={styles.playerMeta}>
                    @{player.handle} · {player.wins} wins
                  </span>
                </div>
                <span className={styles.streak}>
                  <Icon name="bolt" size={13} />
                  {player.streak} streak
                </span>
                <span className={styles.xp}>
                  {player.xp.toLocaleString('en-US')}
                  <small>XP</small>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <div className={styles.footerCta}>
          <div>
            <p className={styles.footerTitle}>Want a shot at the top row?</p>
            <p className={styles.footerText}>
              Warm up with five rapid rounds against Nova, then come back when live seasons open.
            </p>
          </div>
          <ButtonLink to="/play" variant="secondary" leftIcon={<Icon name="duel" size={16} />}>
            Enter practice arena
          </ButtonLink>
        </div>
      </div>
    </PageContainer>
  )
}
