import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { BrandMark } from './BrandMark'
import styles from './ShellHeader.module.css'

export interface ShellHeaderProps {
  pageTitle: string
  onOpenNav: () => void
  eyebrow?: string
  statusBadge?: ReactNode
  userArea?: ReactNode
  menuLabel?: string
}

export function ShellHeader({
  pageTitle,
  onOpenNav,
  eyebrow = 'SkillDuels arena',
  statusBadge,
  userArea,
  menuLabel = 'Open navigation',
}: ShellHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <Button
          variant="ghost"
          size="md"
          className={styles.menuButton}
          onClick={onOpenNav}
          leftIcon={<Icon name="menu" size={20} />}
          aria-label={menuLabel}
        />
        <span className={styles.mobileBrand}>
          <BrandMark />
        </span>
        <div className={styles.context}>
          <span className={styles.contextAxis} aria-hidden="true" />
          <div>
            <p className={styles.contextEyebrow}>{eyebrow}</p>
            <p className={styles.contextTitle}>{pageTitle}</p>
          </div>
        </div>
      </div>
      <div className={styles.right}>
        {statusBadge ? <span className={styles.statusBadge}>{statusBadge}</span> : null}
        <div className={styles.userArea}>{userArea}</div>
      </div>
    </header>
  )
}
