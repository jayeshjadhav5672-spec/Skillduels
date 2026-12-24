import { lazy } from 'react'
import type { RouteObject } from 'react-router'
import { AppShell } from '@/app/AppShell'
import RouteErrorPage from '@/pages/RouteErrorPage'

const OverviewPage = lazy(() => import('@/pages/OverviewPage'))
const PlayPage = lazy(() => import('@/pages/PlayPage'))
const LeaderboardPage = lazy(() => import('@/pages/LeaderboardPage'))
const ProfilePage = lazy(() => import('@/pages/ProfilePage'))
const DesignSystemPage = lazy(() => import('@/pages/DesignSystemPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))

/**
 * Route tree for the Phase 1 application shell.
 * Guards and authenticated/admin route groups are added in issue #6 once the
 * session contract (#2) exists. Placeholder pages contain no business logic.
 */
export const appRoutes: RouteObject[] = [
  {
    element: <AppShell />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        index: true,
        element: <OverviewPage />,
        handle: { title: 'Overview' },
      },
      {
        path: 'play',
        element: <PlayPage />,
        handle: { title: 'Play a duel' },
      },
      {
        path: 'leaderboard',
        element: <LeaderboardPage />,
        handle: { title: 'Leaderboards' },
      },
      {
        path: 'profile',
        element: <ProfilePage />,
        handle: { title: 'Profile' },
      },
      {
        path: 'design',
        element: <DesignSystemPage />,
        handle: { title: 'Design system' },
      },
      {
        path: '*',
        element: <NotFoundPage />,
        handle: { title: 'Page not found' },
      },
    ],
  },
]
