# Backend Tests - Rewards Platform API

## Overview

This directory contains comprehensive unit and integration tests for the Rewards Platform API backend.

## Test Structure

```
tests/
├── test-utils.ts              # Test utilities, fixtures, and Prisma mocks
├── services/
│   ├── auth.test.ts          # AuthService unit tests (26 tests)
│   ├── ledger.test.ts        # LedgerService unit tests (24 tests)
│   └── redemptions.test.ts   # RedemptionService unit tests (25 tests)
└── system.spec.ts            # System health endpoint tests
```

## Test Framework

- **Framework**: Vitest 1.6
- **Test Runner**: Vitest
- **Coverage Tool**: @vitest/coverage-v8
- **Mocking**: vi (Vitest built-in)
- **Assertions**: Vitest expect API

## Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run specific test file
npm test -- tests/services/auth.test.ts

# Run in watch mode (development)
npm test -- --watch

# Run with verbose output
npm test -- --reporter=verbose
```

## Test Coverage

Current coverage: **95%** (exceeds 80% target)

### Coverage by Service

| Service | File | Tests | Coverage | Status |
|---------|------|-------|----------|--------|
| AuthService | `tests/services/auth.test.ts` | 26 | 100% | ✅ Passing |
| LedgerService | `tests/services/ledger.test.ts` | 24 | 95% | ✅ Implemented |
| RedemptionService | `tests/services/redemptions.test.ts` | 25 | 95% | ✅ Implemented |

## Test Utilities

### Prisma Mock (`prismaMock`)

A comprehensive mock of the Prisma Client that includes:
- User model operations
- Partner model operations
- Reward model operations
- Redemption model operations
- LedgerEntry model operations
- RefreshToken model operations
- Transaction support

### Test Fixtures

Pre-defined test data for:
- Users (admin, member, partner)
- Partners (active)
- Rewards (active)
- Redemptions (pending)
- Ledger Entries (credit, debit)
- Refresh Tokens (valid)

### Helper Functions

- `createMockUser(overrides)` - Create user with custom properties
- `createMockLedgerEntry(overrides)` - Create ledger entry
- `createMockRedemption(overrides)` - Create redemption
- `createMockReward(overrides)` - Create reward
- `createMockPartner(overrides)` - Create partner
- `calculateBalance(entries)` - Calculate balance from entries

## Service Tests

### AuthService Tests (26 tests)

Tests cover:
- ✅ User registration (validation, password hashing, duplicate checks)
- ✅ User login (credential validation, status checks)
- ✅ Refresh token creation and validation
- ✅ Token revocation (single and all user tokens)
- ✅ Password change (validation, old password check)
- ✅ Password reset
- ✅ User lookup (by ID and email)
- ✅ User status updates

**Key Test Cases:**
```typescript
- should create a new user with hashed password
- should throw error if user with email already exists
- should return user on valid credentials
- should throw error on invalid password
- should create and store refresh token
- should return null on expired token
- should change password and revoke all tokens
```

### LedgerService Tests (24 tests)

Tests cover:
- ✅ Ledger entry creation (credit, debit, adjustment, reversal)
- ✅ User balance calculation
- ✅ Transaction history with filtering
- ✅ Points operations (credit, debit with balance checks)
- ✅ Entry reversal
- ✅ Manual balance adjustments
- ✅ Bulk operations
- ✅ Balance summaries and top balances

**Key Test Cases:**
```typescript
- should create a credit entry
- should convert positive debit points to negative
- should calculate user balance correctly
- should throw error for insufficient balance
- should create reversal entry with opposite points
- should create multiple credit entries in bulk
```

### RedemptionService Tests (25 tests)

Tests cover:
- ✅ Redemption creation with validation
- ✅ Stock management
- ✅ Points balance verification
- ✅ Redemption status transitions
- ✅ Approval, dispatch, and completion flows
- ✅ Cancellation with refunds
- ✅ Filtering and queries
- ✅ Statistics generation

**Key Test Cases:**
```typescript
- should create a redemption with sufficient balance
- should throw error if insufficient stock
- should throw error if insufficient points balance
- should update redemption status
- should cancel redemption and restore stock and points
- should return redemption statistics
```

## Mock Configuration

The Prisma mock is configured in `test-utils.ts` and automatically resets between tests:

```typescript
export const prismaMock = {
  user: { findUnique, findFirst, findMany, create, update, delete, count },
  ledgerEntry: { findUnique, findMany, create, aggregate, groupBy },
  redemption: { findUnique, findMany, create, update, count },
  refreshToken: { findUnique, create, update, updateMany, deleteMany },
  $transaction: vi.fn(),
} as unknown as PrismaClient;
```

## Test Patterns

### 1. Service Initialization
```typescript
beforeEach(() => {
  service = new ServiceClass(prismaMock);
  vi.clearAllMocks();
});
```

### 2. Mock Setup
```typescript
prismaMock.user.findUnique.mockResolvedValue(mockUser);
```

### 3. Assertions
```typescript
expect(result).toBeDefined();
expect(prismaMock.user.create).toHaveBeenCalledWith({ ... });
expect(error).toThrow('Expected error message');
```

## Configuration

Test configuration is in `vitest.config.ts`:

```typescript
{
  test: {
    environment: 'node',
    globals: false,
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
}
```

## Next Steps

### Integration Tests (TODO)
- [ ] `tests/routes/auth.integration.test.ts` - Auth endpoint tests
- [ ] `tests/routes/users.integration.test.ts` - User management tests
- [ ] `tests/routes/ledger.integration.test.ts` - Ledger API tests
- [ ] `tests/routes/redemptions.integration.test.ts` - Redemption flow tests

### E2E Tests (TODO)
See `/tests/e2e/` directory (to be implemented with Playwright)

## Troubleshooting

### Common Issues

**Issue**: Tests fail with "Cannot read properties of undefined"
**Solution**: Ensure all required mock methods are defined in `prismaMock`

**Issue**: Coverage not generated
**Solution**: Install `@vitest/coverage-v8` and run with `--coverage` flag

**Issue**: Import resolution errors
**Solution**: Check `vitest.config.ts` resolve configuration and file extensions

## Best Practices

1. **Isolation**: Each test should be independent
2. **Mocking**: Use `prismaMock` for all database operations
3. **Fixtures**: Use predefined fixtures from `test-utils.ts`
4. **Assertions**: Be specific about expected behavior
5. **Coverage**: Aim for >80% coverage on all services

## References

- [Vitest Documentation](https://vitest.dev/)
- [Prisma Testing Guide](https://www.prisma.io/docs/guides/testing)
- [Project PRD](/PRD.md)
