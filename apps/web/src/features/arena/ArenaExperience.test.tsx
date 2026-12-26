import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { renderTestApp } from '@/test/renderTestApp'
import { HeroDuel } from './HeroDuel'
import { PracticeArena } from './PracticeArena'

function renderHero() {
  return render(
    <MemoryRouter>
      <HeroDuel />
    </MemoryRouter>,
  )
}

function renderArena(initialEntry = '/play') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <PracticeArena />
    </MemoryRouter>,
  )
}

describe('HeroDuel', () => {
  it('lets visitors answer the preview question and update the duel score', async () => {
    const user = userEvent.setup()
    renderHero()

    expect(screen.getByRole('group', { name: 'You, 140 points' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Nova, 180 points, leading' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '201 Created' }))

    expect(screen.getByRole('group', { name: 'You, 265 points, leading' })).toBeInTheDocument()
    expect(screen.getByText('Crown move — 201 Created.')).toBeInTheDocument()
    expect(screen.getByText(/\+125 points and the lead/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /201 Created/ })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Reset' }))

    expect(screen.getByRole('group', { name: 'You, 140 points' })).toBeInTheDocument()
    expect(screen.queryByText('Crown move — 201 Created.')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '201 Created' })).toBeEnabled()
  })

  it('reveals the correct answer and keeps Nova ahead after a wrong pick', async () => {
    const user = userEvent.setup()
    renderHero()

    await user.click(screen.getByRole('button', { name: '200 OK' }))

    expect(screen.getByText('Not quite — the answer is 201 Created.')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'You, 140 points' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Nova, 180 points, leading' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /201 Created/ })).toHaveTextContent('Correct')
    expect(screen.getByRole('button', { name: /200 OK/ })).toHaveTextContent('Incorrect')
  })
})

describe('PracticeArena', () => {
  it('shows the lobby, supports category selection, and starts a timed duel', async () => {
    const user = userEvent.setup()
    renderArena()

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Pick your battlefield. Face Nova. Five rapid rounds.',
      }),
    ).toBeInTheDocument()
    const webButton = screen.getByRole('button', { name: /Web & Code/ })
    const scienceButton = screen.getByRole('button', { name: /Science/ })
    expect(webButton).toHaveAttribute('aria-pressed', 'true')
    expect(scienceButton).toHaveAttribute('aria-pressed', 'false')

    await user.click(scienceButton)
    expect(scienceButton).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: /Start practice duel/ }))

    expect(screen.getByRole('region', { name: 'Practice duel' })).toBeInTheDocument()
    const prompt = screen.getByRole('heading', {
      level: 2,
      name: 'Which particle carries a negative charge in an atom?',
    })
    expect(prompt).toBeInTheDocument()
    expect(prompt).toHaveFocus()
    expect(
      screen.getByRole('timer', { name: 'Time left: 20 seconds remaining' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Question 1 of 5')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'You, 0 points' })).toBeInTheDocument()
  })

  it('preselects the category from the query string and supports 1-4 keyboard lock-in', async () => {
    const user = userEvent.setup()
    renderArena('/play?category=history')

    expect(screen.getByRole('button', { name: /World History/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(screen.getByRole('button', { name: /Start practice duel/ }))

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Which civilization built the citadel of Machu Picchu?',
      }),
    ).toBeInTheDocument()

    // Option B (Inca) is the second answer in the practice bank.
    await user.keyboard('2')

    expect(screen.getByRole('group', { name: /You, \d+ points/ })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/Locked in — \+/)
    expect(screen.getByRole('button', { name: /Next question/ })).toHaveFocus()
  })

  it('resolves a wrong answer with the correct option, explanation and rival result', async () => {
    const user = userEvent.setup()
    renderArena()

    await user.click(screen.getByRole('button', { name: /Start practice duel/ }))
    await user.click(screen.getByRole('button', { name: '200 OK' }))

    const feedback = screen.getByRole('status')
    expect(feedback).toHaveTextContent('Not quite — round resolved')
    expect(feedback).toHaveTextContent('The correct answer was 201 Created.')
    expect(feedback).toHaveTextContent('Nova answered correctly')
    expect(screen.getByRole('button', { name: /201 Created/ })).toHaveTextContent('Correct')
    expect(screen.getByRole('button', { name: /200 OK/ })).toHaveTextContent('Incorrect')
    expect(screen.getByRole('group', { name: 'You, 0 points' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Next question/ })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: /Next question/ }))
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Which array method returns a new array containing only the items that pass a test?',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('timer', { name: 'Time left: 20 seconds remaining' }),
    ).toBeInTheDocument()
  })

  it('completes all five rounds, reviews answers and supports a rematch', async () => {
    const user = userEvent.setup()
    renderArena()

    await user.click(screen.getByRole('button', { name: /Start practice duel/ }))

    const correctAnswers = [
      '201 Created',
      'filter()',
      'Both value and type',
      'padding',
      'useSyncExternalStore',
    ]

    for (const [index, answer] of correctAnswers.entries()) {
      await user.click(screen.getByRole('button', { name: answer }))
      expect(screen.getByRole('status')).toHaveTextContent(/Locked in — \+/)
      const nextLabel = index === correctAnswers.length - 1 ? 'See duel result' : 'Next question'
      await user.click(screen.getByRole('button', { name: nextLabel }))
    }

    expect(
      await screen.findByRole('heading', { level: 2, name: 'You took the duel.' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Every lock-in, unpacked.' }),
    ).toBeInTheDocument()
    expect(screen.getByText('5/5 correct')).toBeInTheDocument()
    expect(screen.getByText('100% accuracy')).toBeInTheDocument()
    expect(screen.getByText(/Practice run complete/)).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(5)

    await user.click(screen.getByRole('button', { name: /Rematch Nova/ }))

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Which HTTP status code means a new resource was created?',
      }),
    ).toHaveFocus()
    expect(screen.getByRole('group', { name: 'You, 0 points' })).toBeInTheDocument()
    expect(screen.getByText('Question 1 of 5')).toBeInTheDocument()
  })

  it('runs out the local timer, locks the round as timed out and reveals the answer', () => {
    vi.useFakeTimers()
    try {
      renderArena()
      fireEvent.click(screen.getByRole('button', { name: /Start practice duel/ }))

      for (let second = 0; second < 20; second += 1) {
        act(() => {
          vi.advanceTimersByTime(1000)
        })
      }

      const feedback = screen.getByRole('status')
      expect(feedback).toHaveTextContent('Time’s up!')
      expect(feedback).toHaveTextContent('The correct answer was 201 Created.')
      expect(screen.getByRole('timer', { name: 'Time left: time is up' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /201 Created/ })).toHaveTextContent('Correct')
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('Arena ladder preview', () => {
  it('renders the game-style preview ladder with sample standings and practice CTA', async () => {
    renderTestApp({ initialEntries: ['/leaderboard'] })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Arena ladder' }),
    ).toBeInTheDocument()
    const alert = screen.getByRole('status')
    expect(alert).toHaveTextContent('Preview standings')
    expect(alert).toHaveTextContent('illustrative sample data')
    const topThree = screen.getByRole('list', { name: 'Top three preview standings' })
    expect(within(topThree).getByText('Nova')).toBeInTheDocument()
    expect(within(topThree).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('heading', { level: 2, name: 'Road to the top' })).toBeInTheDocument()
    expect(screen.getByText('Sample preview')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /Start a practice duel/ }).length).toBeGreaterThan(0)
  })
})
