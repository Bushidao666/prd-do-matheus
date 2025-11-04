import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import * as ledgerService from '../../services/ledger/ledger.service.js';
import { authenticate, authorize } from '../../middleware/auth.js';

const historyQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().optional(),
  order: z.enum(['asc', 'desc']).optional(),
});

const manualAdjustSchema = z.object({
  userId: z.string().min(1),
  deltaPoints: z.number().int(),
  reason: z.string().min(1),
  description: z.string().optional(),
});

export const ledgerRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/users/:userId/balance - Get user balance
  app.get(
    '/:userId/balance',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.MEMBER)],
    },
    async (request, reply) => {
      const { userId } = request.params as { userId: string };
      const result = await ledgerService.getBalance({ userId });
      return reply.status(200).send(result);
    }
  );

  // GET /api/users/:userId/ledger - Get user ledger history
  app.get(
    '/:userId/ledger',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.MEMBER)],
    },
    async (request, reply) => {
      const { userId } = request.params as { userId: string };
      const query = historyQuerySchema.parse(request.query);
      const result = await ledgerService.getHistory(
        { userId, ...query },
        request.user!.userId,
        request.user!.role
      );
      return reply.status(200).send(result);
    }
  );

  // POST /api/ledger/manual-adjust - Manual adjustment (ADMIN only)
  app.post(
    '/manual-adjust',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN)],
    },
    async (request, reply) => {
      const body = manualAdjustSchema.parse(request.body);
      const result = await ledgerService.manualAdjust(body, request.user!.userId);
      return reply.status(200).send(result);
    }
  );
};
