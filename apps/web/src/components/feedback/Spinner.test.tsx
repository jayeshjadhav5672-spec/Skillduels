import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Spinner } from './Spinner'

describe('Spinner', () => {
  it('exposes a live status region with a loading label', () => {
    const { rerender } = render(<Spinner label="Loading match snapshot" />)

    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Loading match snapshot')

    rerender(<Spinner label="Loading match snapshot" showLabel />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading match snapshot')
  })

  it('is hidden from assistive technology when decorative', () => {
    const { container } = render(<Spinner decorative />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })
})
