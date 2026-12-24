import { Avatar } from '@/components/ui/Avatar'
import { Icon, type IconName } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import styles from './OpponentStatus.module.css'

export type OpponentPhase = 'waiting' | 'answering' | 'answered' | 'disconnected' | 'reconnecting'

export interface OpponentStatusProps {
  name: string
  status: OpponentPhase
  className?: string
}

const STATUS_META: Record<OpponentPhase, { label: string; icon: IconName }> = {
  waiting: { label: 'Waiting to answer', icon: 'timer' },
  answering: { label: 'Choosing an answer', icon: 'timer' },
  answered: { label: 'Answer locked', icon: 'checkCircle' },
  disconnected: { label: 'Disconnected', icon: 'wifiOff' },
  reconnecting: { label: 'Reconnecting…', icon: 'refresh' },
}

export function OpponentStatus({ name, status, className }: OpponentStatusProps) {
  const meta = STATUS_META[status]
  return (
    <div role="status" className={cx(styles.root, styles[status], className)}>
      <Avatar name={name} size="xs" />
      <span className={styles.name}>{name}</span>
      <span className={styles.divider} aria-hidden="true" />
      <Icon name={meta.icon} size={14} className={styles.icon} />
      <span className={styles.statusText}>{meta.label}</span>
    </div>
  )
}
