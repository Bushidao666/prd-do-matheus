import React from 'react';
import { render } from '../../test-utils';
import { BalanceCard } from '@/components/BalanceCard';

// Mock formatPoints
jest.mock('@/utils/formatters', () => ({
  formatPoints: (points: number) => points.toLocaleString('pt-BR'),
}));

describe('BalanceCard', () => {
  it('displays balance correctly', () => {
    const { getByText } = render(<BalanceCard balance={1000} />);
    expect(getByText('Saldo Disponível')).toBeTruthy();
    expect(getByText('1.000')).toBeTruthy();
    expect(getByText('pontos')).toBeTruthy();
  });

  it('shows loading state', () => {
    const { getByText, queryByText } = render(<BalanceCard balance={1000} loading />);
    expect(getByText('---')).toBeTruthy();
    expect(queryByText('1.000')).toBeNull();
    expect(queryByText('pontos')).toBeNull();
  });

  it('displays zero balance', () => {
    const { getByText } = render(<BalanceCard balance={0} />);
    expect(getByText('0')).toBeTruthy();
  });

  it('displays large balance correctly', () => {
    const { getByText } = render(<BalanceCard balance={999999} />);
    expect(getByText('999.999')).toBeTruthy();
  });
});
