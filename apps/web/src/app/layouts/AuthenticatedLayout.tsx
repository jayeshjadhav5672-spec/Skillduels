import { AUTHENTICATED_NAV_GROUPS } from '@/app/navigation'
import { AccountMenu } from '@/components/layout/AccountMenu'
import { ProfilePreview } from '@/components/layout/ProfilePreview'
import { Badge } from '@/components/ui/Badge'
import { useSession } from '@/features/auth/session/useSession'
import { ConsoleLayout } from './ConsoleLayout'
import styles from './LayoutSidebar.module.css'

/**
 * Layout for signed-in player experiences. The AuthenticationGuard renders
 * this only for `authenticated` sessions; the defensive check below avoids
 * leaking session-driven UI if a future refactor mounts it accidentally.
 */
export function AuthenticatedLayout() {
  const { state } = useSession()

  if (state.status !== 'authenticated') {
    return null
  }

  const { principal, adminAccess } = state
  const adminConfirmed = adminAccess === 'confirmed'

  const profile = (
    <ProfilePreview
      name={principal.displayName}
      avatarUrl={principal.avatarUrl}
      meta={adminConfirmed ? 'Admin access confirmed' : 'Player session'}
    />
  )

  const contextCard = (
    <div className={styles.contextCard}>
      <div className={styles.contextTop}>
        <span className={styles.contextLabel}>Access mode</span>
        <Badge tone="primary" size="sm">
          Guarded
        </Badge>
      </div>
      <p className={styles.contextTitle}>Player workspace</p>
      <p className={styles.contextText}>
        Route access uses the injected session interface. Backend authorization remains
        authoritative for every player action.
      </p>
    </div>
  )

  return (
    <ConsoleLayout
      navGroups={AUTHENTICATED_NAV_GROUPS}
      navLabel="Primary"
      contextEyebrow="SkillDuels arena"
      statusBadge={
        <Badge tone={adminConfirmed ? 'secondary' : 'primary'} size="sm" dot>
          {adminConfirmed ? 'Admin verified' : 'Signed in'}
        </Badge>
      }
      headerUserArea={<AccountMenu />}
      sidebarFooter={
        <div className={styles.sidebarFooter}>
          {profile}
          {contextCard}
        </div>
      }
      mobileFooter={
        <div className={styles.sidebarFooter}>
          {profile}
          <AccountMenu fullWidth />
          {contextCard}
        </div>
      }
      menuLabel="Open navigation"
      mobileDialogLabel="Navigation"
    />
  )
}
