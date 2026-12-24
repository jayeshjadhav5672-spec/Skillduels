import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cx } from '@/utils/cx'
import { Icon, type IconName } from '@/components/ui/Icon'
import { ToastContext } from './toastContext'
import type { ToastOptions, ToastRecord, ToastTone } from './Toast.types'
import styles from './Toast.module.css'

const DEFAULT_DURATION = 5000
const MAX_VISIBLE_TOASTS = 4

const TONE_ICONS: Record<ToastTone, IconName> = {
  info: 'info',
  success: 'checkCircle',
  warning: 'alert',
  danger: 'alert',
}

function ToastItem({
  record,
  onDismiss,
}: {
  record: ToastRecord
  onDismiss: (id: string) => void
}) {
  const tone = record.tone ?? 'info'
  const duration = record.duration ?? DEFAULT_DURATION

  useEffect(() => {
    if (duration <= 0) {
      return
    }
    const timer = window.setTimeout(() => onDismiss(record.id), duration)
    return () => window.clearTimeout(timer)
  }, [duration, onDismiss, record.id])

  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cx(styles.toast, styles[tone])}>
      <span className={styles.iconTile} aria-hidden="true">
        <Icon name={TONE_ICONS[tone]} size={18} />
      </span>
      <div className={styles.content}>
        <p className={styles.title}>{record.title}</p>
        {record.description ? <p className={styles.description}>{record.description}</p> : null}
      </div>
      <button
        type="button"
        className={styles.dismiss}
        onClick={() => onDismiss(record.id)}
        aria-label={`Dismiss ${record.title}`}
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  )
}

export interface ToastProviderProps {
  children: ReactNode
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastRecord[]>([])
  const counterRef = useRef(0)

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback((options: ToastOptions): string => {
    counterRef.current += 1
    const id = `toast-${counterRef.current}`
    setToasts((current) => [...current.slice(-(MAX_VISIBLE_TOASTS - 1)), { ...options, id }])
    return id
  }, [])

  const value = useMemo(() => ({ toast, dismissToast }), [dismissToast, toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div role="region" aria-label="Notifications" className={styles.viewport}>
        {toasts.map((record) => (
          <ToastItem key={record.id} record={record} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}
