import { NavLink } from 'react-router'
import { NAV_GROUPS } from '@/app/navigation'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import { BrandMark } from './BrandMark'
import { ProfilePreview } from './ProfilePreview'
import styles from './SidebarNav.module.css'

export interface SidebarNavProps {
  showBrand?: boolean
  showProfile?: boolean
  onNavigate?: () => void
  className?: string
}

export function SidebarNav({
  showBrand = true,
  showProfile = false,
  onNavigate,
  className,
}: SidebarNavProps) {
  return (
    <div className={cx(styles.root, className)}>
      {showBrand ? (
        <div className={styles.brandWrap}>
          <BrandMark onNavigate={onNavigate} />
        </div>
      ) : null}

      <nav aria-label="Primary" className={styles.nav}>
        {NAV_GROUPS.map((group) => (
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

      <div className={styles.footer}>
        {showProfile ? (
          <div className={styles.profileBlock}>
            <ProfilePreview />
            <p className={styles.profileNote}>Sign-in and player identity arrive with WEB-001.</p>
          </div>
        ) : null}
        <div className={styles.buildCard}>
          <div className={styles.buildTop}>
            <span className={styles.buildLabel}>Build status</span>
            <Badge tone="primary" size="sm">
              Phase 1
            </Badge>
          </div>
          <p className={styles.buildTitle}>Design system v1</p>
          <p className={styles.buildText}>Static shell preview. No live match or account data.</p>
        </div>
      </div>
    </div>
  )
}
