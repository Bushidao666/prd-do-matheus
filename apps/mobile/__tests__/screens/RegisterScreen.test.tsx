import React from 'react';
import { render, fireEvent, waitFor } from '../../test-utils';
import RegisterScreen from '@/app/(auth)/register';
import { mockAuthContext } from '../../test-utils/mocks';

// Mock AuthContext
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuthContext,
}));

// Mock API client and formatters
jest.mock('@/api/client', () => ({
  handleApiError: (error: any) => 'Erro ao cadastrar',
}));

jest.mock('@/utils/formatters', () => ({
  cleanNumericString: (str: string) => str.replace(/\D/g, ''),
}));

describe('RegisterScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders registration form correctly', () => {
    const { getByText, getByPlaceholderText } = render(<RegisterScreen />);

    expect(getByText('Criar Conta')).toBeTruthy();
    expect(getByText('Comece a acumular pontos sustentáveis!')).toBeTruthy();
    expect(getByPlaceholderText('João da Silva')).toBeTruthy();
    expect(getByPlaceholderText('000.000.000-00')).toBeTruthy();
    expect(getByPlaceholderText('seu@email.com')).toBeTruthy();
    expect(getByText('Cadastrar')).toBeTruthy();
  });

  it('displays all form labels', () => {
    const { getByText } = render(<RegisterScreen />);
    expect(getByText('Nome Completo')).toBeTruthy();
    expect(getByText('CPF')).toBeTruthy();
    expect(getByText('Email')).toBeTruthy();
    expect(getByText('Telefone (opcional)')).toBeTruthy();
    expect(getByText('Senha')).toBeTruthy();
    expect(getByText('Confirmar Senha')).toBeTruthy();
    expect(getByText('Endereço (opcional)')).toBeTruthy();
  });

  it('shows login link', () => {
    const { getByText } = render(<RegisterScreen />);
    expect(getByText('Já tem uma conta?')).toBeTruthy();
    expect(getByText('Faça login')).toBeTruthy();
  });

  it('handles form input changes', () => {
    const { getByPlaceholderText } = render(<RegisterScreen />);

    const nameInput = getByPlaceholderText('João da Silva');
    const emailInput = getByPlaceholderText('seu@email.com');

    fireEvent.changeText(nameInput, 'Test User');
    fireEvent.changeText(emailInput, 'test@example.com');

    expect(nameInput.props.value).toBe('Test User');
    expect(emailInput.props.value).toBe('test@example.com');
  });

  it('calls register function when form is submitted with valid data', async () => {
    const { getByPlaceholderText, getAllByPlaceholderText, getByText } = render(<RegisterScreen />);

    const nameInput = getByPlaceholderText('João da Silva');
    const cpfInput = getByPlaceholderText('000.000.000-00');
    const emailInput = getByPlaceholderText('seu@email.com');
    const passwordInputs = getAllByPlaceholderText('••••••••');
    const submitButton = getByText('Cadastrar');

    fireEvent.changeText(nameInput, 'Test User');
    fireEvent.changeText(cpfInput, '12345678900');
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInputs[0], 'password123');
    fireEvent.changeText(passwordInputs[1], 'password123');
    fireEvent.press(submitButton);

    await waitFor(() => {
      expect(mockAuthContext.register).toHaveBeenCalled();
    });
  });
});
