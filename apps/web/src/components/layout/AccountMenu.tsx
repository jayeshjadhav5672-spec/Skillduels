import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useToast } from '@/components/feedback/useToast'
import { Avatar } from '@/components/ui/Avatar'
import { Dropdown, type DropdownItem } from '@/components/ui/Dropdown'
import { useSession } from '@/features/auth/session/useSession'
import { cx } from '@/utils/cx'
import styles from './AccountMenu.module.css'

export interface AccountMenuProps {
  fullWidth?: boolean
  className?: string
}

/**
 * Authenticated account menu. Profile/admin entries are derived only from the
 * injected session snapshot; logout is delegated to the session adapter.
 */
export function AccountMenu({ fullWidth = false, className }: AccountMenuProps) {
  const { state, logout } = useSession()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [loggingOut, setLoggingOut] = useState(false)

  if (state.status !== 'authenticated') {
    return null
  }

  const { principal, adminAccess } = state

  const handleLogout = async () => {
    if (loggingOut) {
      return
    }
    setLoggingOut(true)
    try {
      await logout()
    } catch {
      toast({
        tone: 'danger',
        title: "We couldn't sign you out",
        description: 'Your session is still active. Please try again.',
      })
    } finally {
      setLoggingOut(false)
    }
  }

  const items: DropdownItem[] = [
    {
      id: 'profile',
      label: 'View profile',
      description: 'Open your player profile',
      icon: 'profile',
      onSelect: () => {
        void navigate('/profile')
      },
    },
  ]

  if (adminAccess === 'confirmed') {
    items.push({
      id: 'admin',
      label: 'Admin console',
      description: 'Server-confirmed admin access',
      icon: 'overview',
      onSelect: () => {
        void navigate('/admin')
      },
    })
  }

  items.push({
    id: 'logout',
    label: loggingOut ? 'Signing out…' : 'Log out',
    description: 'End this session',
    icon: 'arrowRight',
    tone: 'danger',
    disabled: loggingOut,
    onSelect: () => {
      void handleLogout()
    },
  })

  return (
    <Dropdown
      label="Account"
      triggerAriaLabel={`Account menu for ${principal.displayName}`}
      triggerVariant="ghost"
      triggerSize="md"
      leadingIcon={
        <Avatar name={principal.displayName} src={principal.avatarUrl ?? undefined} size="xs" />
      }
      items={items}
      align="end"
      fullWidth={fullWidth}
      className={cx(styles.root, className)}
    />
  )
}
