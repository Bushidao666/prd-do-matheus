import React from 'react';
import { render, fireEvent } from '../../test-utils';
import { RewardCard } from '@/components/RewardCard';
import { rewardFixture, outOfStockRewardFixture } from '../../test-utils/fixtures';

describe('RewardCard', () => {
  it('renders reward name correctly', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <RewardCard reward={rewardFixture} onPress={onPress} />
    );
    expect(getByText(rewardFixture.name)).toBeTruthy();
  });

  it('displays reward points cost', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <RewardCard reward={rewardFixture} onPress={onPress} />
    );
    expect(getByText('500')).toBeTruthy();
    expect(getByText('pontos')).toBeTruthy();
  });

  it('shows partner name when available', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <RewardCard reward={rewardFixture} onPress={onPress} />
    );
    expect(getByText(rewardFixture.partner.name)).toBeTruthy();
  });

  it('displays stock information', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <RewardCard reward={rewardFixture} onPress={onPress} />
    );
    expect(getByText('10 disponíveis')).toBeTruthy();
  });

  it('shows out of stock message when stock is 0', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <RewardCard reward={outOfStockRewardFixture} onPress={onPress} />
    );
    expect(getByText('Esgotado')).toBeTruthy();
  });

  it('calls onPress when card is pressed', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <RewardCard reward={rewardFixture} onPress={onPress} />
    );

    fireEvent.press(getByText(rewardFixture.name));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('displays placeholder when no image URL', () => {
    const rewardWithoutImage = { ...rewardFixture, imageUrl: undefined };
    const onPress = jest.fn();
    const { getByText } = render(
      <RewardCard reward={rewardWithoutImage} onPress={onPress} />
    );
    expect(getByText('Sem imagem')).toBeTruthy();
  });
});
