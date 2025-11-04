import { describe, it, expect } from 'vitest'
import { render, screen } from '@/src/test-utils'
import { BalanceCard } from '@/components/shared/balance-card'

describe('BalanceCard', () => {
  it('renders with balance value', () => {
    render(<BalanceCard balance={1000} />)
    expect(screen.getByText('1.000')).toBeInTheDocument()
    expect(screen.getByText('pontos')).toBeInTheDocument()
  })

  it('renders title correctly', () => {
    render(<BalanceCard balance={500} />)
    expect(screen.getByText('Saldo Disponível')).toBeInTheDocument()
  })

  it('displays zero when balance is undefined', () => {
    render(<BalanceCard />)
    expect(screen.getByText('0')).toBeInTheDocument()
  })

  it('shows skeleton when loading', () => {
    const { container } = render(<BalanceCard isLoading />)
    const skeleton = container.querySelector('.animate-pulse')
    expect(skeleton).toBeInTheDocument()
  })

  it('formats large numbers correctly', () => {
    render(<BalanceCard balance={1234567} />)
    expect(screen.getByText('1.234.567')).toBeInTheDocument()
  })

  it('applies custom className', () => {
    const { container } = render(<BalanceCard balance={100} className="custom-class" />)
    const card = container.firstChild
    expect(card).toHaveClass('custom-class')
  })

  it('shows balance text even when zero', () => {
    render(<BalanceCard balance={0} />)
    expect(screen.getByText('0')).toBeInTheDocument()
    expect(screen.getByText('pontos')).toBeInTheDocument()
  })
})
