import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { DuelPreview } from './DuelPreview'

function renderPreview() {
  return render(
    <MemoryRouter>
      <DuelPreview />
    </MemoryRouter>,
  )
}

describe('DuelPreview', () => {
  it('assembles the static duel with scores, timer, question and answer options', () => {
    renderPreview()

    expect(screen.getByText('Preview data')).toBeInTheDocument()
    expect(
      screen.getByRole('article', { name: 'Maya Chen, 240 points, leading' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Arjun Patel, 180 points' })).toBeInTheDocument()
    expect(
      screen.getByRole('timer', { name: 'Time left: 18 seconds remaining' }),
    ).toBeInTheDocument()

    const prompt = 'Which particle carries a negative charge in an atom?'
    expect(screen.getByRole('heading', { level: 2, name: prompt })).toBeInTheDocument()

    const options = screen.getByRole('group', { name: prompt })
    expect(within(options).getAllByRole('button')).toHaveLength(4)
    expect(within(options).getByRole('button', { name: 'Electron Selected' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('lets the presenter inspect official result variants without scoring logic', async () => {
    const user = userEvent.setup()
    renderPreview()

    expect(
      screen.getByRole('heading', { level: 2, name: 'You took the duel.' }),
    ).toBeInTheDocument()
    expect(screen.getByText('120 XP earned')).toBeInTheDocument()
    expect(screen.getAllByText('Winner')).toHaveLength(1)

    await user.click(screen.getByRole('tab', { name: 'Defeat' }))
    expect(
      screen.getByRole('heading', { level: 2, name: 'Your opponent edged this one.' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Winner')).toHaveLength(1)

    await user.click(screen.getByRole('tab', { name: 'Draw' }))
    expect(
      screen.getByRole('heading', { level: 2, name: 'Dead even on the board.' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Winner')).not.toBeInTheDocument()
  })
})
