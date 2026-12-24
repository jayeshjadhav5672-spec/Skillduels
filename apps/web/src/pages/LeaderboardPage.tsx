import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'
import { EmptyState } from '@/components/feedback/EmptyState'

export default function LeaderboardPage() {
  return (
    <PageContainer
      eyebrow="Phase 2 · Leaderboards"
      title="Leaderboards"
      description="Global and weekly standings will appear here once the REST contract defines ranking metrics, tie-breakers and weekly period rules."
    >
      <EmptyState
        icon="trophy"
        title="Rankings are warming up"
        description="No leaderboard logic is wired into this foundation build — by design. The shell, tables and feedback primitives are ready for Prashik's approved API."
        action={
          <>
            <ButtonLink
              to="/design"
              variant="secondary"
              leftIcon={<Icon name="design" size={16} />}
            >
              Inspect the design system
            </ButtonLink>
            <ButtonLink to="/play" leftIcon={<Icon name="duel" size={16} />}>
              Preview the duel UI
            </ButtonLink>
          </>
        }
      />
    </PageContainer>
  )
}
