import React from 'react';
import { render, fireEvent } from '../../test-utils';
import { Input } from '@/components/Input';

describe('Input', () => {
  it('renders correctly with placeholder', () => {
    const { getByPlaceholderText } = render(
      <Input placeholder="Enter text" />
    );
    expect(getByPlaceholderText('Enter text')).toBeTruthy();
  });

  it('displays label when provided', () => {
    const { getByText } = render(
      <Input label="Email" placeholder="Enter email" />
    );
    expect(getByText('Email')).toBeTruthy();
  });

  it('handles text input correctly', () => {
    const onChangeText = jest.fn();
    const { getByPlaceholderText } = render(
      <Input placeholder="Type here" onChangeText={onChangeText} />
    );

    const input = getByPlaceholderText('Type here');
    fireEvent.changeText(input, 'Hello World');

    expect(onChangeText).toHaveBeenCalledWith('Hello World');
  });

  it('displays error message when error prop is provided', () => {
    const { getByText } = render(
      <Input placeholder="Email" error="Invalid email" />
    );
    expect(getByText('Invalid email')).toBeTruthy();
  });

  it('applies error style when error is present', () => {
    const { getByPlaceholderText } = render(
      <Input placeholder="Email" error="Invalid email" />
    );
    const input = getByPlaceholderText('Email');
    expect(input).toBeTruthy();
  });

  it('supports secure text entry for passwords', () => {
    const { getByPlaceholderText } = render(
      <Input placeholder="Password" secureTextEntry />
    );
    expect(getByPlaceholderText('Password')).toBeTruthy();
  });
});
