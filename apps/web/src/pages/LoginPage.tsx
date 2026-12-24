import { Navigate, useSearchParams } from 'react-router'
import { Alert } from '@/components/feedback/Alert'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { PageContainer } from '@/components/ui/PageContainer'
import { resolveReturnPath } from '@/app/router/returnPath'
import { useSession } from '@/features/auth/session/useSession'
import styles from './LoginPage.module.css'
import pageStyles from './PageStack.module.css'

/**
 * Routing placeholder for `/login`. It intentionally contains no credential
 * form, token handling or API calls — the real sign-in experience ships with
 * #7/#8 after the auth contract is approved. It only handles safe post-login
 * return navigation for already-authenticated visitors.
 */
export default function LoginPage() {
  const { state } = useSession()
  const [searchParams] = useSearchParams()
  const nextParam = searchParams.get('next')
  const safeNext = resolveReturnPath(nextParam, '/')
  const sessionExpired =
    searchParams.get('reason') === 'expired' ||
    (state.status === 'unauthenticated' && state.reason === 'expired')

  if (state.status === 'authenticated') {
    return <Navigate to={safeNext} replace />
  }

  return (
    <PageContainer
      size="narrow"
      eyebrow="Account access"
      title="Sign in"
      description="The SkillDuels sign-in experience arrives with issues #7 and #8 once the authentication contract is approved."
    >
      <div className={pageStyles.stack}>
        {sessionExpired ? (
          <Alert tone="warning" title="Your session has ended.">
            Sign in again when authentication is connected to continue where you left off.
          </Alert>
        ) : null}
        <Card padding="lg">
          <EmptyState
            icon="profile"
            title="Authentication UI is not connected yet"
            description="No credentials are collected on this placeholder page. The session interface and access guards are ready for the real session adapter from issue #7."
            action={
              <ButtonLink to="/" variant="secondary" leftIcon={<Icon name="overview" size={16} />}>
                Back to overview
              </ButtonLink>
            }
          />
          {nextParam && safeNext !== '/' ? (
            <p className={styles.returnNote}>
              After sign-in you will return to <code>{safeNext}</code>.
            </p>
          ) : null}
        </Card>
      </div>
    </PageContainer>
  )
}
