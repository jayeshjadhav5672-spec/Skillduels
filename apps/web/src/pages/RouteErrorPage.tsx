import { ButtonLink } from '@/components/ui/ButtonLink'
import { ErrorState } from '@/components/feedback/ErrorState'
import { BrandMark } from '@/components/layout/BrandMark'
import styles from './RouteErrorPage.module.css'

export default function RouteErrorPage() {
  return (
    <div className={styles.page}>
      <div className={styles.panel}>
        <div className={styles.brandRow}>
          <BrandMark />
        </div>
        <ErrorState
          title="This view hit a snag"
          description="An unexpected error interrupted the page. Reload to try again, or return to the arena overview. No match or account state is affected by this shell preview."
          onRetry={() => window.location.reload()}
          action={
            <ButtonLink to="/" variant="ghost">
              Back to overview
            </ButtonLink>
          }
        />
      </div>
    </div>
  )
}
