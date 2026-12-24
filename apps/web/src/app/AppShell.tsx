import { Suspense, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useMatches } from 'react-router'
import { MobileNavDrawer } from '@/components/layout/MobileNavDrawer'
import { ShellHeader } from '@/components/layout/ShellHeader'
import { SidebarNav } from '@/components/layout/SidebarNav'
import { RouteFallback } from './RouteFallback'
import styles from './AppShell.module.css'

interface PageRouteHandle {
  title?: string
}

function getRouteTitle(matches: ReturnType<typeof useMatches>): string {
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const match = matches[index]
    const handle = match?.handle as PageRouteHandle | undefined
    if (handle?.title) {
      return handle.title
    }
  }
  return 'Overview'
}

export function AppShell() {
  const [navOpen, setNavOpen] = useState(false)
  const location = useLocation()
  const matches = useMatches()
  const mainRef = useRef<HTMLElement>(null)
  const isInitialRender = useRef(true)
  const routeTitle = getRouteTitle(matches)

  useEffect(() => {
    document.title =
      routeTitle === 'Overview'
        ? 'SkillDuels — Competitive learning arena'
        : `${routeTitle} · SkillDuels`
  }, [routeTitle])

  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false
      return
    }
    mainRef.current?.focus()
  }, [location.pathname])

  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <aside className={styles.sidebar} aria-label="Sidebar">
        <SidebarNav />
      </aside>
      <div className={styles.workspace}>
        <ShellHeader pageTitle={routeTitle} onOpenNav={() => setNavOpen(true)} />
        <main id="main-content" ref={mainRef} tabIndex={-1} className={styles.main}>
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <MobileNavDrawer open={navOpen} onClose={() => setNavOpen(false)} />
    </div>
  )
}
