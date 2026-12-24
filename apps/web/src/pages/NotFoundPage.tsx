import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'
import { EmptyState } from '@/components/feedback/EmptyState'

export default function NotFoundPage() {
  return (
    <PageContainer
      size="narrow"
      eyebrow="404"
      title="This corner of the arena doesn't exist."
      description="The page may have moved, or the link may be incomplete. Head back to the overview to keep going."
    >
      <EmptyState
        icon="overview"
        title="Page not found"
        description="Nothing is scheduled at this address. Try the arena overview or open the static duel preview."
        action={
          <>
            <ButtonLink to="/" leftIcon={<Icon name="overview" size={16} />}>
              Back to overview
            </ButtonLink>
            <ButtonLink to="/play" variant="secondary" leftIcon={<Icon name="duel" size={16} />}>
              Open duel preview
            </ButtonLink>
          </>
        }
      />
    </PageContainer>
  )
}
