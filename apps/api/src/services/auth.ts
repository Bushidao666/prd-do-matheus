import { PrismaClient, User, UserRole } from '@prisma/client';
import { compare, hash } from 'bcryptjs';
import { randomBytes, createHash } from 'crypto';
import { ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from '../lib/errors.js';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  cpf: string;
  password: string;
  phone?: string;
  address?: string;
  role?: UserRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: Omit<User, 'passwordHash'>;
}

export interface RefreshTokenData {
  tokenId: string;
  tokenHash: string;
  expiresAt: Date;
}

export class AuthService {
  constructor(private prisma: PrismaClient) {}

  async register(data: RegisterData): Promise<User> {
    // Check if user already exists
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: data.email }, { cpf: data.cpf }],
      },
    });

    if (existingUser) {
      throw new Error('User with this email or CPF already exists');
    }

    // Hash password
    const passwordHash = await hash(data.password, 10);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        cpf: data.cpf,
        passwordHash,
        phone: data.phone,
        address: data.address,
        role: data.role || 'MEMBER',
        status: 'ACTIVE',
      },
    });

    return user;
  }

  async login(credentials: LoginCredentials): Promise<User> {
    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email: credentials.email },
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Check if user is active
    if (user.status !== 'ACTIVE') {
      throw new Error('User account is not active');
    }

    // Verify password
    const isPasswordValid = await compare(credentials.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    return user;
  }

  async createRefreshToken(userId: string): Promise<RefreshTokenData> {
    // Generate random token
    const tokenId = randomBytes(32).toString('hex');
    const tokenSecret = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(tokenSecret).digest('hex');

    // Set expiration to 7 days
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Store in database
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenId,
        tokenHash,
        expiresAt,
      },
    });

    return {
      tokenId,
      tokenHash: tokenSecret, // Return the secret, not the hash
      expiresAt,
    };
  }

  async validateRefreshToken(tokenId: string, tokenSecret: string): Promise<User | null> {
    // Hash the provided secret
    const tokenHash = createHash('sha256').update(tokenSecret).digest('hex');

    // Find token in database
    const refreshToken = await this.prisma.refreshToken.findUnique({
      where: { tokenId },
      include: { user: true },
    });

    if (!refreshToken) {
      return null;
    }

    // Check if token is revoked
    if (refreshToken.revokedAt) {
      return null;
    }

    // Check if token is expired
    if (refreshToken.expiresAt < new Date()) {
      return null;
    }

    // Verify token hash
    if (refreshToken.tokenHash !== tokenHash) {
      return null;
    }

    return refreshToken.user;
  }

  async revokeRefreshToken(tokenId: string): Promise<void> {
    await this.prisma.refreshToken.update({
      where: { tokenId },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllUserTokens(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Verify old password
    const isPasswordValid = await compare(oldPassword, user.passwordHash);

    if (!isPasswordValid) {
      throw new Error('Invalid old password');
    }

    // Hash new password
    const passwordHash = await hash(newPassword, 10);

    // Update password
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    // Revoke all refresh tokens
    await this.revokeAllUserTokens(userId);
  }

  async resetPassword(email: string, newPassword: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Hash new password
    const passwordHash = await hash(newPassword, 10);

    // Update password
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    // Revoke all refresh tokens
    await this.revokeAllUserTokens(user.id);
  }

  async getUserById(userId: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id: userId },
    });
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async updateUserStatus(userId: string, status: User['status']): Promise<User> {
    return this.prisma.user.update({
      where: { id: userId },
      data: { status },
    });
  }
}
