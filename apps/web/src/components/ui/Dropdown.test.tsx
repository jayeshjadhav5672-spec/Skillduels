import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Dropdown, type DropdownItem } from './Dropdown'

function createItems() {
  const onCherry = vi.fn()
  const onApple = vi.fn()
  const items: DropdownItem[] = [
    { id: 'apple', label: 'Apple', description: 'Crisp fruit', onSelect: onApple },
    {
      id: 'banana',
      label: 'Banana',
      description: 'Unavailable',
      disabled: true,
      onSelect: vi.fn(),
    },
    { id: 'cherry', label: 'Cherry', onSelect: onCherry },
  ]
  return { items, onApple, onCherry }
}

describe('Dropdown', () => {
  it('opens a menu, moves focus with arrow keys and selects an item', async () => {
    const user = userEvent.setup()
    const { items, onCherry } = createItems()
    render(<Dropdown label="Fruit" items={items} />)

    const trigger = screen.getByRole('button', { name: 'Fruit' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)
    expect(screen.getByRole('menu', { name: 'Fruit' })).toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    const apple = screen.getByRole('menuitem', { name: /Apple/ })
    const banana = screen.getByRole('menuitem', { name: /Banana/ })
    const cherry = screen.getByRole('menuitem', { name: /Cherry/ })
    expect(banana).toBeDisabled()

    await waitFor(() => expect(apple).toHaveFocus())

    await user.keyboard('{ArrowDown}')
    expect(cherry).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    expect(apple).toHaveFocus()

    await user.keyboard('{ArrowUp}')
    expect(cherry).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(onCherry).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('supports keyboard opening, Escape dismissal and outside clicks', async () => {
    const user = userEvent.setup()
    const { items } = createItems()
    render(
      <div>
        <p>Outside content</p>
        <Dropdown label="Fruit" items={items} />
      </div>,
    )

    const trigger = screen.getByRole('button', { name: 'Fruit' })
    trigger.focus()
    await user.keyboard('{ArrowDown}')
    const cherry = screen.getByRole('menuitem', { name: /Cherry/ })
    await waitFor(() => expect(screen.getByRole('menuitem', { name: /Apple/ })).toHaveFocus())

    await user.keyboard('{End}')
    expect(cherry).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()

    await user.keyboard('{ArrowUp}')
    await waitFor(() => expect(screen.getByRole('menuitem', { name: /Cherry/ })).toHaveFocus())

    await user.click(screen.getByText('Outside content'))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })
})
