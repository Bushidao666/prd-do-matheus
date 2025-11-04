import React from 'react';
import { render } from '../../test-utils';
import { Loading } from '@/components/Loading';

describe('Loading', () => {
  it('renders ActivityIndicator', () => {
    const { UNSAFE_getByType } = render(<Loading />);
    const { ActivityIndicator } = require('react-native');
    expect(UNSAFE_getByType(ActivityIndicator)).toBeTruthy();
  });

  it('renders with correct size and color props', () => {
    const { UNSAFE_getByType } = render(<Loading />);
    const { ActivityIndicator } = require('react-native');
    const indicator = UNSAFE_getByType(ActivityIndicator);
    expect(indicator.props.size).toBe('large');
    expect(indicator.props.color).toBe('#10b981');
  });
});
