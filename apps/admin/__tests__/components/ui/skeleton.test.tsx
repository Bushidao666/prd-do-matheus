import { describe, it, expect } from 'vitest'
import { render } from '@/src/test-utils'
import { Skeleton } from '@/components/ui/skeleton'

describe('Skeleton', () => {
  it('renders correctly', () => {
    const { container } = render(<Skeleton data-testid="skeleton" />)
    const skeleton = container.querySelector('[data-testid="skeleton"]')
    expect(skeleton).toBeInTheDocument()
  })

  it('has animate-pulse class', () => {
    const { container } = render(<Skeleton data-testid="skeleton" />)
    const skeleton = container.querySelector('[data-testid="skeleton"]')
    expect(skeleton).toHaveClass('animate-pulse')
  })

  it('applies custom className', () => {
    const { container } = render(<Skeleton className="custom-class" data-testid="skeleton" />)
    const skeleton = container.querySelector('[data-testid="skeleton"]')
    expect(skeleton).toHaveClass('custom-class')
  })

  it('renders multiple skeletons', () => {
    const { container } = render(
      <div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    )
    const skeletons = container.querySelectorAll('.animate-pulse')
    expect(skeletons).toHaveLength(3)
  })
})
