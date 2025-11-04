import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@/src/test-utils'
import userEvent from '@testing-library/user-event'
import { Textarea } from '@/components/ui/textarea'

describe('Textarea', () => {
  it('renders correctly', () => {
    render(<Textarea placeholder="Enter text" />)
    expect(screen.getByPlaceholderText(/enter text/i)).toBeInTheDocument()
  })

  it('handles onChange event', async () => {
    const handleChange = vi.fn()
    const user = userEvent.setup()

    render(<Textarea onChange={handleChange} />)

    const textarea = screen.getByRole('textbox')
    await user.type(textarea, 'test')

    expect(handleChange).toHaveBeenCalled()
  })

  it('updates value on user input', async () => {
    const user = userEvent.setup()
    render(<Textarea data-testid="textarea" />)

    const textarea = screen.getByTestId('textarea') as HTMLTextAreaElement
    await user.type(textarea, 'Hello World')

    expect(textarea.value).toBe('Hello World')
  })

  it('respects disabled state', () => {
    render(<Textarea disabled />)
    const textarea = screen.getByRole('textbox')
    expect(textarea).toBeDisabled()
  })

  it('applies custom className', () => {
    render(<Textarea className="custom-class" data-testid="textarea" />)
    expect(screen.getByTestId('textarea')).toHaveClass('custom-class')
  })

  it('handles placeholder text', () => {
    render(<Textarea placeholder="Write something..." />)
    expect(screen.getByPlaceholderText('Write something...')).toBeInTheDocument()
  })

  it('forwards ref correctly', () => {
    const ref = vi.fn()
    render(<Textarea ref={ref} />)
    expect(ref).toHaveBeenCalled()
  })
})
