import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Card, CardHeader } from './Card'
import { Badge } from './Badge'

describe('Card', () => {
  it('renders a titled card header with eyebrow, description and action', () => {
    render(
      <Card variant="raised" padding="lg">
        <CardHeader
          eyebrow="Design tokens"
          title="Color system"
          description="Semantic roles for every surface."
          action={<Badge tone="primary">Core</Badge>}
        />
        <p>Card body</p>
      </Card>,
    )

    expect(screen.getByRole('heading', { level: 3, name: 'Color system' })).toBeInTheDocument()
    expect(screen.getByText('Design tokens')).toBeInTheDocument()
    expect(screen.getByText('Semantic roles for every surface.')).toBeInTheDocument()
    expect(screen.getByText('Core')).toBeInTheDocument()
    expect(screen.getByText('Card body')).toBeInTheDocument()
  })

  it('supports a custom heading level', () => {
    render(
      <Card>
        <CardHeader title="Section title" titleAs="h2" />
      </Card>,
    )

    expect(screen.getByRole('heading', { level: 2, name: 'Section title' })).toBeInTheDocument()
  })
})
