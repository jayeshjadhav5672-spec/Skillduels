import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import type { NavGroupDefinition } from '@/app/navigation'
import { BrandMark } from './BrandMark'
import { SidebarNav } from './SidebarNav'
import styles from './MobileNavDrawer.module.css'

export interface MobileNavDrawerProps {
  open: boolean
  onClose: () => void
  groups?: NavGroupDefinition[]
  footer?: ReactNode
  navLabel?: string
  dialogLabel?: string
}

export function MobileNavDrawer({
  open,
  onClose,
  groups,
  footer,
  navLabel = 'Primary',
  dialogLabel = 'Navigation',
}: MobileNavDrawerProps) {
  const drawerRef = useFocusTrap<HTMLElement>(open, { onEscape: onClose })

  if (!open) {
    return null
  }

  return createPortal(
    <div className={styles.root}>
      <div className={styles.backdrop} aria-hidden="true" onClick={onClose} />
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={dialogLabel}
        tabIndex={-1}
        className={styles.drawer}
      >
        <div className={styles.drawerHeader}>
          <BrandMark onNavigate={onClose} />
          <Button
            variant="ghost"
            size="md"
            className={styles.closeButton}
            onClick={onClose}
            leftIcon={<Icon name="close" size={18} />}
            aria-label="Close navigation"
          />
        </div>
        <div className={styles.drawerBody}>
          <SidebarNav
            showBrand={false}
            groups={groups}
            footer={footer}
            onNavigate={onClose}
            navLabel={navLabel}
          />
        </div>
      </aside>
    </div>,
    document.body,
  )
}
