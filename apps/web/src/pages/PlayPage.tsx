import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'
import { DuelPreview } from '@/features/gameplay/preview/DuelPreview'

export default function PlayPage() {
  return (
    <PageContainer
      eyebrow="Gameplay UI · Static preview"
      title="Duel interface preview"
      description="Presentational building blocks for the live match, assembled with sample content. No socket events, ticking timers or scoring logic are active in this build."
      actions={
        <ButtonLink to="/design" variant="secondary" leftIcon={<Icon name="design" size={18} />}>
          Component library
        </ButtonLink>
      }
    >
      <DuelPreview />
    </PageContainer>
  )
}
