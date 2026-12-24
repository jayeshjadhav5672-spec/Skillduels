import { AccessStateScreen } from '@/app/states/AccessStateScreen'
import { Button } from '@/components/ui/Button'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'

export default function RouteErrorPage() {
  return (
    <AccessStateScreen
      pageTitle="Something went wrong"
      eyebrow="Route error"
      title="This view hit a snag"
      description="An unexpected error interrupted the page. Reload to try again, or return to the arena overview. No account or match state is affected by this view error."
      tone="error"
      actions={
        <>
          <Button
            variant="primary"
            size="md"
            leftIcon={<Icon name="refresh" size={16} />}
            onClick={() => window.location.reload()}
          >
            Reload page
          </Button>
          <ButtonLink to="/" variant="ghost">
            Back to overview
          </ButtonLink>
        </>
      }
    />
  )
}
