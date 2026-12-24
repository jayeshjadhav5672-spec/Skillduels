import { EmptyState } from '@/components/feedback/EmptyState'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'

export default function AdminContentPage() {
  return (
    <PageContainer
      eyebrow="Admin · Content"
      title="Content moderation"
      description="Question authoring, category management and moderation workflows will appear here once approved admin APIs are implemented in SD-109."
    >
      <EmptyState
        icon="design"
        title="Content tools are not connected yet"
        description="No questions, categories or moderation data are fetched or shown in this placeholder."
        action={
          <ButtonLink to="/admin" variant="secondary" leftIcon={<Icon name="overview" size={16} />}>
            Back to admin overview
          </ButtonLink>
        }
      />
    </PageContainer>
  )
}
