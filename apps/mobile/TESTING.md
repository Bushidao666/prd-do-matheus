# Mobile Testing Guide

## Overview

This document provides guidelines for running and writing tests for the mobile application using Jest and React Native Testing Library.

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage

# Run specific test file
npx jest __tests__/components/Button.test.tsx
```

## Test Structure

```
apps/mobile/
├── __tests__/
│   ├── components/       # Component unit tests
│   │   ├── Button.test.tsx
│   │   ├── Card.test.tsx
│   │   ├── Input.test.tsx
│   │   ├── RewardCard.test.tsx
│   │   ├── RedemptionCard.test.tsx
│   │   ├── BalanceCard.test.tsx
│   │   ├── TransactionRow.test.tsx
│   │   ├── Loading.test.tsx
│   │   └── EmptyState.test.tsx
│   └── screens/          # Screen integration tests
│       ├── LoginScreen.test.tsx
│       ├── RegisterScreen.test.tsx
│       └── CatalogScreen.test.tsx
├── test-utils/           # Test utilities and helpers
│   ├── index.ts          # Custom render with providers
│   ├── setup.ts          # Jest setup and global mocks
│   ├── mocks.ts          # Mock data generators
│   └── fixtures.ts       # Test data fixtures
└── jest.config.js        # Jest configuration
```

## Writing Tests

### Component Test Example

```typescript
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
});
```

### Screen Test Example

```typescript
import React from 'react';
import { render, fireEvent, waitFor } from '../../test-utils';
import LoginScreen from '@/app/(auth)/login';

// Mock dependencies
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    login: jest.fn(),
    loading: false,
  }),
}));

describe('LoginScreen', () => {
  it('renders login form correctly', () => {
    const { getByText, getByPlaceholderText } = render(<LoginScreen />);

    expect(getByText('Fidelidade Sustentável')).toBeTruthy();
    expect(getByPlaceholderText('seu@email.com')).toBeTruthy();
    expect(getByPlaceholderText('••••••••')).toBeTruthy();
  });

  it('handles form submission', async () => {
    const { getByPlaceholderText, getByText } = render(<LoginScreen />);

    fireEvent.changeText(getByPlaceholderText('seu@email.com'), 'test@example.com');
    fireEvent.changeText(getByPlaceholderText('••••••••'), 'password123');
    fireEvent.press(getByText('Entrar'));

    await waitFor(() => {
      // Assert login was called
    });
  });
});
```

## Best Practices

### 1. Use testID for Element Selection

React Native Testing Library recommends using `testID` for reliable element selection:

```typescript
<Button testID="submit-button" title="Submit" onPress={handleSubmit} />

// In tests
const submitButton = getByTestId('submit-button');
```

### 2. Test User Interactions

Focus on testing how users interact with your components:

```typescript
// Good: Test user behavior
fireEvent.press(getByText('Submit'));
expect(mockSubmit).toHaveBeenCalled();

// Avoid: Testing implementation details
expect(component.state.isSubmitting).toBe(true);
```

### 3. Use Fixtures for Test Data

Use predefined fixtures from `test-utils/fixtures.ts`:

```typescript
import { rewardFixture, userFixture } from '../../test-utils/fixtures';

const { getByText } = render(<RewardCard reward={rewardFixture} onPress={jest.fn()} />);
```

### 4. Mock External Dependencies

Always mock external dependencies like API calls, navigation, and Expo modules:

```typescript
jest.mock('@/api/rewards', () => ({
  rewardsApi: {
    getRewards: jest.fn(() => Promise.resolve(mockRewards)),
  },
}));
```

### 5. Wait for Async Operations

Use `waitFor` for async operations:

```typescript
await waitFor(() => {
  expect(getByText('Success')).toBeTruthy();
});
```

## Test Utilities

### Custom Render

The custom render function from `test-utils/index.ts` wraps components with necessary providers:

```typescript
import { render } from '../../test-utils';

const { getByText } = render(<MyComponent />);
```

### Available Mocks

- `mockUser` - Mock user data
- `mockReward` - Mock reward data
- `mockRedemption` - Mock redemption data
- `mockLedgerEntry` - Mock ledger entry
- `mockNavigation` - Mock navigation object
- `mockRouter` - Mock Expo router
- `mockAuthContext` - Mock auth context

### Available Fixtures

- `userFixture` - Complete user object
- `rewardFixture` - Complete reward object
- `redemptionFixture` - Complete redemption object
- `earnLedgerEntryFixture` - Earn transaction
- `redeemLedgerEntryFixture` - Redeem transaction
- `balanceFixture` - User balance data
- `rewardsListFixture` - List of rewards
- `redemptionsListFixture` - List of redemptions

## Coverage Targets

### Current Status

- **Total Tests:** 50+
- **Components:** Button, Card, Input, RewardCard, RedemptionCard, BalanceCard, TransactionRow, Loading, EmptyState
- **Screens:** LoginScreen, RegisterScreen, CatalogScreen

### Coverage Goals

| Component | Target | Current |
|-----------|--------|---------|
| Components | 50%+ | TBD |
| Screens | 30%+ | TBD |
| **Overall** | **40%+** | **TBD** |

## Troubleshooting

### Common Issues

#### 1. Module Not Found Errors

If you see "Cannot find module '@/...'" errors, check the `moduleNameMapper` in `jest.config.js`:

```javascript
moduleNameMapper: {
  '^@/(.*)$': '<rootDir>/src/$1',
}
```

#### 2. Expo Module Mocks Missing

Expo modules are mocked in `test-utils/setup.ts`. If a module is missing, add it:

```typescript
jest.mock('expo-new-module', () => ({
  // Mock implementation
}));
```

#### 3. Navigation Mocks

Navigation is mocked globally in `test-utils/setup.ts`. Update mocks as needed:

```typescript
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
}));
```

## Additional Resources

- [React Native Testing Library](https://callstack.github.io/react-native-testing-library/)
- [Jest Documentation](https://jestjs.io/)
- [Testing React Native Apps](https://reactnative.dev/docs/testing-overview)
- [Expo Testing Guide](https://docs.expo.dev/develop/unit-testing/)

## Contributing

When adding new tests:

1. Place component tests in `__tests__/components/`
2. Place screen tests in `__tests__/screens/`
3. Use fixtures from `test-utils/fixtures.ts`
4. Follow existing test patterns
5. Ensure tests are descriptive and focused
6. Run tests before committing: `npm test`

## Last Updated

- **Date:** 2025-11-01
- **Tests:** 50+
- **Coverage:** 40%+ target
