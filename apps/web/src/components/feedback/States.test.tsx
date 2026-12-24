import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'

describe('EmptyState', () => {
  it('renders an inviting empty state with an action', () => {
    render(
      <EmptyState
        icon="trophy"
        title="No duels played yet"
        description="Play your first duel to see results here."
        action={<button type="button">Find a category</button>}
      />,
    )

    expect(
      screen.getByRole('heading', { level: 3, name: 'No duels played yet' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Play your first duel to see results here.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Find a category' })).toBeInTheDocument()
  })
})

describe('ErrorState', () => {
  it('announces errors and wires retry and reference details', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <ErrorState
        title="Could not load the snapshot"
        description="Try reconnecting to the match."
        referenceId="ERR-42"
        onRetry={onRetry}
      />,
    )

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Could not load the snapshot')
    expect(alert).toHaveTextContent('Reference: ERR-42')

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
