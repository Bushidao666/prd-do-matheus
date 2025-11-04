# Frontend Testing Guide

## Overview

This document provides guidance on testing the frontend admin application built with Next.js 14, React, TypeScript, and shadcn/ui components.

## Test Infrastructure

### Testing Stack
- **Test Runner**: Vitest 1.6.1
- **Testing Library**: React Testing Library 14.3.1
- **DOM Environment**: jsdom 23.2.0
- **User Interactions**: @testing-library/user-event 14.6.1
- **Coverage**: @vitest/coverage-v8 1.6.1

### Configuration

The test configuration is located in `vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-utils/setup.tsx'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['components/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}', 'lib/**/*.{ts,tsx}', 'hooks/**/*.{ts,tsx}'],
      exclude: ['**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}', '**/*.config.{ts,js}', '**/node_modules/**', '**/.next/**'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
})
```

## Running Tests

### Available Commands

```bash
# Run tests in watch mode (default)
npm test

# Run tests once
npm test -- --run

# Run tests with UI interface
npm run test:ui

# Run tests with coverage report
npm run test:coverage

# Run specific test file
npm test -- button.test.tsx

# Run tests matching a pattern
npm test -- --grep "Button"
```

## Writing Tests

### Test Structure

Tests are organized in the `__tests__` directory, mirroring the source code structure:

```
__tests__/
├── components/
│   ├── ui/
│   │   ├── button.test.tsx
│   │   ├── input.test.tsx
│   │   └── ...
│   └── shared/
│       ├── balance-card.test.tsx
│       └── ...
└── lib/
    └── utils.test.ts
```

### Component Test Example

```typescript
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@/src/test-utils'
import userEvent from '@testing-library/user-event'
import { Button } from '@/components/ui/button'

describe('Button', () => {
  it('renders correctly', () => {
    render(<Button>Click me</Button>)
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument()
  })

  it('handles onClick', async () => {
    const handleClick = vi.fn()
    const user = userEvent.setup()

    render(<Button onClick={handleClick}>Click</Button>)
    await user.click(screen.getByRole('button'))

    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('applies variant classes', () => {
    render(<Button variant="destructive">Delete</Button>)
    const button = screen.getByRole('button')
    expect(button).toHaveClass('bg-destructive')
  })
})
```

## Test Utilities

### Custom Render

Use the custom render function from `@/src/test-utils` which wraps components with necessary providers:

```typescript
import { render, screen } from '@/src/test-utils'

// Automatically includes QueryClientProvider and other providers
render(<MyComponent />)
```

### Mocks and Fixtures

#### Mocks (`src/test-utils/mocks.ts`)

Pre-configured mock objects for common scenarios:

```typescript
import { mockUser, mockPartner, mockReward } from '@/src/test-utils/mocks'

// Use in tests
render(<UserProfile user={mockUser} />)
```

#### Fixtures (`src/test-utils/fixtures.ts`)

Test data fixtures for different scenarios:

```typescript
import { userFixtures, rewardFixtures } from '@/src/test-utils/fixtures'

// Access different user types
const admin = userFixtures.admin
const member = userFixtures.member
const suspended = userFixtures.suspended
```

## Best Practices

### 1. Test User Behavior, Not Implementation

**Good:**
```typescript
it('allows user to submit form', async () => {
  const handleSubmit = vi.fn()
  render(<Form onSubmit={handleSubmit} />)

  await userEvent.type(screen.getByLabelText(/name/i), 'John')
  await userEvent.click(screen.getByRole('button', { name: /submit/i }))

  expect(handleSubmit).toHaveBeenCalled()
})
```

**Bad:**
```typescript
it('calls setState when input changes', () => {
  // Testing implementation details
})
```

### 2. Use Accessible Queries

Priority order for queries (from most to least preferred):

1. `getByRole` - Queries elements by ARIA role
2. `getByLabelText` - For form inputs
3. `getByPlaceholderText` - When label is not available
4. `getByText` - For non-interactive elements
5. `getByTestId` - Last resort

```typescript
// Preferred
screen.getByRole('button', { name: /submit/i })
screen.getByLabelText(/email/i)

// Avoid when possible
screen.getByTestId('submit-button')
```

### 3. Test Asynchronous Interactions

Always use `userEvent` for user interactions and await them:

```typescript
const user = userEvent.setup()

await user.type(input, 'text')
await user.click(button)
await user.selectOptions(select, 'option1')
```

### 4. Mock External Dependencies

Next.js router, API calls, and other external dependencies are mocked in `src/test-utils/setup.tsx`:

```typescript
// These are automatically mocked:
// - next/navigation (useRouter, usePathname, useSearchParams)
// - next/image
// - framer-motion
// - @radix-ui/react-portal
```

### 5. Use Data Test IDs Sparingly

Only use `data-testid` when semantic queries are not possible:

```typescript
// Good - uses semantic role
<button>Submit</button>
screen.getByRole('button', { name: /submit/i })

// Acceptable - complex selector needed
<div data-testid="custom-component">...</div>
screen.getByTestId('custom-component')
```

## Coverage Targets

### Current Status

- **Total Tests**: 92 passing
- **Coverage**: ~4% (as of initial setup)

### Sprint 2 Targets

- **Components**: 50%+ coverage
- **Pages**: 30%+ coverage
- **Overall**: 40%+ coverage
- **Tests**: 60+ test suites

### Sprint 3 Goals (Future)

- **Components**: 80%+ coverage
- **Pages**: 60%+ coverage
- **Overall**: 70%+ coverage

## Troubleshooting

### Common Issues

#### 1. TypeScript Errors in Tests

**Problem**: Import paths not resolving
**Solution**: Ensure `tsconfig.json` includes test files and paths are configured

#### 2. Tests Timing Out

**Problem**: Async operations not completing
**Solution**: Use `waitFor` or `findBy` queries for async elements

```typescript
const element = await screen.findByText('Loaded')
// or
await waitFor(() => expect(screen.getByText('Loaded')).toBeInTheDocument())
```

#### 3. Mocked Functions Not Working

**Problem**: Vitest mocks not resetting between tests
**Solution**: Mocks are automatically cleared in `afterEach` in setup file

#### 4. Next.js Router Errors

**Problem**: `useRouter` causing test failures
**Solution**: Router is mocked in setup.tsx, no action needed

## Resources

### Official Documentation

- [Vitest Docs](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/react)
- [Testing Library Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
- [Next.js Testing Guide](https://nextjs.org/docs/testing)

### Internal Resources

- Test utilities: `src/test-utils/`
- Example tests: `__tests__/components/ui/`
- Fixtures: `src/test-utils/fixtures.ts`

## Contributing

### Adding New Tests

1. Create test file in `__tests__/` matching source structure
2. Import component and test utilities
3. Write descriptive test cases
4. Run tests locally before committing
5. Ensure coverage doesn't decrease

### Test File Template

```typescript
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@/src/test-utils'
import userEvent from '@testing-library/user-event'
import { YourComponent } from '@/components/your-component'

describe('YourComponent', () => {
  it('renders correctly', () => {
    render(<YourComponent />)
    expect(screen.getByRole('...')).toBeInTheDocument()
  })

  it('handles user interaction', async () => {
    const handleAction = vi.fn()
    const user = userEvent.setup()

    render(<YourComponent onAction={handleAction} />)
    await user.click(screen.getByRole('button'))

    expect(handleAction).toHaveBeenCalled()
  })
})
```

## Last Updated

**Date**: 2025-11-01
**Sprint**: Sprint 2 - Testing Infrastructure Setup
**Status**: Infrastructure Complete, Initial Tests Written
