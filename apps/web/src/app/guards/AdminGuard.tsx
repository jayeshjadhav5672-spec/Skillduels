import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '@/features/auth/session/useSession'
import { buildLoginPath, currentLocationPath, sanitizeReturnPath } from '@/app/router/returnPath'
import {
  AdminAccessUnknownScreen,
  AdminForbiddenScreen,
  SessionLoadingScreen,
  SessionUnavailableScreen,
} from '@/app/states/SessionGuardScreens'

/**
 * Fail-closed guard for administration routes.
 * Admin navigation/content is only mounted when the session adapter reports
 * `adminAccess === 'confirmed'`. Denied shows a forbidden state; unknown shows a
 * recoverable verification error and never renders the admin area.
 */
export function AdminGuard() {
  const { state, retry } = useSession()
  const location = useLocation()

  if (state.status === 'loading') {
    return <SessionLoadingScreen title="Checking admin access" />
  }
  if (state.status === 'unavailable') {
    return <SessionUnavailableScreen onRetry={retry} message={state.message} />
  }
  if (state.status === 'unauthenticated') {
    const returnTo = sanitizeReturnPath(currentLocationPath(location))
    return (
      <Navigate
        to={buildLoginPath({
          returnTo,
          reason: state.reason === 'expired' ? 'expired' : undefined,
        })}
        replace
      />
    )
  }

  switch (state.adminAccess) {
    case 'confirmed':
      return <Outlet />
    case 'denied':
      return <AdminForbiddenScreen />
    case 'unknown':
    default:
      return <AdminAccessUnknownScreen onRetry={retry} />
  }
}
