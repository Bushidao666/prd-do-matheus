import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { RewardStatus, UserRole } from '@prisma/client';
import * as rewardsService from '../../services/rewards/rewards.service.js';
import { authenticate, authorize } from '../../middleware/auth.js';

const listQuerySchema = z.object({
  partnerId: z.string().optional(),
  category: z.string().optional(),
  status: z.nativeEnum(RewardStatus).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});

const createSchema = z.object({
  partnerId: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  imageUrl: z.string().url().optional(),
  category: z.string().optional(),
  pointsCost: z.number().int().positive(),
  stock: z.number().int().nonnegative().optional(),
  status: z.nativeEnum(RewardStatus).optional(),
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  imageUrl: z.string().url().optional(),
  category: z.string().optional(),
  pointsCost: z.number().int().positive().optional(),
  stock: z.number().int().nonnegative().optional(),
  status: z.nativeEnum(RewardStatus).optional(),
});

export const rewardsRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/rewards - List rewards
  app.get(
    '/',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.PARTNER)],
    },
    async (request, reply) => {
      const query = listQuerySchema.parse(request.query);
      const result = await rewardsService.listRewards(
        query,
        request.user!.userId,
        request.user!.role,
        request.user!.partnerId
      );
      return reply.status(200).send(result);
    }
  );

  // GET /api/rewards/:id - Get reward by ID
  app.get(
    '/:id',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.PARTNER)],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await rewardsService.getRewardById(
        id,
        request.user!.userId,
        request.user!.role,
        request.user!.partnerId
      );
      return reply.status(200).send(result);
    }
  );

  // POST /api/rewards - Create reward (ADMIN or PARTNER)
  app.post(
    '/',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.PARTNER)],
    },
    async (request, reply) => {
      const body = createSchema.parse(request.body);
      const result = await rewardsService.createReward(
        body,
        request.user!.userId,
        request.user!.role,
        request.user!.partnerId
      );
      return reply.status(201).send(result);
    }
  );

  // PATCH /api/rewards/:id - Update reward (ADMIN or PARTNER)
  // FIX P3-2: Use only PATCH for partial updates (removed PUT to follow REST semantics)
  app.patch(
    '/:id',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.PARTNER)],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = updateSchema.parse(request.body);
      const result = await rewardsService.updateReward(
        id,
        body,
        request.user!.userId,
        request.user!.role,
        request.user!.partnerId
      );
      return reply.status(200).send(result);
    }
  );

  // DELETE /api/rewards/:id - Delete reward (ADMIN or PARTNER)
  app.delete(
    '/:id',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.PARTNER)],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      await rewardsService.deleteReward(
        id,
        request.user!.userId,
        request.user!.role,
        request.user!.partnerId
      );
      return reply.status(204).send();
    }
  );
};
