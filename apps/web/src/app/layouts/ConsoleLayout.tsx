import { Suspense, useState, type ReactNode } from 'react'
import { Outlet } from 'react-router'
import { MobileNavDrawer } from '@/components/layout/MobileNavDrawer'
import { ShellHeader } from '@/components/layout/ShellHeader'
import { SidebarNav } from '@/components/layout/SidebarNav'
import type { NavGroupDefinition } from '@/app/navigation'
import { useRouteTitle } from '@/app/hooks/useRouteTitle'
import { RouteFallback } from '../RouteFallback'
import styles from './ConsoleLayout.module.css'

export interface ConsoleLayoutProps {
  navGroups: NavGroupDefinition[]
  navLabel: string
  contextEyebrow: string
  statusBadge?: ReactNode
  headerUserArea?: ReactNode
  sidebarFooter: ReactNode
  mobileFooter?: ReactNode
  menuLabel?: string
  mobileDialogLabel?: string
}

/**
 * Shared responsive shell for authenticated and admin areas: skip link,
 * persistent desktop sidebar, sticky header, main landmark, lazy-route
 * Suspense fallback and focus-trapped mobile navigation drawer.
 */
export function ConsoleLayout({
  navGroups,
  navLabel,
  contextEyebrow,
  statusBadge,
  headerUserArea,
  sidebarFooter,
  mobileFooter,
  menuLabel,
  mobileDialogLabel,
}: ConsoleLayoutProps) {
  const [navOpen, setNavOpen] = useState(false)
  const routeTitle = useRouteTitle()

  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <aside className={styles.sidebar} aria-label="Sidebar">
        <SidebarNav groups={navGroups} navLabel={navLabel} footer={sidebarFooter} />
      </aside>
      <div className={styles.workspace}>
        <ShellHeader
          pageTitle={routeTitle}
          onOpenNav={() => setNavOpen(true)}
          eyebrow={contextEyebrow}
          statusBadge={statusBadge}
          userArea={headerUserArea}
          menuLabel={menuLabel}
        />
        <main id="main-content" tabIndex={-1} className={styles.main}>
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <MobileNavDrawer
        open={navOpen}
        onClose={() => setNavOpen(false)}
        groups={navGroups}
        footer={mobileFooter ?? sidebarFooter}
        navLabel={navLabel}
        dialogLabel={mobileDialogLabel}
      />
    </div>
  )
}
