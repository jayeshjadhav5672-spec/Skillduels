import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Avatar } from './Avatar'

describe('Avatar', () => {
  it('generates initials, exposes the name and announces presence', () => {
    render(<Avatar name="Maya Chen" status="online" />)

    expect(screen.getByRole('img', { name: 'Maya Chen' })).toHaveTextContent('MC')
    expect(screen.getByText('Online')).toHaveClass('sr-only')
  })

  it('uses a supplied image with alt text', () => {
    render(<Avatar name="Arjun Patel" src="/avatars/arjun.png" alt="Arjun Patel portrait" />)

    const image = screen.getByRole('img', { name: 'Arjun Patel portrait' })
    expect(image.tagName).toBe('IMG')
    expect(image).toHaveAttribute('src', '/avatars/arjun.png')
  })

  it('falls back to initials if the image fails to load', () => {
    render(<Avatar name="Sam Rivera" src="/avatars/sam.png" />)

    fireEvent.error(screen.getByRole('img', { name: 'Sam Rivera' }))
    expect(screen.getByRole('img', { name: 'Sam Rivera' })).toHaveTextContent('SR')
  })
})
