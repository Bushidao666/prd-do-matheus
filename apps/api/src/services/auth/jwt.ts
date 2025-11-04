// SECURITY FIX: Replaced custom JWT implementation with industry-standard jsonwebtoken library
// Benefits: battle-tested, better security audit trail, supports advanced features
import jwt from 'jsonwebtoken';
import * as crypto from 'node:crypto';
import { env } from '../../env.js';
import { UnauthorizedError } from '../../lib/errors.js';

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

const ACCESS_TOKEN_EXPIRES_IN = 15 * 60; // 15 minutes in seconds
const REFRESH_TOKEN_EXPIRES_IN = 7 * 24 * 60 * 60; // 7 days in seconds

export function generateAccessToken(payload: JWTPayload): string {
  // Use jsonwebtoken library for secure token generation
  return jwt.sign(
    {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
    },
    env.JWT_SECRET,
    {
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
      algorithm: 'HS256',
    }
  );
}

export function verifyAccessToken(token: string): JWTPayload {
  try {
    // Use jsonwebtoken library for secure token verification
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    }) as JWTPayload;

    return decoded;
  } catch (error: any) {
    if (error?.name === 'TokenExpiredError') {
      throw new UnauthorizedError('Token expired');
    }
    if (error?.name === 'JsonWebTokenError') {
      throw new UnauthorizedError('Invalid token');
    }
    throw new UnauthorizedError('Token verification failed');
  }
}

export function generateRefreshToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashRefreshToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function getAccessTokenExpiresIn(): number {
  return ACCESS_TOKEN_EXPIRES_IN;
}

export function getRefreshTokenExpiresIn(): number {
  return REFRESH_TOKEN_EXPIRES_IN;
}

export function getRefreshTokenExpiresAt(): Date {
  return new Date(Date.now() + REFRESH_TOKEN_EXPIRES_IN * 1000);
}
