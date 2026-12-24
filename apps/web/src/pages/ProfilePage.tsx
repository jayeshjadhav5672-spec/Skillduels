import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'
import { EmptyState } from '@/components/feedback/EmptyState'

export default function ProfilePage() {
  return (
    <PageContainer
      eyebrow="Phase 2 · Player profile"
      title="Player profile"
      description="Stats, XP, badges and match history will appear here once authentication and progression APIs are approved."
    >
      <EmptyState
        icon="profile"
        title="No player signed in"
        description="This is a static application shell. Player identity and session handling arrive with WEB-001 and the approved REST contract."
        action={
          <ButtonLink to="/design" variant="secondary" leftIcon={<Icon name="design" size={16} />}>
            Inspect the design system
          </ButtonLink>
        }
      />
    </PageContainer>
  )
}
