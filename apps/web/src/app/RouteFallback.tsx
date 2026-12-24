import { Spinner } from '@/components/feedback/Spinner'
import styles from './RouteFallback.module.css'

export function RouteFallback() {
  return (
    <div className={styles.fallback}>
      <Spinner size="md" label="Loading page" showLabel />
    </div>
  )
}
