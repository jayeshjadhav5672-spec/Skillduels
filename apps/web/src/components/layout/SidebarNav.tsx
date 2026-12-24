import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { AUTHENTICATED_NAV_GROUPS, type NavGroupDefinition } from '@/app/navigation'
import { Icon } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import { BrandMark } from './BrandMark'
import styles from './SidebarNav.module.css'

export interface SidebarNavProps {
  groups?: NavGroupDefinition[]
  showBrand?: boolean
  onNavigate?: () => void
  className?: string
  footer?: ReactNode
  navLabel?: string
}

export function SidebarNav({
  groups = AUTHENTICATED_NAV_GROUPS,
  showBrand = true,
  onNavigate,
  className,
  footer,
  navLabel = 'Primary',
}: SidebarNavProps) {
  return (
    <div className={cx(styles.root, className)}>
      {showBrand ? (
        <div className={styles.brandWrap}>
          <BrandMark onNavigate={onNavigate} />
        </div>
      ) : null}

      <nav aria-label={navLabel} className={styles.nav}>
        {groups.map((group) => (
          <div key={group.id} className={styles.group}>
            <p className={styles.groupLabel}>{group.label}</p>
            <ul role="list" className={styles.list}>
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) => cx(styles.link, isActive && styles.linkActive)}
                  >
                    <Icon name={item.icon} size={18} className={styles.linkIcon} />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {footer ? <div className={styles.footer}>{footer}</div> : null}
    </div>
  )
}
