import { describe, it, expect } from 'vitest'
import { render, screen } from '@/src/test-utils'
import { TransactionRow } from '@/components/shared/transaction-row'
import { ledgerFixtures } from '@/src/test-utils/fixtures'

describe('TransactionRow', () => {
  it('renders EARN transaction correctly', () => {
    render(<TransactionRow entry={ledgerFixtures.earn} />)
    expect(screen.getByText('Manual points addition')).toBeInTheDocument()
    expect(screen.getByText('Ganho')).toBeInTheDocument()
    expect(screen.getByText('+100')).toBeInTheDocument()
  })

  it('renders REDEEM transaction correctly', () => {
    render(<TransactionRow entry={ledgerFixtures.redeem} />)
    expect(screen.getByText('Reward redemption')).toBeInTheDocument()
    expect(screen.getByText('Resgate')).toBeInTheDocument()
    expect(screen.getByText('-100')).toBeInTheDocument()
  })

  it('renders ADJUSTMENT transaction correctly', () => {
    render(<TransactionRow entry={ledgerFixtures.adjustment} />)
    expect(screen.getByText('Balance correction')).toBeInTheDocument()
    expect(screen.getByText('Ajuste')).toBeInTheDocument()
    expect(screen.getByText('-50')).toBeInTheDocument()
  })

  it('shows positive points in green', () => {
    const { container } = render(<TransactionRow entry={ledgerFixtures.earn} />)
    const pointsElement = screen.getByText('+100')
    expect(pointsElement).toHaveClass('text-green-600')
  })

  it('shows negative points in red', () => {
    const { container } = render(<TransactionRow entry={ledgerFixtures.redeem} />)
    const pointsElement = screen.getByText('-100')
    expect(pointsElement).toHaveClass('text-red-600')
  })

  it('displays formatted date', () => {
    render(<TransactionRow entry={ledgerFixtures.earn} />)
    // Date formatting is locale-specific, so just check it contains the pattern
    const dateElement = screen.getByText(/às/)
    expect(dateElement).toBeInTheDocument()
  })

  it('shows type badge', () => {
    render(<TransactionRow entry={ledgerFixtures.earn} />)
    expect(screen.getByText('Ganho')).toBeInTheDocument()
  })

  it('displays points label', () => {
    render(<TransactionRow entry={ledgerFixtures.earn} />)
    expect(screen.getByText('pontos')).toBeInTheDocument()
  })
})
