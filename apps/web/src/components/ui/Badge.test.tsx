import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Badge } from './Badge'

describe('Badge', () => {
  it('renders text with an optional decorative dot', () => {
    const { container, rerender } = render(<Badge tone="accent">Match live</Badge>)

    expect(screen.getByText('Match live')).toBeInTheDocument()
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull()

    rerender(
      <Badge tone="secondary" size="md" dot>
        Foundation preview
      </Badge>,
    )
    expect(screen.getByText('Foundation preview')).toBeInTheDocument()
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull()
  })
})
