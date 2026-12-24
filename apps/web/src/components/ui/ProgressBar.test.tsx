import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProgressBar } from './ProgressBar'

describe('ProgressBar', () => {
  it('exposes determinate values and a formatted visible label', () => {
    render(
      <ProgressBar
        label="Season ladder"
        value={1280}
        max={2000}
        showValue
        valueFormatter={(value, max) => `${value} / ${max} XP`}
      />,
    )

    const bar = screen.getByRole('progressbar', { name: 'Season ladder' })
    expect(bar).toHaveAttribute('aria-valuenow', '1280')
    expect(bar).toHaveAttribute('aria-valuemax', '2000')
    expect(bar).toHaveAttribute('aria-valuetext', '1280 / 2000 XP')
    expect(screen.getByText('1280 / 2000 XP')).toBeInTheDocument()
  })

  it('clamps values above the maximum', () => {
    render(<ProgressBar label="XP goal" value={150} max={100} showValue />)

    const bar = screen.getByRole('progressbar', { name: 'XP goal' })
    expect(bar).toHaveAttribute('aria-valuenow', '100')
    expect(bar).toHaveAttribute('aria-valuetext', '100%')
  })

  it('omits aria-valuenow when indeterminate', () => {
    render(<ProgressBar label="Syncing snapshot" />)

    const bar = screen.getByRole('progressbar', { name: 'Syncing snapshot' })
    expect(bar).not.toHaveAttribute('aria-valuenow')
  })
})
