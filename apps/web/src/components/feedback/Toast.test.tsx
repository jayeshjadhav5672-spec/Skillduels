import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from './ToastProvider'
import { useToast } from './useToast'

function ToastHarness() {
  const { toast } = useToast()
  return (
    <>
      <button
        type="button"
        onClick={() =>
          toast({
            title: 'Answer locked',
            description: 'Your answer was accepted by the server.',
            tone: 'success',
          })
        }
      >
        Add success toast
      </button>
      <button
        type="button"
        onClick={() =>
          toast({
            title: 'Connection lost',
            description: 'Reconnect to resync the snapshot.',
            tone: 'danger',
            duration: 0,
          })
        }
      >
        Add danger toast
      </button>
    </>
  )
}

function renderHarness() {
  return render(
    <ToastProvider>
      <ToastHarness />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.useRealTimers()
})

describe('Toast', () => {
  it('shows a notification and allows manual dismissal', async () => {
    const user = userEvent.setup()
    renderHarness()

    await user.click(screen.getByRole('button', { name: 'Add success toast' }))

    const toast = screen.getByRole('status')
    expect(toast).toHaveTextContent('Answer locked')
    expect(toast).toHaveTextContent('Your answer was accepted by the server.')

    await user.click(screen.getByRole('button', { name: 'Dismiss Answer locked' }))
    expect(screen.queryByText('Answer locked')).not.toBeInTheDocument()
  })

  it('uses assertive alerts for danger toasts and keeps duration-0 toasts open', () => {
    vi.useFakeTimers()
    renderHarness()

    fireEvent.click(screen.getByRole('button', { name: 'Add danger toast' }))

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Connection lost')

    act(() => {
      vi.advanceTimersByTime(10000)
    })
    expect(screen.getByText('Connection lost')).toBeInTheDocument()
  })

  it('auto-dismisses notifications after their duration', () => {
    vi.useFakeTimers()
    renderHarness()

    fireEvent.click(screen.getByRole('button', { name: 'Add success toast' }))
    expect(screen.getByText('Answer locked')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(4999)
    })
    expect(screen.getByText('Answer locked')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByText('Answer locked')).not.toBeInTheDocument()
  })
})
