import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import * as authService from '../../services/auth/auth.service.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { UserRole } from '@prisma/client';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// SECURITY FIX: Updated password minimum to 8 characters
// Note: Full password strength validation (uppercase, lowercase, numbers) is done in auth.service.ts
const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  cpf: z.string().min(11),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  phone: z.string().optional(),
  address: z.string().optional(),
});

const registerAdminSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  cpf: z.string().min(11),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  phone: z.string().optional(),
  address: z.string().optional(),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const logoutSchema = z.object({
  refreshToken: z.string().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8, 'Password must be at least 8 characters long'),
});

export const authRoutes: FastifyPluginAsync = async (app) => {
  // SECURITY FIX: Rate limiting configuration for auth endpoints
  const authRateLimit = {
    max: 5,
    timeWindow: '15 minutes'
  };

  // POST /api/auth/login
  // SECURITY FIX: Added rate limiting to prevent brute force attacks
  app.post('/login', {
    config: {
      rateLimit: authRateLimit
    }
  }, async (request, reply) => {
    const body = loginSchema.parse(request.body);
    const result = await authService.login(body);
    return reply.status(200).send(result);
  });

  // POST /api/auth/register
  // SECURITY FIX: Added rate limiting to prevent spam registration attacks
  app.post('/register', {
    config: {
      rateLimit: authRateLimit
    }
  }, async (request, reply) => {
    const body = registerSchema.parse(request.body);
    const result = await authService.register(body);
    return reply.status(200).send(result);
  });

  // POST /api/auth/register/admin (requires ADMIN role)
  app.post(
    '/register/admin',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN)],
    },
    async (request, reply) => {
      const body = registerAdminSchema.parse(request.body);
      const result = await authService.registerAdmin(body, request.user!.userId);
      return reply.status(200).send(result);
    }
  );

  // POST /api/auth/refresh
  app.post('/refresh', async (request, reply) => {
    const body = refreshSchema.parse(request.body);
    const result = await authService.refresh(body.refreshToken);
    return reply.status(200).send(result);
  });

  // POST /api/auth/logout
  app.post(
    '/logout',
    {
      preHandler: [authenticate],
    },
    async (request, reply) => {
      const body = logoutSchema.parse(request.body);
      await authService.logout(body.refreshToken, request.user!.userId);
      return reply.status(204).send();
    }
  );

  // POST /api/auth/forgot-password
  // SECURITY FIX: Added rate limiting to prevent email enumeration attacks
  app.post('/forgot-password', {
    config: {
      rateLimit: {
        max: 3,
        timeWindow: '15 minutes'
      }
    }
  }, async (request, reply) => {
    const body = forgotPasswordSchema.parse(request.body);
    const result = await authService.requestPasswordReset(body);
    return reply.status(200).send(result);
  });

  // POST /api/auth/reset-password
  // SECURITY FIX: Added rate limiting to prevent token guessing attacks
  app.post('/reset-password', {
    config: {
      rateLimit: {
        max: 5,
        timeWindow: '15 minutes'
      }
    }
  }, async (request, reply) => {
    const body = resetPasswordSchema.parse(request.body);
    const result = await authService.resetPassword(body);
    return reply.status(200).send(result);
  });
};
