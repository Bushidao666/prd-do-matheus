import React from 'react';
import { render } from '../../test-utils';
import { EmptyState } from '@/components/EmptyState';

describe('EmptyState', () => {
  it('renders message correctly', () => {
    const { getByText } = render(<EmptyState message="Nenhum item encontrado" />);
    expect(getByText('Nenhum item encontrado')).toBeTruthy();
  });

  it('displays description when provided', () => {
    const { getByText } = render(
      <EmptyState
        message="Nenhum item"
        description="Adicione itens para vê-los aqui"
      />
    );
    expect(getByText('Nenhum item')).toBeTruthy();
    expect(getByText('Adicione itens para vê-los aqui')).toBeTruthy();
  });

  it('does not show description when not provided', () => {
    const { queryByText } = render(<EmptyState message="Vazio" />);
    expect(queryByText(/Adicione/)).toBeNull();
  });
});
