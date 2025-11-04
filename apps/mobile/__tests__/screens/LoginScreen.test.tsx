import React from 'react';
import { render, fireEvent, waitFor } from '../../test-utils';
import LoginScreen from '@/app/(auth)/login';
import { mockAuthContext } from '../../test-utils/mocks';

// Mock AuthContext
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuthContext,
}));

// Mock API client
jest.mock('@/api/client', () => ({
  handleApiError: (error: any) => 'Erro ao fazer login',
}));

describe('LoginScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders login form correctly', () => {
    const { getByText, getByPlaceholderText } = render(<LoginScreen />);

    expect(getByText('Fidelidade Sustentável')).toBeTruthy();
    expect(getByText('Bem-vindo de volta!')).toBeTruthy();
    expect(getByPlaceholderText('seu@email.com')).toBeTruthy();
    expect(getByPlaceholderText('••••••••')).toBeTruthy();
    expect(getByText('Entrar')).toBeTruthy();
  });

  it('displays email and password labels', () => {
    const { getByText } = render(<LoginScreen />);
    expect(getByText('Email')).toBeTruthy();
    expect(getByText('Senha')).toBeTruthy();
  });

  it('shows register link', () => {
    const { getByText } = render(<LoginScreen />);
    expect(getByText('Não tem uma conta?')).toBeTruthy();
    expect(getByText('Cadastre-se')).toBeTruthy();
  });

  it('handles email input changes', () => {
    const { getByPlaceholderText } = render(<LoginScreen />);
    const emailInput = getByPlaceholderText('seu@email.com');

    fireEvent.changeText(emailInput, 'test@example.com');
    expect(emailInput.props.value).toBe('test@example.com');
  });

  it('handles password input changes', () => {
    const { getByPlaceholderText } = render(<LoginScreen />);
    const passwordInput = getByPlaceholderText('••••••••');

    fireEvent.changeText(passwordInput, 'password123');
    expect(passwordInput.props.value).toBe('password123');
  });

  it('calls login function when form is submitted', async () => {
    const { getByPlaceholderText, getByText } = render(<LoginScreen />);

    const emailInput = getByPlaceholderText('seu@email.com');
    const passwordInput = getByPlaceholderText('••••••••');
    const submitButton = getByText('Entrar');

    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    fireEvent.press(submitButton);

    await waitFor(() => {
      expect(mockAuthContext.login).toHaveBeenCalledWith('test@example.com', 'password123');
    });
  });
});
