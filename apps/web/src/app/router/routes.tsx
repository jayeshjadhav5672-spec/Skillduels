import { lazy } from 'react'
import type { RouteObject } from 'react-router'
import { AdminLayout } from '@/app/layouts/AdminLayout'
import { AuthenticatedLayout } from '@/app/layouts/AuthenticatedLayout'
import { PublicLayout } from '@/app/layouts/PublicLayout'
import { AdminGuard } from '@/app/guards/AdminGuard'
import { AuthenticationGuard } from '@/app/guards/AuthenticationGuard'
import { RootRoute } from './RootRoute'
import RouteErrorPage from '@/pages/RouteErrorPage'

const OverviewPage = lazy(() => import('@/pages/OverviewPage'))
const PlayPage = lazy(() => import('@/pages/PlayPage'))
const LeaderboardPage = lazy(() => import('@/pages/LeaderboardPage'))
const DesignSystemPage = lazy(() => import('@/pages/DesignSystemPage'))
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const ProfilePage = lazy(() => import('@/pages/ProfilePage'))
const AdminOverviewPage = lazy(() => import('@/pages/admin/AdminOverviewPage'))
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'))
const AdminContentPage = lazy(() => import('@/pages/admin/AdminContentPage'))

/**
 * Application route tree for issue #6.
 *
 * Public group: /, /play, /leaderboard, /design, /login, * (not-found).
 * Authenticated player group (AuthenticationGuard -> AuthenticatedLayout): /profile.
 * Admin group (AdminGuard -> AdminLayout): /admin, /admin/users, /admin/content.
 *
 * All page modules are lazy-loaded; layouts, guards and root error boundary are
 * synchronously available so loading/redirect states render immediately.
 */
export const appRoutes: RouteObject[] = [
  {
    element: <RootRoute />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          {
            index: true,
            element: <OverviewPage />,
            handle: { title: 'Overview' },
          },
          {
            path: 'play',
            element: <PlayPage />,
            handle: { title: 'Practice arena' },
          },
          {
            path: 'leaderboard',
            element: <LeaderboardPage />,
            handle: { title: 'Arena ladder' },
          },
          {
            path: 'design',
            element: <DesignSystemPage />,
            handle: { title: 'Design system' },
          },
          {
            path: 'login',
            element: <LoginPage />,
            handle: { title: 'Sign in' },
          },
          {
            path: '*',
            element: <NotFoundPage />,
            handle: { title: 'Page not found' },
          },
        ],
      },
      {
        element: <AuthenticationGuard />,
        children: [
          {
            element: <AuthenticatedLayout />,
            children: [
              {
                path: 'profile',
                element: <ProfilePage />,
                handle: { title: 'Profile' },
              },
            ],
          },
        ],
      },
      {
        path: 'admin',
        element: <AdminGuard />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              {
                index: true,
                element: <AdminOverviewPage />,
                handle: { title: 'Admin overview' },
              },
              {
                path: 'users',
                element: <AdminUsersPage />,
                handle: { title: 'Users' },
              },
              {
                path: 'content',
                element: <AdminContentPage />,
                handle: { title: 'Content' },
              },
            ],
          },
        ],
      },
    ],
  },
]
