import { cx } from '@/utils/cx'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import styles from './ProfilePreview.module.css'

export interface ProfilePreviewProps {
  compact?: boolean
  className?: string
}

/**
 * Static placeholder for the authenticated player area.
 * Deliberately makes no claim of a real session until WEB-001 wires authentication.
 */
export function ProfilePreview({ compact = false, className }: ProfilePreviewProps) {
  return (
    <div
      role="group"
      className={cx(styles.root, compact ? styles.compact : styles.full, className)}
      aria-label="Player profile preview"
    >
      <Avatar name="Guest player" size={compact ? 'sm' : 'md'} />
      <div className={styles.text}>
        <span className={styles.name}>Guest player</span>
        <span className={styles.meta}>{compact ? 'Preview' : 'Preview profile'}</span>
      </div>
      {!compact ? (
        <Badge tone="neutral" size="sm">
          Shell
        </Badge>
      ) : null}
    </div>
  )
}
