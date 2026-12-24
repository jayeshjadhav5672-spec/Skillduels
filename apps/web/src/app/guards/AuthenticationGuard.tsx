import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '@/features/auth/session/useSession'
import { buildLoginPath, currentLocationPath, sanitizeReturnPath } from '@/app/router/returnPath'
import { SessionLoadingScreen, SessionUnavailableScreen } from '@/app/states/SessionGuardScreens'

/**
 * UX route guard for authenticated player routes.
 * - loading -> accessible loading state
 * - anonymous/expired -> redirect to /login preserving a safe internal return path
 * - unavailable -> recoverable session error state
 * - authenticated -> render child routes
 */
export function AuthenticationGuard() {
  const { state, retry } = useSession()
  const location = useLocation()

  if (state.status === 'loading') {
    return <SessionLoadingScreen />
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
  return <Outlet />
}
