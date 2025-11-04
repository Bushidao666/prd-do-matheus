import React from 'react';
import { render } from '../../test-utils';
import { RedemptionCard } from '@/components/RedemptionCard';
import { redemptionFixture, approvedRedemptionFixture } from '../../test-utils/fixtures';

// Mock formatters
jest.mock('@/utils/formatters', () => ({
  formatPoints: (points: number) => points.toString(),
  formatDate: (date: string) => '01/01/2025',
  formatRedemptionStatus: (status: string) => status,
}));

describe('RedemptionCard', () => {
  it('renders reward name correctly', () => {
    const { getByText } = render(<RedemptionCard redemption={redemptionFixture} />);
    expect(getByText(redemptionFixture.reward.name)).toBeTruthy();
  });

  it('displays redemption status', () => {
    const { getByText } = render(<RedemptionCard redemption={redemptionFixture} />);
    expect(getByText(redemptionFixture.status)).toBeTruthy();
  });

  it('shows quantity and total points', () => {
    const { getByText } = render(<RedemptionCard redemption={redemptionFixture} />);
    expect(getByText('Quantidade:')).toBeTruthy();
    expect(getByText(redemptionFixture.quantity.toString())).toBeTruthy();
    expect(getByText('Total de pontos:')).toBeTruthy();
    expect(getByText(redemptionFixture.totalPoints.toString())).toBeTruthy();
  });

  it('displays date correctly', () => {
    const { getByText } = render(<RedemptionCard redemption={redemptionFixture} />);
    expect(getByText('Data:')).toBeTruthy();
    expect(getByText('01/01/2025')).toBeTruthy();
  });

  it('shows notes when available', () => {
    const redemptionWithNotes = {
      ...redemptionFixture,
      notes: 'Entrega urgente',
    };
    const { getByText } = render(<RedemptionCard redemption={redemptionWithNotes} />);
    expect(getByText('Observações:')).toBeTruthy();
    expect(getByText('Entrega urgente')).toBeTruthy();
  });

  it('does not show notes section when notes are null', () => {
    const { queryByText } = render(<RedemptionCard redemption={redemptionFixture} />);
    expect(queryByText('Observações:')).toBeNull();
  });
});
