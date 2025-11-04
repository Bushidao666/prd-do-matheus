import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { UserRole, UserStatus } from '@prisma/client';
import * as usersService from '../../services/users/users.service.js';
import { authenticate, authorize } from '../../middleware/auth.js';

const listQuerySchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  status: z.nativeEnum(UserStatus).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});

const createSchema = z.object({
  name: z.string().min(1),
  cpf: z.string().min(11),
  email: z.string().email(),
  password: z.string().min(8), // SECURITY FIX: Accept 'password' not 'passwordHash', enforce min 8 chars
  phone: z.string().optional(),
  address: z.string().optional(),
  role: z.nativeEnum(UserRole).optional(),
  status: z.nativeEnum(UserStatus).optional(),
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  cpf: z.string().min(11).optional(),
  email: z.string().email().optional(),
  password: z.string().min(8).optional(), // SECURITY FIX: Accept 'password' not 'passwordHash', enforce min 8 chars
  phone: z.string().optional(),
  address: z.string().optional(),
  role: z.nativeEnum(UserRole).optional(),
  status: z.nativeEnum(UserStatus).optional(),
});

export const usersRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/users - List users (ADMIN only)
  app.get(
    '/',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN)],
    },
    async (request, reply) => {
      const query = listQuerySchema.parse(request.query);
      const result = await usersService.listUsers(query, request.user!.userId);
      return reply.status(200).send(result);
    }
  );

  // GET /api/users/:id - Get user by ID
  app.get(
    '/:id',
    {
      preHandler: [authenticate],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await usersService.getUserById(
        id,
        request.user!.userId,
        request.user!.role
      );
      return reply.status(200).send(result);
    }
  );

  // POST /api/users - Create user (ADMIN only)
  app.post(
    '/',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN)],
    },
    async (request, reply) => {
      const body = createSchema.parse(request.body);
      const result = await usersService.createUser(body, request.user!.userId);
      return reply.status(201).send(result);
    }
  );

  // PATCH /api/users/:id - Update user (ADMIN only)
  // FIX P3-2: Use only PATCH for partial updates (removed PUT to follow REST semantics)
  app.patch(
    '/:id',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN)],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = updateSchema.parse(request.body);
      const result = await usersService.updateUser(id, body, request.user!.userId);
      return reply.status(200).send(result);
    }
  );

  // DELETE /api/users/:id - Delete user (ADMIN only)
  app.delete(
    '/:id',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN)],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      await usersService.deleteUser(id, request.user!.userId);
      return reply.status(204).send();
    }
  );
};
