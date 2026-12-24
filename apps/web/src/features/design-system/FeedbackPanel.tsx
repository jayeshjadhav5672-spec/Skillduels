import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { Alert } from '@/components/feedback/Alert'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Skeleton } from '@/components/feedback/Skeleton'
import { Spinner } from '@/components/feedback/Spinner'
import { useToast } from '@/components/feedback/useToast'
import shared from './showcase.module.css'
import styles from './FeedbackPanel.module.css'

export function FeedbackPanel() {
  const { toast } = useToast()

  return (
    <div className={shared.stack}>
      <section aria-labelledby="feedback-loading-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>Loading</p>
          <h2 id="feedback-loading-heading" className={shared.title}>
            Spinners & skeletons
          </h2>
          <p className={shared.description}>
            Standalone spinners announce <code>role=&quot;status&quot;</code> with a real label;
            decorative spinners inside buttons stay hidden. Skeletons are hidden from assistive
            technology because surrounding text or a status message describes the wait.
          </p>
        </div>
        <Card padding="md">
          <div className={shared.grid2}>
            <div className={shared.subsection}>
              <p className={shared.subLabel}>Spinners · sm / md / lg</p>
              <div className={shared.row}>
                <Spinner size="sm" label="Small spinner" />
                <Spinner size="md" label="Medium spinner" />
                <Spinner size="lg" label="Large spinner" />
                <Spinner size="md" label="Loading match snapshot" showLabel />
              </div>
              <p className={shared.note}>
                Use skeletons for known layouts and spinners for short, indeterminate actions.
              </p>
            </div>
            <div className={shared.subsection}>
              <p className={shared.subLabel}>Skeleton composition</p>
              <div className={styles.skeletonCard} aria-hidden="true">
                <div className={styles.identitySkeleton}>
                  <Skeleton variant="circle" />
                  <div className={styles.identityLines}>
                    <Skeleton variant="text" width="55%" />
                    <Skeleton variant="text" width="35%" />
                  </div>
                </div>
                <Skeleton variant="text" lines={3} />
                <Skeleton variant="rect" height={72} />
              </div>
              <p className={shared.note}>
                Define the wrapper&apos;s loading state in its parent so layout does not jump when
                content arrives.
              </p>
            </div>
          </div>
        </Card>
      </section>

      <section aria-labelledby="feedback-states-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>States</p>
          <h2 id="feedback-states-heading" className={shared.title}>
            Empty & error states
          </h2>
          <p className={shared.description}>
            Empty states invite the next action. Errors explain what happened, avoid blame and offer
            a recovery path; the error container announces with <code>role=&quot;alert&quot;</code>.
          </p>
        </div>
        <div className={styles.stateGrid}>
          <EmptyState
            icon="trophy"
            title="No duels played yet"
            description="When the first official result lands, it will appear here with scores and XP."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  toast({
                    title: 'Empty-state action',
                    description: 'Every empty state offers one clear next step.',
                    tone: 'info',
                  })
                }
              >
                Find a category
              </Button>
            }
          />
          <ErrorState
            title="Could not load the snapshot"
            description="The realtime connection dropped before the match snapshot arrived. Check your connection and try again."
            referenceId="PREVIEW-RECONNECT-01"
            onRetry={() =>
              toast({
                title: 'Retry requested',
                description:
                  'In production this would trigger a bounded reconnect and snapshot resync.',
                tone: 'warning',
              })
            }
          />
        </div>
      </section>

      <section aria-labelledby="feedback-alerts-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>Inline feedback</p>
          <h2 id="feedback-alerts-heading" className={shared.title}>
            Alert banners
          </h2>
          <p className={shared.description}>
            Alerts stay in the flow next to the content they describe. Info and success announce
            politely; warning and danger announce assertively and never rely on color alone.
          </p>
        </div>
        <div className={shared.grid2}>
          <Alert tone="info" title="Match snapshot refreshed">
            The latest authoritative board was restored after reconnecting.
          </Alert>
          <Alert tone="success" title="Answer locked">
            Your response was accepted by the server.
          </Alert>
          <Alert tone="warning" title="Reconnecting to the duel">
            Answers are paused until the authoritative snapshot returns.
          </Alert>
          <Alert
            tone="danger"
            title="Could not save your answer"
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  toast({
                    title: 'Retry requested',
                    description: 'In production this retries with the same idempotency key.',
                    tone: 'warning',
                  })
                }
              >
                Try again
              </Button>
            }
          >
            Check your connection and send the answer again.
          </Alert>
        </div>
        <p className={shared.note}>
          Static examples only — match states are driven by Roshan&apos;s approved Socket.IO
          contract in Phase 3.
        </p>
      </section>

      <section aria-labelledby="feedback-toast-heading" className={shared.group}>
        <div className={shared.groupHeader}>
          <p className={shared.eyebrow}>Notifications</p>
          <h2 id="feedback-toast-heading" className={shared.title}>
            Toast feedback
          </h2>
          <p className={shared.description}>
            Toasts stack bottom-right, auto-dismiss after five seconds and can be dismissed early.
            Errors announce assertively; other tones announce politely. They never carry the only
            copy of essential information.
          </p>
        </div>
        <Card padding="md">
          <div className={styles.cardStack}>
            <CardHeader
              eyebrow="ToastProvider"
              title="Trigger each tone"
              description="Watch focus stay put while each notification appears and dismisses."
            />
            <div className={styles.toastRow}>
              <Button
                variant="secondary"
                leftIcon={<Icon name="info" size={16} />}
                onClick={() =>
                  toast({
                    title: 'New category unlocked',
                    description: 'Physics · Waves is now available for duels.',
                    tone: 'info',
                  })
                }
              >
                Info toast
              </Button>
              <Button
                variant="secondary"
                leftIcon={<Icon name="checkCircle" size={16} />}
                onClick={() =>
                  toast({
                    title: 'Answer locked',
                    description: 'Your answer was accepted by the server.',
                    tone: 'success',
                  })
                }
              >
                Success toast
              </Button>
              <Button
                variant="secondary"
                leftIcon={<Icon name="timer" size={16} />}
                onClick={() =>
                  toast({
                    title: 'Clock running low',
                    description:
                      'Timer state is display-only until the server resolves the question.',
                    tone: 'warning',
                  })
                }
              >
                Warning toast
              </Button>
              <Button
                variant="danger"
                leftIcon={<Icon name="wifiOff" size={16} />}
                onClick={() =>
                  toast({
                    title: 'Connection lost',
                    description: 'Reconnect to resync from the authoritative match snapshot.',
                    tone: 'danger',
                  })
                }
              >
                Danger toast
              </Button>
            </div>
            <p className={shared.note}>
              Essential errors are also rendered inline near the affected control or match region;
              toasts supplement, never replace, persistent state.
            </p>
          </div>
        </Card>
      </section>
    </div>
  )
}
