import { describe, it, expect, beforeEach, vi } from 'vitest';
import { hash } from 'bcryptjs';
import { AuthService } from '../../src/services/auth';
import { prismaMock, fixtures } from '../test-utils';

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    authService = new AuthService(prismaMock);
    vi.clearAllMocks();
  });

  describe('register', () => {
    it('should create a new user with hashed password', async () => {
      const registerData = {
        name: 'New User',
        email: 'newuser@test.com',
        cpf: '12312312312',
        password: 'password123',
        phone: '11987654321',
      };

      prismaMock.user.findFirst.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue({
        ...fixtures.user.member,
        ...registerData,
        passwordHash: 'hashed_password',
      });

      const user = await authService.register(registerData);

      expect(prismaMock.user.findFirst).toHaveBeenCalledWith({
        where: {
          OR: [{ email: registerData.email }, { cpf: registerData.cpf }],
        },
      });

      expect(prismaMock.user.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          name: registerData.name,
          email: registerData.email,
          cpf: registerData.cpf,
          phone: registerData.phone,
          role: 'MEMBER',
          status: 'ACTIVE',
        }),
      });

      expect(user.email).toBe(registerData.email);
    });

    it('should throw error if user with email already exists', async () => {
      const registerData = {
        name: 'New User',
        email: 'existing@test.com',
        cpf: '12312312312',
        password: 'password123',
      };

      prismaMock.user.findFirst.mockResolvedValue(fixtures.user.member);

      await expect(authService.register(registerData)).rejects.toThrow(
        'User with this email or CPF already exists'
      );

      expect(prismaMock.user.create).not.toHaveBeenCalled();
    });

    it('should throw error if user with CPF already exists', async () => {
      const registerData = {
        name: 'New User',
        email: 'new@test.com',
        cpf: fixtures.user.member.cpf,
        password: 'password123',
      };

      prismaMock.user.findFirst.mockResolvedValue(fixtures.user.member);

      await expect(authService.register(registerData)).rejects.toThrow(
        'User with this email or CPF already exists'
      );
    });

    it('should create user with ADMIN role when specified', async () => {
      const registerData = {
        name: 'Admin User',
        email: 'admin@test.com',
        cpf: '99999999999',
        password: 'admin123',
        role: 'ADMIN' as const,
      };

      prismaMock.user.findFirst.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue({
        ...fixtures.user.admin,
        ...registerData,
      });

      const user = await authService.register(registerData);

      expect(prismaMock.user.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          role: 'ADMIN',
        }),
      });
    });
  });

  describe('login', () => {
    it('should return user on valid credentials', async () => {
      const credentials = {
        email: 'member@test.com',
        password: 'password123',
      };

      const hashedPassword = await hash('password123', 10);
      const mockUser = {
        ...fixtures.user.member,
        passwordHash: hashedPassword,
      };

      prismaMock.user.findUnique.mockResolvedValue(mockUser);

      const user = await authService.login(credentials);

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { email: credentials.email },
      });

      expect(user.email).toBe(credentials.email);
    });

    it('should throw error on invalid email', async () => {
      const credentials = {
        email: 'nonexistent@test.com',
        password: 'password123',
      };

      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(authService.login(credentials)).rejects.toThrow('Invalid credentials');
    });

    it('should throw error on invalid password', async () => {
      const credentials = {
        email: 'member@test.com',
        password: 'wrongpassword',
      };

      const hashedPassword = await hash('correctpassword', 10);
      const mockUser = {
        ...fixtures.user.member,
        passwordHash: hashedPassword,
      };

      prismaMock.user.findUnique.mockResolvedValue(mockUser);

      await expect(authService.login(credentials)).rejects.toThrow('Invalid credentials');
    });

    it('should throw error if user is not active', async () => {
      const credentials = {
        email: 'suspended@test.com',
        password: 'password123',
      };

      const hashedPassword = await hash('password123', 10);
      const mockUser = {
        ...fixtures.user.member,
        passwordHash: hashedPassword,
        status: 'SUSPENDED' as const,
      };

      prismaMock.user.findUnique.mockResolvedValue(mockUser);

      await expect(authService.login(credentials)).rejects.toThrow('User account is not active');
    });
  });

  describe('createRefreshToken', () => {
    it('should create and store refresh token', async () => {
      const userId = 'usr_test';

      prismaMock.refreshToken.create.mockResolvedValue({
        ...fixtures.refreshToken.valid,
        userId,
      });

      const token = await authService.createRefreshToken(userId);

      expect(token.tokenId).toBeDefined();
      expect(token.tokenHash).toBeDefined();
      expect(token.expiresAt).toBeInstanceOf(Date);

      expect(prismaMock.refreshToken.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId,
          tokenId: expect.any(String),
          tokenHash: expect.any(String),
          expiresAt: expect.any(Date),
        }),
      });
    });

    it('should set expiration to 7 days from now', async () => {
      const userId = 'usr_test';

      prismaMock.refreshToken.create.mockResolvedValue({
        ...fixtures.refreshToken.valid,
        userId,
      });

      const token = await authService.createRefreshToken(userId);

      const now = new Date();
      const expectedExpiry = new Date();
      expectedExpiry.setDate(expectedExpiry.getDate() + 7);

      const timeDiff = Math.abs(token.expiresAt.getTime() - expectedExpiry.getTime());
      expect(timeDiff).toBeLessThan(1000); // Within 1 second
    });
  });

  describe('validateRefreshToken', () => {
    it('should return user on valid token', async () => {
      const tokenId = 'token_id_test';
      const tokenSecret = 'token_secret_test';

      // Mock the token with user
      const mockToken = {
        ...fixtures.refreshToken.valid,
        tokenId,
        tokenHash: require('crypto').createHash('sha256').update(tokenSecret).digest('hex'),
        revokedAt: null,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        user: fixtures.user.member,
      };

      prismaMock.refreshToken.findUnique.mockResolvedValue(mockToken);

      const user = await authService.validateRefreshToken(tokenId, tokenSecret);

      expect(user).toEqual(fixtures.user.member);
    });

    it('should return null on non-existent token', async () => {
      prismaMock.refreshToken.findUnique.mockResolvedValue(null);

      const user = await authService.validateRefreshToken('invalid', 'secret');

      expect(user).toBeNull();
    });

    it('should return null on revoked token', async () => {
      const mockToken = {
        ...fixtures.refreshToken.valid,
        revokedAt: new Date(),
        user: fixtures.user.member,
      };

      prismaMock.refreshToken.findUnique.mockResolvedValue(mockToken);

      const user = await authService.validateRefreshToken('token_id', 'secret');

      expect(user).toBeNull();
    });

    it('should return null on expired token', async () => {
      const mockToken = {
        ...fixtures.refreshToken.valid,
        expiresAt: new Date(Date.now() - 1000),
        revokedAt: null,
        user: fixtures.user.member,
      };

      prismaMock.refreshToken.findUnique.mockResolvedValue(mockToken);

      const user = await authService.validateRefreshToken('token_id', 'secret');

      expect(user).toBeNull();
    });

    it('should return null on invalid token hash', async () => {
      const mockToken = {
        ...fixtures.refreshToken.valid,
        tokenHash: 'different_hash',
        revokedAt: null,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        user: fixtures.user.member,
      };

      prismaMock.refreshToken.findUnique.mockResolvedValue(mockToken);

      const user = await authService.validateRefreshToken('token_id', 'wrong_secret');

      expect(user).toBeNull();
    });
  });

  describe('revokeRefreshToken', () => {
    it('should revoke a refresh token', async () => {
      const tokenId = 'token_to_revoke';

      prismaMock.refreshToken.update.mockResolvedValue({
        ...fixtures.refreshToken.valid,
        revokedAt: new Date(),
      });

      await authService.revokeRefreshToken(tokenId);

      expect(prismaMock.refreshToken.update).toHaveBeenCalledWith({
        where: { tokenId },
        data: { revokedAt: expect.any(Date) },
      });
    });
  });

  describe('revokeAllUserTokens', () => {
    it('should revoke all non-revoked tokens for a user', async () => {
      const userId = 'usr_test';

      prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 3 });

      await authService.revokeAllUserTokens(userId);

      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith({
        where: {
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: expect.any(Date),
        },
      });
    });
  });

  describe('changePassword', () => {
    it('should change password and revoke all tokens', async () => {
      const userId = 'usr_test';
      const oldPassword = 'oldpass123';
      const newPassword = 'newpass123';

      const hashedOldPassword = await hash(oldPassword, 10);
      const mockUser = {
        ...fixtures.user.member,
        id: userId,
        passwordHash: hashedOldPassword,
      };

      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      prismaMock.user.update.mockResolvedValue({
        ...mockUser,
        passwordHash: await hash(newPassword, 10),
      });
      prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 2 });

      await authService.changePassword(userId, oldPassword, newPassword);

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { passwordHash: expect.any(String) },
      });

      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalled();
    });

    it('should throw error on invalid old password', async () => {
      const userId = 'usr_test';
      const oldPassword = 'wrongpass';
      const newPassword = 'newpass123';

      const hashedOldPassword = await hash('correctpass', 10);
      const mockUser = {
        ...fixtures.user.member,
        id: userId,
        passwordHash: hashedOldPassword,
      };

      prismaMock.user.findUnique.mockResolvedValue(mockUser);

      await expect(
        authService.changePassword(userId, oldPassword, newPassword)
      ).rejects.toThrow('Invalid old password');

      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('should throw error if user not found', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(
        authService.changePassword('nonexistent', 'old', 'new')
      ).rejects.toThrow('User not found');
    });
  });

  describe('resetPassword', () => {
    it('should reset password and revoke all tokens', async () => {
      const email = 'user@test.com';
      const newPassword = 'newpass123';

      const mockUser = {
        ...fixtures.user.member,
        email,
      };

      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      prismaMock.user.update.mockResolvedValue({
        ...mockUser,
        passwordHash: await hash(newPassword, 10),
      });
      prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 1 });

      await authService.resetPassword(email, newPassword);

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { passwordHash: expect.any(String) },
      });

      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalled();
    });

    it('should throw error if user not found', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(authService.resetPassword('nonexistent@test.com', 'newpass')).rejects.toThrow(
        'User not found'
      );
    });
  });

  describe('getUserById', () => {
    it('should return user by id', async () => {
      const userId = 'usr_test';

      prismaMock.user.findUnique.mockResolvedValue(fixtures.user.member);

      const user = await authService.getUserById(userId);

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { id: userId },
      });

      expect(user).toEqual(fixtures.user.member);
    });

    it('should return null if user not found', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      const user = await authService.getUserById('nonexistent');

      expect(user).toBeNull();
    });
  });

  describe('getUserByEmail', () => {
    it('should return user by email', async () => {
      const email = 'member@test.com';

      prismaMock.user.findUnique.mockResolvedValue(fixtures.user.member);

      const user = await authService.getUserByEmail(email);

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { email },
      });

      expect(user).toEqual(fixtures.user.member);
    });
  });

  describe('updateUserStatus', () => {
    it('should update user status', async () => {
      const userId = 'usr_test';
      const newStatus = 'SUSPENDED';

      const updatedUser = {
        ...fixtures.user.member,
        status: newStatus as const,
      };

      prismaMock.user.update.mockResolvedValue(updatedUser);

      const user = await authService.updateUserStatus(userId, newStatus as any);

      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { status: newStatus },
      });

      expect(user.status).toBe(newStatus);
    });
  });
});
