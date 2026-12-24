import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Tabs, type TabItem } from './Tabs'

const items: TabItem[] = [
  { id: 'one', label: 'One', content: <p>Panel one</p> },
  { id: 'two', label: 'Two', content: <p>Panel two</p> },
  { id: 'locked', label: 'Locked', content: <p>Locked panel</p>, disabled: true },
  { id: 'three', label: 'Three', content: <p>Panel three</p> },
]

describe('Tabs', () => {
  it('switches panels on click and keeps roving tab focus', async () => {
    const user = userEvent.setup()
    render(<Tabs items={items} ariaLabel="Sections" defaultValue="one" />)

    const tabOne = screen.getByRole('tab', { name: 'One' })
    const tabTwo = screen.getByRole('tab', { name: 'Two' })
    const tabLocked = screen.getByRole('tab', { name: 'Locked' })

    expect(tabOne).toHaveAttribute('aria-selected', 'true')
    expect(tabOne).toHaveAttribute('tabindex', '0')
    expect(tabTwo).toHaveAttribute('tabindex', '-1')
    expect(tabLocked).toBeDisabled()
    expect(screen.getByRole('tabpanel', { name: 'One' })).toHaveTextContent('Panel one')

    await user.click(tabTwo)
    expect(tabTwo).toHaveAttribute('aria-selected', 'true')
    expect(tabOne).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tabpanel', { name: 'Two' })).toHaveTextContent('Panel two')
  })

  it('supports Arrow, Home and End keys and skips disabled tabs', async () => {
    const user = userEvent.setup()
    render(<Tabs items={items} ariaLabel="Sections" defaultValue="one" />)

    const tabOne = screen.getByRole('tab', { name: 'One' })
    const tabTwo = screen.getByRole('tab', { name: 'Two' })
    const tabThree = screen.getByRole('tab', { name: 'Three' })

    tabOne.focus()
    await user.keyboard('{ArrowRight}')
    expect(tabTwo).toHaveFocus()
    expect(tabTwo).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{ArrowRight}')
    expect(tabThree).toHaveFocus()
    expect(tabThree).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel', { name: 'Three' })).toHaveTextContent('Panel three')

    await user.keyboard('{ArrowRight}')
    expect(tabOne).toHaveFocus()

    await user.keyboard('{End}')
    expect(tabThree).toHaveFocus()

    await user.keyboard('{Home}')
    expect(tabOne).toHaveFocus()
  })
})
