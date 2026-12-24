import { Alert } from '@/components/feedback/Alert'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'
import { useSession } from '@/features/auth/session/useSession'
import styles from './AdminPages.module.css'

export default function AdminOverviewPage() {
  const { state } = useSession()
  const displayName =
    state.status === 'authenticated' ? state.principal.displayName : 'Administrator'

  return (
    <PageContainer
      eyebrow="Admin · Restricted area"
      title="Admin overview"
      description={`Signed in as ${displayName}. Administrative tooling arrives in SD-109; the admin shell and access guards are ready.`}
    >
      <div className={styles.stack}>
        <Alert tone="warning" title="Backend authorization remains authoritative.">
          This area is shown only after the session adapter reports server-confirmed admin access.
          Frontend visibility is never a substitute for backend permission checks.
        </Alert>

        <Card padding="lg">
          <EmptyState
            icon="overview"
            title="Administration modules are placeholders"
            description="User administration and content moderation screens are not implemented yet. No admin data is fetched or fabricated in this routing foundation."
            action={
              <>
                <ButtonLink to="/admin/users" leftIcon={<Icon name="users" size={16} />}>
                  Open users placeholder
                </ButtonLink>
                <ButtonLink
                  to="/admin/content"
                  variant="secondary"
                  leftIcon={<Icon name="design" size={16} />}
                >
                  Open content placeholder
                </ButtonLink>
              </>
            }
          />
        </Card>
      </div>
    </PageContainer>
  )
}
