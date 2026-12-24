import { cx } from '@/utils/cx'
import { Avatar } from '@/components/ui/Avatar'
import styles from './ProfilePreview.module.css'

export interface ProfilePreviewProps {
  name: string
  avatarUrl?: string | null
  meta?: string
  compact?: boolean
  className?: string
}

/**
 * Session-driven player summary. Renders the authenticated principal supplied
 * by the session adapter; never fabricates a signed-in identity.
 */
export function ProfilePreview({
  name,
  avatarUrl,
  meta = 'Signed in',
  compact = false,
  className,
}: ProfilePreviewProps) {
  return (
    <div
      role="group"
      className={cx(styles.root, compact ? styles.compact : styles.full, className)}
      aria-label={`Session profile: ${name}`}
    >
      <Avatar name={name} src={avatarUrl ?? undefined} size={compact ? 'sm' : 'md'} />
      <div className={styles.text}>
        <span className={styles.name}>{name}</span>
        <span className={styles.meta}>{meta}</span>
      </div>
    </div>
  )
}
