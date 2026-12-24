import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Skeleton } from './Skeleton'

describe('Skeleton', () => {
  it('renders multiple hidden text lines', () => {
    const { container } = render(<Skeleton variant="text" lines={3} />)

    const wrapper = container.firstElementChild
    expect(wrapper).toHaveAttribute('aria-hidden', 'true')
    expect(wrapper?.children).toHaveLength(3)
  })

  it('applies custom sizes for rectangular and circular shapes', () => {
    const { container } = render(
      <>
        <Skeleton variant="rect" width={120} height="4rem" />
        <Skeleton variant="circle" />
      </>,
    )

    const rect = container.children[0]
    const circle = container.children[1]
    expect(rect).toHaveStyle({ width: '120px', height: '4rem' })
    expect(rect).toHaveAttribute('aria-hidden', 'true')
    expect(circle).toHaveAttribute('aria-hidden', 'true')
  })
})
