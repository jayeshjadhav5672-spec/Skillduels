import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { BrandMark } from './BrandMark'
import { ProfilePreview } from './ProfilePreview'
import styles from './ShellHeader.module.css'

export interface ShellHeaderProps {
  pageTitle: string
  onOpenNav: () => void
}

export function ShellHeader({ pageTitle, onOpenNav }: ShellHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <Button
          variant="ghost"
          size="md"
          className={styles.menuButton}
          onClick={onOpenNav}
          leftIcon={<Icon name="menu" size={20} />}
          aria-label="Open navigation"
        />
        <span className={styles.mobileBrand}>
          <BrandMark />
        </span>
        <div className={styles.context}>
          <span className={styles.contextAxis} aria-hidden="true" />
          <div>
            <p className={styles.contextEyebrow}>SkillDuels arena</p>
            <p className={styles.contextTitle}>{pageTitle}</p>
          </div>
        </div>
      </div>
      <div className={styles.right}>
        <Badge tone="secondary" dot className={styles.statusBadge}>
          Foundation preview
        </Badge>
        <div className={styles.userArea}>
          <ProfilePreview compact />
        </div>
      </div>
    </header>
  )
}
