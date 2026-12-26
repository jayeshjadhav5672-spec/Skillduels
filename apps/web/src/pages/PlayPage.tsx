import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'
import { PracticeArena } from '@/features/arena/PracticeArena'

export default function PlayPage() {
  return (
    <PageContainer
      size="wide"
      eyebrow="Practice arena · Solo warm-up"
      title="Step into the practice arena."
      description="Five rapid questions against Nova, a 20-second clock and instant answer breakdowns. This practice duel runs locally in your browser — no account, socket or live opponent needed."
      actions={
        <ButtonLink to="/design" variant="secondary" leftIcon={<Icon name="design" size={18} />}>
          Component library
        </ButtonLink>
      }
    >
      <PracticeArena />
    </PageContainer>
  )
}
