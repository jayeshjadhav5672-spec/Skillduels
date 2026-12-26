import type { IconName } from '@/components/ui/Icon'

export interface NavItemDefinition {
  to: string
  label: string
  icon: IconName
  end?: boolean
}

export interface NavGroupDefinition {
  id: string
  label: string
  items: NavItemDefinition[]
}

/** Shared public top-navigation items (also reused in the mobile drawer). */
export const PUBLIC_NAV_ITEMS: NavItemDefinition[] = [
  { to: '/', label: 'Lobby', icon: 'overview', end: true },
  { to: '/play', label: 'Practice arena', icon: 'swords' },
  { to: '/leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
  { to: '/design', label: 'Design system', icon: 'design' },
]

export const PUBLIC_NAV_GROUPS: NavGroupDefinition[] = [
  { id: 'explore', label: 'Explore', items: PUBLIC_NAV_ITEMS },
]

/** Signed-in player area navigation. */
export const AUTHENTICATED_NAV_GROUPS: NavGroupDefinition[] = [
  {
    id: 'arena',
    label: 'Arena',
    items: [
      { to: '/', label: 'Lobby', icon: 'overview', end: true },
      { to: '/play', label: 'Practice arena', icon: 'swords' },
      { to: '/leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    items: [{ to: '/profile', label: 'Profile', icon: 'profile' }],
  },
  {
    id: 'system',
    label: 'System',
    items: [{ to: '/design', label: 'Design system', icon: 'design' }],
  },
]

/** Administration-only navigation; only mounted after AdminGuard confirms access. */
export const ADMIN_NAV_GROUPS: NavGroupDefinition[] = [
  {
    id: 'administration',
    label: 'Administration',
    items: [
      { to: '/admin', label: 'Admin overview', icon: 'overview', end: true },
      { to: '/admin/users', label: 'Users', icon: 'users' },
      { to: '/admin/content', label: 'Content', icon: 'design' },
    ],
  },
  {
    id: 'site',
    label: 'Site',
    items: [{ to: '/', label: 'Back to arena', icon: 'arrowRight', end: true }],
  },
]

/** Default navigation used by the shared sidebar when no group list is supplied. */
export const NAV_GROUPS: NavGroupDefinition[] = AUTHENTICATED_NAV_GROUPS
