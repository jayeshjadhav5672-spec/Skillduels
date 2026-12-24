import { EmptyState } from '@/components/feedback/EmptyState'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'
import { ProfilePreview } from '@/components/layout/ProfilePreview'
import { useSession } from '@/features/auth/session/useSession'
import styles from './ProfilePage.module.css'
import pageStyles from './PageStack.module.css'

export default function ProfilePage() {
  const { state } = useSession()
  const principal = state.status === 'authenticated' ? state.principal : null
  const adminConfirmed = state.status === 'authenticated' && state.adminAccess === 'confirmed'

  return (
    <PageContainer
      eyebrow="Player account"
      title="Player profile"
      description="Profile stats, XP, badges and match history arrive with issue #7 and the approved progression APIs."
    >
      <div className={pageStyles.stack}>
        <Card padding="lg">
          {principal ? (
            <ProfilePreview
              name={principal.displayName}
              avatarUrl={principal.avatarUrl}
              meta="Authenticated session"
            />
          ) : (
            <p>No authenticated principal is available.</p>
          )}
          <div className={styles.badges}>
            <Badge tone="primary" size="sm" dot>
              Session authenticated
            </Badge>
            {adminConfirmed ? (
              <Badge tone="secondary" size="sm" dot>
                Admin access confirmed
              </Badge>
            ) : null}
          </div>
        </Card>

        <EmptyState
          icon="profile"
          title="Player details are not implemented yet"
          description="This route is protected by the authentication guard. Editable profile fields, match history and statistics will be wired through the typed API client once Prashik's REST contract is approved."
          action={
            <>
              <ButtonLink to="/play" leftIcon={<Icon name="duel" size={16} />}>
                Preview the duel UI
              </ButtonLink>
              <ButtonLink
                to="/design"
                variant="secondary"
                leftIcon={<Icon name="design" size={16} />}
              >
                Inspect the design system
              </ButtonLink>
            </>
          }
        />
      </div>
    </PageContainer>
  )
}
