import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PageContainer } from './PageContainer'

describe('PageContainer', () => {
  it('renders a page heading, eyebrow, description, actions and content', () => {
    render(
      <PageContainer
        eyebrow="Phase 1"
        title="Design system"
        description="Shared foundations for every SkillDuels screen."
        actions={<button type="button">Primary action</button>}
      >
        <p>Page content</p>
      </PageContainer>,
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Design system' })).toBeInTheDocument()
    expect(screen.getByText('Phase 1')).toBeInTheDocument()
    expect(screen.getByText('Shared foundations for every SkillDuels screen.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Primary action' })).toBeInTheDocument()
    expect(screen.getByText('Page content')).toBeInTheDocument()
  })
})
