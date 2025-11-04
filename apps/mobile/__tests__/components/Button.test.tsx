import React from 'react';
import { render, fireEvent } from '../../test-utils';
import { Button } from '@/components/Button';

describe('Button', () => {
  it('renders correctly with title', () => {
    const { getByText } = render(<Button title="Press me" onPress={() => {}} />);
    expect(getByText('Press me')).toBeTruthy();
  });

  it('handles onPress', () => {
    const handlePress = jest.fn();
    const { getByText } = render(<Button title="Press" onPress={handlePress} />);

    fireEvent.press(getByText('Press'));
    expect(handlePress).toHaveBeenCalledTimes(1);
  });

  it('respects disabled state', () => {
    const handlePress = jest.fn();
    const { getByText } = render(
      <Button title="Disabled" onPress={handlePress} disabled />
    );

    fireEvent.press(getByText('Disabled'));
    expect(handlePress).not.toHaveBeenCalled();
  });

  it('shows loading indicator when loading', () => {
    const { queryByText, UNSAFE_getByType } = render(
      <Button title="Loading" onPress={() => {}} loading />
    );

    // Title should not be visible when loading
    expect(queryByText('Loading')).toBeNull();

    // ActivityIndicator should be present
    const { ActivityIndicator } = require('react-native');
    expect(UNSAFE_getByType(ActivityIndicator)).toBeTruthy();
  });

  it('applies variant styles correctly', () => {
    const { getByText, rerender } = render(
      <Button title="Primary" onPress={() => {}} variant="primary" />
    );
    expect(getByText('Primary')).toBeTruthy();

    rerender(<Button title="Secondary" onPress={() => {}} variant="secondary" />);
    expect(getByText('Secondary')).toBeTruthy();

    rerender(<Button title="Outline" onPress={() => {}} variant="outline" />);
    expect(getByText('Outline')).toBeTruthy();

    rerender(<Button title="Danger" onPress={() => {}} variant="danger" />);
    expect(getByText('Danger')).toBeTruthy();
  });

  it('applies size styles correctly', () => {
    const { getByText, rerender } = render(
      <Button title="Small" onPress={() => {}} size="small" />
    );
    expect(getByText('Small')).toBeTruthy();

    rerender(<Button title="Medium" onPress={() => {}} size="medium" />);
    expect(getByText('Medium')).toBeTruthy();

    rerender(<Button title="Large" onPress={() => {}} size="large" />);
    expect(getByText('Large')).toBeTruthy();
  });
});
