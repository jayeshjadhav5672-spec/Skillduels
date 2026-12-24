import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Input } from './Input'

describe('Input', () => {
  it('associates its visible label and connects hint text through aria-describedby', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <Input
        label="Display name"
        hint="Shown on leaderboards."
        onChange={onChange}
        placeholder="Maya Chen"
      />,
    )

    const input = screen.getByLabelText('Display name')
    expect(input).toHaveAccessibleDescription('Shown on leaderboards.')
    expect(input).not.toHaveAttribute('aria-invalid')
    await user.type(input, 'M')
    expect(onChange).toHaveBeenCalled()
  })

  it('announces an error and marks the field invalid with both hint and error described', () => {
    render(
      <Input
        label="Duel code"
        hint="Eight characters."
        error="That code has expired."
        defaultValue="CHEM-7X"
      />,
    )

    const input = screen.getByLabelText('Duel code')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Eight characters. That code has expired.')
    expect(screen.getByRole('alert')).toHaveTextContent('That code has expired.')
  })

  it('supports disabled and compact modes', () => {
    render(<Input label="Player ID" defaultValue="SD-001" disabled inputSize="sm" />)
    expect(screen.getByLabelText('Player ID')).toBeDisabled()
  })
})
