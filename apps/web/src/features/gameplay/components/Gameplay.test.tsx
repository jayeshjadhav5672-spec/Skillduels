import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AnswerOption } from './AnswerOption'
import { ConnectionStatus } from './ConnectionStatus'
import { CountdownTimer } from './CountdownTimer'
import { MatchResultCard } from './MatchResultCard'
import { MatchStatusIndicator } from './MatchStatusIndicator'
import { OpponentStatus } from './OpponentStatus'
import { PlayerScoreCard } from './PlayerScoreCard'
import { QuestionCard } from './QuestionCard'

describe('PlayerScoreCard', () => {
  it('renders mirrored player identity, status, score and leading marker', () => {
    render(<PlayerScoreCard name="Maya Chen" score={1240} align="left" state="active" isLeader />)

    const card = screen.getByRole('article', { name: 'Maya Chen, 1,240 points, leading' })
    expect(within(card).getByText('Maya Chen')).toBeInTheDocument()
    expect(within(card).getByText('On the clock')).toBeInTheDocument()
    expect(within(card).getByText('Leading')).toBeInTheDocument()
    expect(within(card).getByText('1,240')).toBeInTheDocument()
    expect(within(card).getByText('pts')).toBeInTheDocument()
  })

  it('shows disconnected state', () => {
    render(<PlayerScoreCard name="Arjun Patel" score={180} align="right" state="disconnected" />)

    expect(screen.getByRole('article', { name: 'Arjun Patel, 180 points' })).toHaveTextContent(
      'Disconnected',
    )
  })
})

describe('OpponentStatus', () => {
  it('announces the opponent phase in text', () => {
    const { rerender } = render(<OpponentStatus name="Arjun Patel" status="answered" />)

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Arjun Patel')
    expect(status).toHaveTextContent('Answer locked')

    rerender(<OpponentStatus name="Arjun Patel" status="reconnecting" />)
    expect(screen.getByRole('status')).toHaveTextContent('Reconnecting…')
  })
})

describe('CountdownTimer', () => {
  it('renders calm, warning, urgent and expired states from props', () => {
    const { rerender } = render(<CountdownTimer secondsRemaining={24} totalSeconds={30} />)

    let timer = screen.getByRole('timer', { name: 'Time left: 24 seconds remaining' })
    expect(timer).toHaveAttribute('data-urgency', 'calm')
    expect(timer).toHaveTextContent('Time left')

    rerender(<CountdownTimer secondsRemaining={12} totalSeconds={30} />)
    timer = screen.getByRole('timer', { name: 'Time left: 12 seconds remaining' })
    expect(timer).toHaveAttribute('data-urgency', 'warning')

    rerender(<CountdownTimer secondsRemaining={4} totalSeconds={30} />)
    timer = screen.getByRole('timer', { name: 'Time left: 4 seconds remaining' })
    expect(timer).toHaveAttribute('data-urgency', 'urgent')

    rerender(<CountdownTimer secondsRemaining={0} totalSeconds={30} />)
    timer = screen.getByRole('timer', { name: 'Time left: time is up' })
    expect(timer).toHaveAttribute('data-urgency', 'expired')
    expect(timer).toHaveTextContent("Time's up")
  })
})

describe('AnswerOption', () => {
  it('supports selection states, feedback tags and keyboard activation', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()

    render(
      <>
        <AnswerOption label="A" text="Proton" onSelect={onSelect} />
        <AnswerOption label="B" text="Neutron" state="selected" onSelect={onSelect} />
        <AnswerOption label="C" text="Electron" state="correct" />
        <AnswerOption label="D" text="Photon" state="incorrect" />
        <AnswerOption label="E" text="Gluon" state="disabled" onSelect={onSelect} />
      </>,
    )

    const proton = screen.getByRole('button', { name: 'Proton' })
    const neutron = screen.getByRole('button', { name: 'Neutron Selected' })
    const electron = screen.getByRole('button', { name: 'Electron Correct' })
    const photon = screen.getByRole('button', { name: 'Photon Incorrect' })
    const gluon = screen.getByRole('button', { name: 'Gluon' })

    expect(proton).toHaveAttribute('aria-pressed', 'false')
    expect(neutron).toHaveAttribute('aria-pressed', 'true')
    expect(electron).toBeDisabled()
    expect(photon).toBeDisabled()
    expect(gluon).toBeDisabled()

    await user.click(proton)
    neutron.focus()
    await user.keyboard('{Enter}')

    expect(onSelect).toHaveBeenCalledTimes(2)
  })
})

describe('QuestionCard', () => {
  it('renders question metadata, prompt, timer, options group and footer', () => {
    render(
      <QuestionCard
        questionNumber={3}
        totalQuestions={5}
        category="Science · Chemistry"
        prompt="Which particle carries a negative charge in an atom?"
        timer={<span>Timer slot</span>}
        footer={<span>Footer note</span>}
      >
        <button type="button">Option one</button>
      </QuestionCard>,
    )

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Which particle carries a negative charge in an atom?',
      }),
    ).toBeInTheDocument()

    const counter = screen.getByText((_, element) => {
      return element?.tagName === 'P' && element.textContent === 'Question 3 of 5'
    })
    expect(counter).toBeInTheDocument()
    expect(screen.getByText('Science · Chemistry')).toBeInTheDocument()
    expect(screen.getByText('Timer slot')).toBeInTheDocument()
    expect(screen.getByText('Footer note')).toBeInTheDocument()

    const group = screen.getByRole('group', {
      name: 'Which particle carries a negative charge in an atom?',
    })
    expect(within(group).getByRole('button', { name: 'Option one' })).toBeInTheDocument()
  })
})

describe('MatchStatusIndicator and ConnectionStatus', () => {
  it('maps match phases to accessible text labels', () => {
    const { rerender } = render(<MatchStatusIndicator phase="waiting" />)
    expect(screen.getByRole('status')).toHaveTextContent('Waiting for opponent')

    rerender(<MatchStatusIndicator phase="live" />)
    expect(screen.getByRole('status')).toHaveTextContent('Match live')

    rerender(<MatchStatusIndicator phase="error" label="Connection interrupted" />)
    expect(screen.getByRole('status')).toHaveTextContent('Connection interrupted')
  })

  it('maps connection states to status text', () => {
    const { rerender } = render(<ConnectionStatus status="connected" />)
    expect(screen.getByRole('status')).toHaveTextContent('Connected')

    rerender(<ConnectionStatus status="reconnecting" />)
    expect(screen.getByRole('status')).toHaveTextContent('Reconnecting…')

    rerender(<ConnectionStatus status="offline" />)
    expect(screen.getByRole('status')).toHaveTextContent('Connection lost')
  })
})

describe('MatchResultCard', () => {
  it('renders a victory with official scores, one winner and optional XP', () => {
    render(
      <MatchResultCard
        outcome="win"
        category="Science · Chemistry"
        player={{ name: 'Maya Chen', score: 420 }}
        opponent={{ name: 'Arjun Patel', score: 350 }}
        xpEarned={120}
        actions={<button type="button">Continue</button>}
      />,
    )

    expect(screen.getByText('Victory')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'You took the duel.' }),
    ).toBeInTheDocument()
    expect(screen.getByText('120 XP earned')).toBeInTheDocument()
    expect(screen.getAllByText('Winner')).toHaveLength(1)
    expect(screen.getByText('Maya Chen')).toBeInTheDocument()
    expect(screen.getByText('420')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument()
  })

  it('renders defeat and draw outcomes without inventing a winner on a draw', () => {
    const { rerender } = render(
      <MatchResultCard
        outcome="loss"
        player={{ name: 'Maya Chen', score: 280 }}
        opponent={{ name: 'Arjun Patel', score: 410 }}
      />,
    )

    expect(screen.getByText('Defeat')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Your opponent edged this one.' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Winner')).toHaveLength(1)

    rerender(
      <MatchResultCard
        outcome="draw"
        player={{ name: 'Maya Chen', score: 360 }}
        opponent={{ name: 'Arjun Patel', score: 360 }}
      />,
    )

    expect(screen.getByText('Draw')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Dead even on the board.' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Winner')).not.toBeInTheDocument()
  })
})
