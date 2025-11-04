import React from 'react';
import { render } from '../../test-utils';
import { TransactionRow } from '@/components/TransactionRow';
import { earnLedgerEntryFixture, redeemLedgerEntryFixture } from '../../test-utils/fixtures';

// Mock formatters
jest.mock('@/utils/formatters', () => ({
  formatPoints: (points: number) => points.toString(),
  formatDate: (date: string) => '01/01/2025',
  formatLedgerType: (type: string) => type,
}));

describe('TransactionRow', () => {
  it('renders earn transaction correctly', () => {
    const { getByText } = render(<TransactionRow transaction={earnLedgerEntryFixture} />);
    expect(getByText(earnLedgerEntryFixture.type)).toBeTruthy();
    expect(getByText(earnLedgerEntryFixture.description!)).toBeTruthy();
    expect(getByText('01/01/2025')).toBeTruthy();
  });

  it('renders redeem transaction correctly', () => {
    const { getByText } = render(<TransactionRow transaction={redeemLedgerEntryFixture} />);
    expect(getByText(redeemLedgerEntryFixture.type)).toBeTruthy();
    expect(getByText(redeemLedgerEntryFixture.description!)).toBeTruthy();
  });

  it('displays positive points with + sign', () => {
    const { getByText } = render(<TransactionRow transaction={earnLedgerEntryFixture} />);
    expect(getByText('+100')).toBeTruthy();
  });

  it('displays negative points correctly', () => {
    const { getByText } = render(<TransactionRow transaction={redeemLedgerEntryFixture} />);
    // Points are displayed as absolute value
    expect(getByText('500')).toBeTruthy();
  });

  it('shows fallback message when description is null', () => {
    const transactionWithoutDescription = {
      ...earnLedgerEntryFixture,
      description: null,
    };
    const { getByText } = render(<TransactionRow transaction={transactionWithoutDescription} />);
    expect(getByText('Sem descrição')).toBeTruthy();
  });
});
