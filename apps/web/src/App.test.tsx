import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the foundation status heading', () => {
    render(<App />)

    expect(screen.getByRole('heading', { level: 1, name: 'SkillDuels' })).toBeInTheDocument()
    expect(screen.getByText(/frontend toolchain is verified/i)).toBeInTheDocument()
  })
})
