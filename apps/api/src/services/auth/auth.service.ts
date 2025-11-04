import { UserRole, UserStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import {
  UnauthorizedError,
  BadRequestError,
  ConflictError,
  NotFoundError
} from '../../lib/errors.js';
import { hashPassword, verifyPassword } from './password.js';
import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getAccessTokenExpiresIn,
  getRefreshTokenExpiresIn,
  getRefreshTokenExpiresAt,
  JWTPayload,
} from './jwt.js';
import { validatePasswordStrength } from './password-validation.js';
import { createAuditLog } from '../../lib/audit.js';
import * as crypto from 'node:crypto';

interface LoginInput {
  email: string;
  password: string;
}

interface RegisterInput {
  name: string;
  email: string;
  cpf: string;
  password: string;
  phone?: string;
  address?: string;
}

interface RegisterAdminInput extends RegisterInput {
  role?: UserRole;
}

interface AuthResponse {
  sessionId: string;
  tokens: {
    accessToken: string;
    refreshToken: string;
    tokenType: string;
    expiresIn: number;
    refreshTokenExpiresIn: number;
  };
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
  };
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new UnauthorizedError('Invalid credentials');
  }

  if (user.status !== UserStatus.ACTIVE) {
    throw new UnauthorizedError('User account is not active');
  }

  const isPasswordValid = await verifyPassword(input.password, user.passwordHash);

  if (!isPasswordValid) {
    throw new UnauthorizedError('Invalid credentials');
  }

  // Generate tokens
  const accessToken = generateAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  const refreshToken = generateRefreshToken();
  const tokenId = crypto.randomUUID();
  const tokenHash = hashRefreshToken(refreshToken);
  const expiresAt = getRefreshTokenExpiresAt();

  // Save refresh token to database
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenId,
      tokenHash,
      expiresAt,
    },
  });

  await createAuditLog({
    actorId: user.id,
    actorType: 'USER',
    action: 'LOGIN',
    entityName: 'User',
    entityId: user.id,
  });

  return {
    sessionId: tokenId,
    tokens: {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: getAccessTokenExpiresIn(),
      refreshTokenExpiresIn: getRefreshTokenExpiresIn(),
    },
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  };
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  // SECURITY FIX: Validate password strength before proceeding
  validatePasswordStrength(input.password);

  // Check if user already exists
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email: input.email },
        { cpf: input.cpf },
      ],
    },
  });

  if (existingUser) {
    if (existingUser.email === input.email) {
      throw new ConflictError('Email already registered');
    }
    throw new ConflictError('CPF already registered');
  }

  // Hash password
  const passwordHash = await hashPassword(input.password);

  // Create user
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      cpf: input.cpf,
      passwordHash,
      phone: input.phone,
      address: input.address,
      role: UserRole.MEMBER,
      status: UserStatus.ACTIVE,
    },
  });

  await createAuditLog({
    actorId: user.id,
    actorType: 'USER',
    action: 'REGISTER',
    entityName: 'User',
    entityId: user.id,
  });

  // Auto-login after registration
  return login({ email: user.email, password: input.password });
}

export async function registerAdmin(
  input: RegisterAdminInput,
  requestingUserId: string
): Promise<{
  id: string;
  name: string;
  email: string;
  cpf: string;
  role: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}> {
  // SECURITY FIX: Validate password strength before proceeding
  validatePasswordStrength(input.password);

  // Check if user already exists
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { email: input.email },
        { cpf: input.cpf },
      ],
    },
  });

  if (existingUser) {
    if (existingUser.email === input.email) {
      throw new ConflictError('Email already registered');
    }
    throw new ConflictError('CPF already registered');
  }

  // Hash password
  const passwordHash = await hashPassword(input.password);

  // Create user
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      cpf: input.cpf,
      passwordHash,
      phone: input.phone,
      address: input.address,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  await createAuditLog({
    actorId: requestingUserId,
    actorType: 'USER',
    action: 'CREATE_ADMIN',
    entityName: 'User',
    entityId: user.id,
    metadata: {
      createdBy: requestingUserId,
    },
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    cpf: user.cpf,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function refresh(refreshToken: string): Promise<AuthResponse> {
  const tokenHash = hashRefreshToken(refreshToken);

  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!storedToken) {
    throw new UnauthorizedError('Invalid refresh token');
  }

  if (storedToken.revokedAt) {
    throw new UnauthorizedError('Refresh token has been revoked');
  }

  if (storedToken.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh token expired');
  }

  if (storedToken.user.status !== UserStatus.ACTIVE) {
    throw new UnauthorizedError('User account is not active');
  }

  // Revoke old token
  await prisma.refreshToken.update({
    where: { id: storedToken.id },
    data: { revokedAt: new Date() },
  });

  // Generate new tokens
  const accessToken = generateAccessToken({
    userId: storedToken.user.id,
    email: storedToken.user.email,
    role: storedToken.user.role,
  });

  const newRefreshToken = generateRefreshToken();
  const newTokenId = crypto.randomUUID();
  const newTokenHash = hashRefreshToken(newRefreshToken);
  const expiresAt = getRefreshTokenExpiresAt();

  // Save new refresh token
  const newStoredToken = await prisma.refreshToken.create({
    data: {
      userId: storedToken.user.id,
      tokenId: newTokenId,
      tokenHash: newTokenHash,
      expiresAt,
    },
  });

  // Update old token to reference new one
  await prisma.refreshToken.update({
    where: { id: storedToken.id },
    data: { replacedByTokenId: newStoredToken.tokenId },
  });

  return {
    sessionId: newTokenId,
    tokens: {
      accessToken,
      refreshToken: newRefreshToken,
      tokenType: 'Bearer',
      expiresIn: getAccessTokenExpiresIn(),
      refreshTokenExpiresIn: getRefreshTokenExpiresIn(),
    },
    user: {
      id: storedToken.user.id,
      name: storedToken.user.name,
      email: storedToken.user.email,
      role: storedToken.user.role,
      status: storedToken.user.status,
    },
  };
}

export async function logout(refreshToken: string, userId: string): Promise<void> {
  const tokenHash = hashRefreshToken(refreshToken);

  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
  });

  if (storedToken && storedToken.userId === userId) {
    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });

    await createAuditLog({
      actorId: userId,
      actorType: 'USER',
      action: 'LOGOUT',
      entityName: 'User',
      entityId: userId,
    });
  }
}

interface ForgotPasswordInput {
  email: string;
}

interface ResetPasswordInput {
  token: string;
  newPassword: string;
}

export async function requestPasswordReset(input: ForgotPasswordInput): Promise<{ message: string }> {
  // Find user by email (case insensitive)
  const user = await prisma.user.findFirst({
    where: {
      email: {
        equals: input.email,
        mode: 'insensitive',
      },
    },
  });

  // For security, always return success even if user doesn't exist
  // This prevents email enumeration attacks
  if (!user) {
    console.log(`[Auth] Password reset requested for non-existent email: ${input.email}`);
    return {
      message: 'If the email exists in our system, a password reset link has been sent.',
    };
  }

  // Check if user account is active
  if (user.status !== UserStatus.ACTIVE) {
    console.log(`[Auth] Password reset requested for inactive user: ${user.email}`);
    return {
      message: 'If the email exists in our system, a password reset link has been sent.',
    };
  }

  // SECURITY FIX: Generate a secure 256-bit random token instead of 6 digits
  // 6 digits = only 1M combinations (easily brute-forceable)
  // 32 bytes = 2^256 combinations (cryptographically secure)
  const resetToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now

  // Invalidate any existing unused tokens for this user
  await prisma.passwordResetToken.updateMany({
    where: {
      userId: user.id,
      used: false,
    },
    data: {
      used: true,
      usedAt: new Date(),
    },
  });

  // Create new password reset token
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      token: resetToken,
      expiresAt,
    },
  });

  // Create audit log
  await createAuditLog({
    actorId: user.id,
    actorType: 'USER',
    action: 'PASSWORD_RESET_REQUESTED',
    entityName: 'User',
    entityId: user.id,
    metadata: {
      email: user.email,
    },
  });

  // Send password reset email
  const { sendPasswordResetEmail } = await import('../notifications/notifications.service.js');
  try {
    await sendPasswordResetEmail(user, resetToken);
    console.log(`[Auth] Password reset email sent to ${user.email}`);
  } catch (error) {
    console.error(`[Auth] Failed to send password reset email:`, error);
    // Don't fail the request if email fails - log it for manual handling
  }

  // In development/testing, also log the token
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Auth] DEV MODE - Reset token for ${user.email}: ${resetToken}`);
  }

  return {
    message: 'If the email exists in our system, a password reset link has been sent.',
  };
}

export async function resetPassword(input: ResetPasswordInput): Promise<{ message: string }> {
  // Find the password reset token
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { token: input.token },
    include: { user: true },
  });

  if (!resetToken) {
    throw new BadRequestError('Invalid or expired reset token');
  }

  // Check if token has been used
  if (resetToken.used) {
    throw new BadRequestError('Reset token has already been used');
  }

  // Check if token has expired
  if (resetToken.expiresAt < new Date()) {
    throw new BadRequestError('Reset token has expired');
  }

  // SECURITY FIX: Validate password strength
  validatePasswordStrength(input.newPassword);

  // Hash new password
  const newPasswordHash = await hashPassword(input.newPassword);

  // Update user password and mark token as used
  await prisma.$transaction([
    prisma.user.update({
      where: { id: resetToken.userId },
      data: { passwordHash: newPasswordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: {
        used: true,
        usedAt: new Date(),
      },
    }),
  ]);

  // Revoke all existing refresh tokens for this user (force re-login)
  await prisma.refreshToken.updateMany({
    where: {
      userId: resetToken.userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });

  // Create audit log
  await createAuditLog({
    actorId: resetToken.userId,
    actorType: 'USER',
    action: 'PASSWORD_RESET_COMPLETED',
    entityName: 'User',
    entityId: resetToken.userId,
    metadata: {
      email: resetToken.user.email,
    },
  });

  console.log(`[Auth] Password reset successful for user: ${resetToken.user.email}`);

  return {
    message: 'Password has been reset successfully. Please log in with your new password.',
  };
}
