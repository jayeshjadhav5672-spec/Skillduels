import { EmptyState } from '@/components/feedback/EmptyState'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'

export default function AdminUsersPage() {
  return (
    <PageContainer
      eyebrow="Admin · Users"
      title="User administration"
      description="User directory, role management and account moderation will appear here once approved admin APIs are implemented in SD-109."
    >
      <EmptyState
        icon="users"
        title="User tools are not connected yet"
        description="No user records are fetched or shown in this placeholder. Admin navigation is only available after server-confirmed admin access."
        action={
          <ButtonLink to="/admin" variant="secondary" leftIcon={<Icon name="overview" size={16} />}>
            Back to admin overview
          </ButtonLink>
        }
      />
    </PageContainer>
  )
}
