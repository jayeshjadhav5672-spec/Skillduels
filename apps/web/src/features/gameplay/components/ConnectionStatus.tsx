import { Icon, type IconName } from '@/components/ui/Icon'
import { cx } from '@/utils/cx'
import styles from './ConnectionStatus.module.css'

export type ConnectionState = 'connected' | 'reconnecting' | 'offline'

export interface ConnectionStatusProps {
  status: ConnectionState
  label?: string
  className?: string
}

const STATUS_META: Record<ConnectionState, { label: string; icon: IconName }> = {
  connected: { label: 'Connected', icon: 'wifi' },
  reconnecting: { label: 'Reconnecting…', icon: 'refresh' },
  offline: { label: 'Connection lost', icon: 'wifiOff' },
}

export function ConnectionStatus({ status, label, className }: ConnectionStatusProps) {
  const meta = STATUS_META[status]
  return (
    <span
      role="status"
      aria-live="polite"
      data-status={status}
      className={cx(styles.root, styles[status], className)}
    >
      <Icon name={meta.icon} size={14} className={styles.icon} />
      {label ?? meta.label}
    </span>
  )
}
