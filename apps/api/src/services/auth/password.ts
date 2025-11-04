import bcrypt from 'bcryptjs';

// SECURITY FIX: Increased to 12 rounds per OWASP recommendation (was 10)
// This makes password hashing more resistant to brute-force attacks
const SALT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
