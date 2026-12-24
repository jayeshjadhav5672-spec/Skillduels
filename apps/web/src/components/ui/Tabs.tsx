import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '@/utils/cx'
import { Icon, type IconName } from './Icon'
import styles from './Tabs.module.css'

export interface TabItem {
  id: string
  label: string
  content: ReactNode
  icon?: IconName
  disabled?: boolean
}

export interface TabsProps {
  items: TabItem[]
  ariaLabel: string
  defaultValue?: string
  value?: string
  onValueChange?: (id: string) => void
  className?: string
}

export function Tabs({
  items,
  ariaLabel,
  defaultValue,
  value,
  onValueChange,
  className,
}: TabsProps) {
  const baseId = useId()
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const firstEnabled = items.find((item) => !item.disabled)?.id ?? ''
  const [internalValue, setInternalValue] = useState(defaultValue ?? firstEnabled)
  const requestedValue = value ?? internalValue
  const activeItem =
    items.find((item) => item.id === requestedValue && !item.disabled) ??
    items.find((item) => !item.disabled)
  const activeId = activeItem?.id ?? ''
  const enabledItems = items.filter((item) => !item.disabled)

  const selectTab = (id: string) => {
    if (value === undefined) {
      setInternalValue(id)
    }
    onValueChange?.(id)
  }

  const focusTab = (id: string) => {
    selectTab(id)
    tabRefs.current[id]?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentId: string) => {
    if (enabledItems.length === 0) {
      return
    }
    const currentIndex = enabledItems.findIndex((item) => item.id === currentId)
    let nextIndex: number

    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (currentIndex + 1 + enabledItems.length) % enabledItems.length
        break
      case 'ArrowLeft':
        nextIndex = (currentIndex - 1 + enabledItems.length) % enabledItems.length
        break
      case 'Home':
        nextIndex = 0
        break
      case 'End':
        nextIndex = enabledItems.length - 1
        break
      default:
        return
    }

    event.preventDefault()
    const nextItem = enabledItems[nextIndex]
    if (nextItem) {
      focusTab(nextItem.id)
    }
  }

  return (
    <div className={cx(styles.root, className)}>
      <div role="tablist" aria-label={ariaLabel} className={styles.tabList}>
        {items.map((item) => {
          const isSelected = item.id === activeId
          const tabId = `${baseId}-tab-${item.id}`
          const panelId = `${baseId}-panel-${item.id}`
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[item.id] = node
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              disabled={item.disabled}
              className={styles.tab}
              onClick={() => selectTab(item.id)}
              onKeyDown={(event) => handleKeyDown(event, item.id)}
            >
              {item.icon ? <Icon name={item.icon} size={16} className={styles.icon} /> : null}
              {item.label}
            </button>
          )
        })}
      </div>
      {activeItem ? (
        <div
          id={`${baseId}-panel-${activeItem.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeItem.id}`}
          tabIndex={0}
          className={styles.panel}
        >
          {activeItem.content}
        </div>
      ) : null}
    </div>
  )
}
