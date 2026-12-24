import { ADMIN_NAV_GROUPS } from '@/app/navigation'
import { AccountMenu } from '@/components/layout/AccountMenu'
import { ProfilePreview } from '@/components/layout/ProfilePreview'
import { Badge } from '@/components/ui/Badge'
import { useSession } from '@/features/auth/session/useSession'
import { ConsoleLayout } from './ConsoleLayout'
import styles from './LayoutSidebar.module.css'

/**
 * Administration layout with dedicated admin navigation and clear restricted
 * context. It renders only after AdminGuard confirms server-backed admin
 * access; the defensive check fails closed for any other state.
 */
export function AdminLayout() {
  const { state } = useSession()

  if (state.status !== 'authenticated' || state.adminAccess !== 'confirmed') {
    return null
  }

  const { principal } = state

  const profile = (
    <ProfilePreview
      name={principal.displayName}
      avatarUrl={principal.avatarUrl}
      meta="Server-confirmed admin"
    />
  )

  const contextCard = (
    <div className={styles.contextCard}>
      <div className={styles.contextTop}>
        <span className={styles.contextLabel}>Restricted area</span>
        <Badge tone="secondary" size="sm">
          Admin
        </Badge>
      </div>
      <p className={styles.contextTitle}>Administration console</p>
      <p className={styles.contextText}>
        The admin guard is a UX control. Every administration request is still authorized by the
        backend.
      </p>
    </div>
  )

  return (
    <ConsoleLayout
      navGroups={ADMIN_NAV_GROUPS}
      navLabel="Admin"
      contextEyebrow="Administration console"
      statusBadge={
        <Badge tone="secondary" size="sm" dot>
          Admin verified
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
      menuLabel="Open admin navigation"
      mobileDialogLabel="Admin navigation"
    />
  )
}
