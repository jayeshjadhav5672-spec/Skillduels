import type { ReactNode } from 'react'
import { cx } from '@/utils/cx'
import { Spinner } from '@/components/feedback/Spinner'
import { BrandMark } from '@/components/layout/BrandMark'
import { useDocumentTitle } from '@/app/hooks/useRouteTitle'
import styles from './AccessStateScreen.module.css'

export type AccessStateTone = 'loading' | 'error' | 'forbidden'

export interface AccessStateScreenProps {
  pageTitle: string
  eyebrow: string
  title: string
  description: ReactNode
  tone?: AccessStateTone
  loadingLabel?: string
  actions?: ReactNode
}

/**
 * Full-page state used by route guards and the route error boundary. Provides
 * skip link, header/main landmarks, a single h1, accessible status/alert
 * announcements and recovery actions without exposing protected navigation.
 */
export function AccessStateScreen({
  pageTitle,
  eyebrow,
  title,
  description,
  tone = 'loading',
  loadingLabel,
  actions,
}: AccessStateScreenProps) {
  useDocumentTitle(pageTitle)
  const isAlert = tone !== 'loading'

  return (
    <div className={styles.root}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className={styles.header}>
        <BrandMark />
      </header>
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <section
          className={cx(
            styles.panel,
            tone === 'error' && styles.error,
            tone === 'forbidden' && styles.forbidden,
          )}
          role={isAlert ? 'alert' : undefined}
          aria-busy={tone === 'loading' ? true : undefined}
        >
          <p className={styles.eyebrow}>{eyebrow}</p>
          <h1 className={styles.title}>{title}</h1>
          <div className={styles.description}>{description}</div>
          {tone === 'loading' ? (
            <div className={styles.loadingIndicator}>
              <Spinner size="md" label={loadingLabel ?? title} showLabel />
            </div>
          ) : null}
          {actions ? <div className={styles.actions}>{actions}</div> : null}
        </section>
      </main>
      <footer className={styles.footer}>
        <p>SkillDuels · The Duel Ledger</p>
        <p>Access guards are a user-experience control. The server remains authoritative.</p>
      </footer>
    </div>
  )
}
