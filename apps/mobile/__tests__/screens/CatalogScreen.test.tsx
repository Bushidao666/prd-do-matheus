import React from 'react';
import { render, fireEvent, waitFor } from '../../test-utils';
import CatalogScreen from '@/app/(tabs)/catalog';
import { rewardsListFixture } from '../../test-utils/fixtures';

// Mock API
const mockGetRewards = jest.fn();
const mockSearchRewards = jest.fn();

jest.mock('@/api/rewards', () => ({
  rewardsApi: {
    getRewards: () => mockGetRewards(),
    searchRewards: (query: string) => mockSearchRewards(query),
  },
}));

jest.mock('@/api/client', () => ({
  handleApiError: (error: any) => 'Erro ao carregar recompensas',
}));

describe('CatalogScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetRewards.mockResolvedValue(rewardsListFixture);
    mockSearchRewards.mockResolvedValue(rewardsListFixture.data);
  });

  it('shows loading state initially', () => {
    const { UNSAFE_getByType } = render(<CatalogScreen />);
    const { ActivityIndicator } = require('react-native');
    expect(UNSAFE_getByType(ActivityIndicator)).toBeTruthy();
  });

  it('displays rewards list after loading', async () => {
    const { getByText } = render(<CatalogScreen />);

    await waitFor(() => {
      expect(mockGetRewards).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(getByText(rewardsListFixture.data[0].name)).toBeTruthy();
    });
  });

  it('renders search input', async () => {
    const { getByPlaceholderText } = render(<CatalogScreen />);

    await waitFor(() => {
      expect(getByPlaceholderText('Buscar recompensas...')).toBeTruthy();
    });
  });

  it('handles search input', async () => {
    const { getByPlaceholderText } = render(<CatalogScreen />);

    await waitFor(() => {
      const searchInput = getByPlaceholderText('Buscar recompensas...');
      fireEvent.changeText(searchInput, 'garrafa');
    });

    await waitFor(() => {
      expect(mockSearchRewards).toHaveBeenCalledWith('garrafa');
    });
  });

  it('shows empty state when no rewards found', async () => {
    mockGetRewards.mockResolvedValue({ ...rewardsListFixture, data: [] });

    const { getByText } = render(<CatalogScreen />);

    await waitFor(() => {
      expect(getByText('Nenhuma recompensa encontrada')).toBeTruthy();
    });
  });

  it('displays reward cards for each reward', async () => {
    const { getByText } = render(<CatalogScreen />);

    await waitFor(() => {
      rewardsListFixture.data.forEach((reward) => {
        expect(getByText(reward.name)).toBeTruthy();
      });
    });
  });
});
