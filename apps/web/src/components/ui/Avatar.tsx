import { useState, type HTMLAttributes } from 'react'
import { cx } from '@/utils/cx'
import styles from './Avatar.module.css'

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type AvatarStatus = 'online' | 'away' | 'offline'

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  name: string
  src?: string
  alt?: string
  size?: AvatarSize
  status?: AvatarStatus
}

const TONE_CLASSES = [styles.toneBlue, styles.toneGold, styles.toneTeal, styles.toneSlate]
const STATUS_CLASSES: Record<AvatarStatus, string> = {
  online: styles.statusOnline ?? '',
  away: styles.statusAway ?? '',
  offline: styles.statusOffline ?? '',
}
const STATUS_LABELS: Record<AvatarStatus, string> = {
  online: 'Online',
  away: 'Away',
  offline: 'Offline',
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return '?'
  }
  const first = parts[0] ?? ''
  const second = parts.length > 1 ? (parts[parts.length - 1] ?? '') : ''
  const letters = second ? `${first.charAt(0)}${second.charAt(0)}` : first.slice(0, 2)
  return letters.toUpperCase() || '?'
}

function getTone(name: string): string {
  let hash = 0
  for (const char of name) {
    hash = (hash + char.codePointAt(0)! * 31) % 997
  }
  return TONE_CLASSES[hash % TONE_CLASSES.length] ?? styles.toneSlate ?? ''
}

export function Avatar({ name, src, alt, size = 'md', status, className, ...rest }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = Boolean(src) && failedSrc !== src
  const imageAlt = alt ?? name
  const initials = getInitials(name)

  return (
    <span {...rest} className={cx(styles.avatar, styles[size], getTone(name), className)}>
      {showImage && src ? (
        <img src={src} alt={imageAlt} className={styles.image} onError={() => setFailedSrc(src)} />
      ) : (
        <span
          aria-hidden={imageAlt ? undefined : true}
          role={imageAlt ? 'img' : undefined}
          aria-label={imageAlt || undefined}
        >
          {initials}
        </span>
      )}
      {status ? (
        <>
          <span
            className={cx(styles.status, STATUS_CLASSES[status])}
            aria-hidden="true"
            data-status={status}
          />
          <span className="sr-only">{STATUS_LABELS[status]}</span>
        </>
      ) : null}
    </span>
  )
}
