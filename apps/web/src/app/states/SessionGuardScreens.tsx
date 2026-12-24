import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { AccessStateScreen } from './AccessStateScreen'

export interface SessionLoadingScreenProps {
  title?: string
  description?: string
}

export function SessionLoadingScreen({
  title = 'Checking your session',
  description = 'Verifying your session before opening this area. This will only take a moment.',
}: SessionLoadingScreenProps) {
  return (
    <AccessStateScreen
      pageTitle="Checking session"
      eyebrow="Session check"
      title={title}
      description={description}
      tone="loading"
      loadingLabel={title}
    />
  )
}

export interface SessionUnavailableScreenProps {
  onRetry: () => Promise<void>
  message?: string
}

export function SessionUnavailableScreen({ onRetry, message }: SessionUnavailableScreenProps) {
  const [retrying, setRetrying] = useState(false)

  const handleRetry = async () => {
    setRetrying(true)
    try {
      await onRetry()
    } catch {
      // Keep the recoverable state visible; the session adapter owns error reporting.
    } finally {
      setRetrying(false)
    }
  }

  return (
    <AccessStateScreen
      pageTitle="Session unavailable"
      eyebrow="Session unavailable"
      title="We couldn't load your session"
      description={
        message ??
        'The session service is not available right now. Try again, or return to the public overview while we reconnect.'
      }
      tone="error"
      actions={
        <>
          <Button
            variant="primary"
            size="md"
            isLoading={retrying}
            leftIcon={<Icon name="refresh" size={16} />}
            onClick={() => {
              void handleRetry()
            }}
          >
            Try again
          </Button>
          <ButtonLink to="/" variant="ghost">
            Back to overview
          </ButtonLink>
        </>
      }
    />
  )
}

export function AdminForbiddenScreen() {
  return (
    <AccessStateScreen
      pageTitle="Forbidden"
      eyebrow="403 · Forbidden"
      title="Admin access required"
      description="Your account is signed in, but the server has not confirmed admin access for it. This area is restricted to authorized administrators."
      tone="forbidden"
      actions={
        <>
          <ButtonLink to="/" variant="primary" leftIcon={<Icon name="overview" size={16} />}>
            Back to overview
          </ButtonLink>
          <ButtonLink to="/profile" variant="ghost">
            Open profile
          </ButtonLink>
        </>
      }
    />
  )
}

export interface AdminAccessUnknownScreenProps {
  onRetry: () => Promise<void>
}

export function AdminAccessUnknownScreen({ onRetry }: AdminAccessUnknownScreenProps) {
  const [retrying, setRetrying] = useState(false)

  const handleRetry = async () => {
    setRetrying(true)
    try {
      await onRetry()
    } catch {
      // Fail closed and keep the recoverable verification error visible.
    } finally {
      setRetrying(false)
    }
  }

  return (
    <AccessStateScreen
      pageTitle="Admin access not verified"
      eyebrow="403 · Verification required"
      title="Admin access could not be verified"
      description="We couldn't confirm server-approved admin access for this session. Access is denied until verification succeeds."
      tone="error"
      actions={
        <>
          <Button
            variant="primary"
            size="md"
            isLoading={retrying}
            leftIcon={<Icon name="refresh" size={16} />}
            onClick={() => {
              void handleRetry()
            }}
          >
            Try again
          </Button>
          <ButtonLink to="/" variant="ghost">
            Back to overview
          </ButtonLink>
        </>
      }
    />
  )
}
