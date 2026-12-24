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

export const NAV_GROUPS: NavGroupDefinition[] = [
  {
    id: 'compete',
    label: 'Compete',
    items: [
      { to: '/', label: 'Overview', icon: 'overview', end: true },
      { to: '/play', label: 'Play a duel', icon: 'duel' },
      { to: '/leaderboard', label: 'Leaderboards', icon: 'leaderboard' },
      { to: '/profile', label: 'Profile', icon: 'profile' },
    ],
  },
  {
    id: 'system',
    label: 'System',
    items: [{ to: '/design', label: 'Design system', icon: 'design' }],
  },
]
