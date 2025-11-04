import { describe, it, expect } from 'vitest'
import { render, screen } from '@/src/test-utils'
import { Label } from '@/components/ui/label'

describe('Label', () => {
  it('renders correctly with text', () => {
    render(<Label>Label Text</Label>)
    expect(screen.getByText('Label Text')).toBeInTheDocument()
  })

  it('applies htmlFor attribute', () => {
    render(<Label htmlFor="input-id">Name</Label>)
    const label = screen.getByText('Name')
    expect(label).toHaveAttribute('for', 'input-id')
  })

  it('applies custom className', () => {
    render(<Label className="custom-class">Custom</Label>)
    expect(screen.getByText('Custom')).toHaveClass('custom-class')
  })

  it('renders children correctly', () => {
    render(
      <Label>
        First Name <span className="text-red-500">*</span>
      </Label>
    )
    expect(screen.getByText('First Name')).toBeInTheDocument()
    expect(screen.getByText('*')).toBeInTheDocument()
  })
})
