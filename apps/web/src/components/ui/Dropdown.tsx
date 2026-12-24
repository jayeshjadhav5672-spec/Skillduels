import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import { cx } from '@/utils/cx'
import type { ButtonSize, ButtonVariant } from './Button.styles'
import { Button } from './Button'
import { Icon, type IconName } from './Icon'
import styles from './Dropdown.module.css'

export interface DropdownItem {
  id: string
  label: string
  description?: string
  icon?: IconName
  tone?: 'default' | 'danger'
  disabled?: boolean
  onSelect: () => void
}

export interface DropdownProps {
  label: string
  items: DropdownItem[]
  triggerVariant?: ButtonVariant
  triggerSize?: ButtonSize
  triggerAriaLabel?: string
  leadingIcon?: ReactNode
  align?: 'start' | 'end'
  fullWidth?: boolean
  className?: string
}

export function Dropdown({
  label,
  items,
  triggerVariant = 'secondary',
  triggerSize = 'md',
  triggerAriaLabel,
  leadingIcon,
  align = 'start',
  fullWidth = false,
  className,
}: DropdownProps) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const baseId = useId()
  const triggerId = `${baseId}-trigger`
  const menuId = `${baseId}-menu`

  const enabledIndexes = items
    .map((item, index) => (item.disabled ? -1 : index))
    .filter((index) => index >= 0)
  const firstEnabled = enabledIndexes[0] ?? -1
  const lastEnabled = enabledIndexes[enabledIndexes.length - 1] ?? -1

  const closeMenu = useCallback((restoreFocus: boolean) => {
    setOpen(false)
    setActiveIndex(-1)
    if (restoreFocus) {
      triggerRef.current?.focus()
    }
  }, [])

  const openMenu = useCallback(
    (edge: 'first' | 'last') => {
      if (!items.some((item) => !item.disabled)) {
        return
      }
      setActiveIndex(edge === 'first' ? firstEnabled : lastEnabled)
      setOpen(true)
    },
    [firstEnabled, items, lastEnabled],
  )

  const moveActive = useCallback(
    (direction: 1 | -1) => {
      if (enabledIndexes.length === 0) {
        return
      }
      const currentPosition = enabledIndexes.indexOf(activeIndex)
      let nextPosition: number
      if (currentPosition === -1) {
        nextPosition = direction === 1 ? 0 : enabledIndexes.length - 1
      } else {
        nextPosition = (currentPosition + direction + enabledIndexes.length) % enabledIndexes.length
      }
      const nextIndex = enabledIndexes[nextPosition]
      if (nextIndex !== undefined) {
        setActiveIndex(nextIndex)
      }
    },
    [activeIndex, enabledIndexes],
  )

  useEffect(() => {
    if (!open) {
      return
    }
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target
      if (target instanceof Node && !rootRef.current?.contains(target)) {
        closeMenu(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [closeMenu, open])

  useEffect(() => {
    if (!open || activeIndex < 0) {
      return
    }
    itemRefs.current[activeIndex]?.focus()
  }, [activeIndex, open])

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (open) {
        moveActive(1)
      } else {
        openMenu('first')
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (open) {
        moveActive(-1)
      } else {
        openMenu('last')
      }
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      closeMenu(false)
    }
  }

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        moveActive(1)
        break
      case 'ArrowUp':
        event.preventDefault()
        moveActive(-1)
        break
      case 'Home':
        event.preventDefault()
        if (firstEnabled >= 0) {
          setActiveIndex(firstEnabled)
        }
        break
      case 'End':
        event.preventDefault()
        if (lastEnabled >= 0) {
          setActiveIndex(lastEnabled)
        }
        break
      case 'Escape':
        event.preventDefault()
        closeMenu(true)
        break
      case 'Tab':
        closeMenu(false)
        break
      default:
        break
    }
  }

  const handleSelect = (item: DropdownItem) => {
    if (item.disabled) {
      return
    }
    item.onSelect()
    closeMenu(true)
  }

  return (
    <div ref={rootRef} className={cx(styles.root, fullWidth && styles.fullWidth, className)}>
      <Button
        ref={triggerRef}
        id={triggerId}
        variant={triggerVariant}
        size={triggerSize}
        leftIcon={leadingIcon}
        rightIcon={<Icon name="chevronDown" size={16} />}
        aria-label={triggerAriaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          if (open) {
            closeMenu(false)
          } else {
            openMenu('first')
          }
        }}
        onKeyDown={handleTriggerKeyDown}
        className={styles.trigger}
      >
        {label}
      </Button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-labelledby={triggerId}
          className={cx(styles.menu, align === 'end' ? styles.alignEnd : styles.alignStart)}
          onKeyDown={handleMenuKeyDown}
        >
          {items.map((item, index) => (
            <button
              key={item.id}
              ref={(node) => {
                itemRefs.current[index] = node
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={item.disabled}
              className={cx(styles.item, item.tone === 'danger' && styles.itemDanger)}
              onClick={() => handleSelect(item)}
            >
              {item.icon ? <Icon name={item.icon} size={16} className={styles.itemIcon} /> : null}
              <span className={styles.itemText}>
                <span className={styles.itemLabel}>{item.label}</span>
                {item.description ? (
                  <span className={styles.itemDescription}>{item.description}</span>
                ) : null}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
