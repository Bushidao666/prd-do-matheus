import { BadRequestError } from '../../lib/errors.js';

/**
 * SECURITY FIX: Stronger password validation
 * Enforces password complexity rules to prevent weak passwords
 *
 * Requirements:
 * - Minimum 8 characters
 * - At least one lowercase letter
 * - At least one uppercase letter
 * - At least one number
 */
export function validatePasswordStrength(password: string): void {
  if (password.length < 8) {
    throw new BadRequestError('Password must be at least 8 characters long');
  }

  if (!/[a-z]/.test(password)) {
    throw new BadRequestError('Password must contain at least one lowercase letter');
  }

  if (!/[A-Z]/.test(password)) {
    throw new BadRequestError('Password must contain at least one uppercase letter');
  }

  if (!/[0-9]/.test(password)) {
    throw new BadRequestError('Password must contain at least one number');
  }

  // Optional: Check for common weak passwords
  const commonPasswords = [
    'password', 'password123', '12345678', 'qwerty123', 'abc123456'
  ];

  if (commonPasswords.includes(password.toLowerCase())) {
    throw new BadRequestError('Password is too common. Please choose a stronger password');
  }
}
