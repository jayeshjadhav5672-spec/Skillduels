import { Suspense, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Spinner } from '@/components/feedback/Spinner'
import { BrandMark } from '@/components/layout/BrandMark'
import { MobileNavDrawer } from '@/components/layout/MobileNavDrawer'
import { Button } from '@/components/ui/Button'
import { ButtonLink } from '@/components/ui/ButtonLink'
import { Icon } from '@/components/ui/Icon'
import { PUBLIC_NAV_GROUPS, PUBLIC_NAV_ITEMS } from '@/app/navigation'
import { useRouteTitle } from '@/app/hooks/useRouteTitle'
import {
  LOGIN_PATH,
  buildLoginPath,
  currentLocationPath,
  sanitizeReturnPath,
} from '@/app/router/returnPath'
import { useSession } from '@/features/auth/session/useSession'
import { RouteFallback } from '../RouteFallback'
import { cx } from '@/utils/cx'
import styles from './PublicLayout.module.css'

function PublicSessionAction({ placement = 'header' }: { placement?: 'header' | 'drawer' }) {
  const { state } = useSession()
  const location = useLocation()

  if (state.status === 'authenticated') {
    return (
      <ButtonLink
        to="/profile"
        variant="primary"
        size="md"
        rightIcon={<Icon name="arrowRight" size={16} />}
      >
        Enter arena
      </ButtonLink>
    )
  }

  if (state.status === 'loading') {
    return (
      <span role="status" className={styles.sessionStatus}>
        <Spinner size="sm" decorative />
        Checking session…
      </span>
    )
  }

  if (location.pathname === LOGIN_PATH) {
    return (
      <ButtonLink
        to="/play"
        variant="primary"
        size="md"
        leftIcon={<Icon name="swords" size={16} />}
        className={styles.playNowAction}
      >
        Play now
      </ButtonLink>
    )
  }

  const returnTo = sanitizeReturnPath(currentLocationPath(location))
  return (
    <div className={styles.sessionActions}>
      <ButtonLink
        to={buildLoginPath({ returnTo })}
        variant={placement === 'drawer' ? 'secondary' : 'ghost'}
        size="md"
        className={styles.signInAction}
      >
        Sign in
      </ButtonLink>
      <ButtonLink
        to="/play"
        variant="primary"
        size="md"
        leftIcon={<Icon name="swords" size={16} />}
        className={styles.playNowAction}
      >
        Play now
      </ButtonLink>
    </div>
  )
}

/**
 * Public layout for anonymous and shared experiences: top navigation,
 * responsive header with mobile drawer, main landmark and accessible footer.
 * Session-aware CTAs use the real injected session state (no fake identity).
 */
export function PublicLayout() {
  const [navOpen, setNavOpen] = useState(false)
  useRouteTitle()

  const drawerFooter = (
    <div className={styles.drawerFooter}>
      <PublicSessionAction placement="drawer" />
      <p className={styles.drawerNote}>
        Practice runs right here in your browser. Accounts, live duels and ranked seasons arrive
        through approved contracts and issues #7/#8.
      </p>
    </div>
  )

  return (
    <div className={styles.root}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <BrandMark />
          <nav aria-label="Public" className={styles.nav}>
            {PUBLIC_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => cx(styles.navLink, isActive && styles.navLinkActive)}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className={styles.actions}>
            <span className={styles.headerCta}>
              <PublicSessionAction placement="header" />
            </span>
            <Button
              variant="ghost"
              size="md"
              className={styles.menuButton}
              onClick={() => setNavOpen(true)}
              leftIcon={<Icon name="menu" size={20} />}
              aria-label="Open navigation"
            />
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className={styles.main}>
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <p className={styles.footerTitle}>SkillDuels · The Duel Ledger</p>
            <p className={styles.footerText}>
              Fast head-to-head knowledge duels. Warm up in the practice arena, then climb the
              ladder when live seasons open.
            </p>
          </div>
          <nav aria-label="Footer" className={styles.footerNav}>
            {PUBLIC_NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={styles.footerLink}>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <p className={styles.footerMeta}>
            Practice arena available now · Live opponents, accounts and ranked seasons are not
            connected yet.
          </p>
        </div>
      </footer>

      <MobileNavDrawer
        open={navOpen}
        onClose={() => setNavOpen(false)}
        groups={PUBLIC_NAV_GROUPS}
        footer={drawerFooter}
        navLabel="Public"
        dialogLabel="Navigation"
      />
    </div>
  )
}
