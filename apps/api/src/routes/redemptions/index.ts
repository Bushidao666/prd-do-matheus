import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { RedemptionStatus, UserRole } from '@prisma/client';
import { RedemptionService } from '../../services/redemptions/redemptions.service.js';
import { authenticate, authorize } from '../../middleware/auth.js';
import { prisma } from '../../lib/prisma.js';

const createSchema = z.object({
  rewardId: z.string().min(1),
  quantity: z.number().int().positive(),
  notes: z.string().optional(),
});

const listQuerySchema = z.object({
  status: z.nativeEnum(RedemptionStatus).optional(),
  partnerId: z.string().optional(),
  rewardId: z.string().optional(),
  userId: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});

const listMyQuerySchema = z.object({
  status: z.nativeEnum(RedemptionStatus).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});

const rejectSchema = z.object({
  rejectionReason: z.string().optional(),
});

export const redemptionsRoutes: FastifyPluginAsync = async (app) => {
  const redemptionService = new RedemptionService(prisma);

  // POST /api/redemptions - Create redemption
  app.post(
    '/',
    {
      preHandler: [authenticate, authorize(UserRole.MEMBER, UserRole.ADMIN)],
    },
    async (request, reply) => {
      const body = createSchema.parse(request.body);
      const result = await redemptionService.create({
        ...body,
        userId: request.user!.userId,
      });
      return reply.status(201).send(result);
    }
  );

  // GET /api/redemptions - List all redemptions (ADMIN only)
  app.get(
    '/',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN)],
    },
    async (request, reply) => {
      const query = listQuerySchema.parse(request.query);
      const result = await redemptionService.list(query);
      return reply.status(200).send(result);
    }
  );

  // GET /api/redemptions/me - List user's own redemptions
  app.get(
    '/me',
    {
      preHandler: [authenticate, authorize(UserRole.MEMBER, UserRole.ADMIN)],
    },
    async (request, reply) => {
      const query = listMyQuerySchema.parse(request.query);
      const result = await redemptionService.list({
        ...query,
        userId: request.user!.userId,
      });
      return reply.status(200).send(result);
    }
  );

  // PATCH /api/redemptions/:id/approve - Approve redemption (ADMIN or PARTNER)
  app.patch(
    '/:id/approve',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.PARTNER)],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      // TODO: Add authorization logic to check if user can approve
      const result = await redemptionService.approve(id);
      return reply.status(200).send(result);
    }
  );

  // PATCH /api/redemptions/:id/reject - Reject redemption (ADMIN or PARTNER)
  app.patch(
    '/:id/reject',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.PARTNER)],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = rejectSchema.parse(request.body);
      // TODO: Add authorization logic to check if user can reject
      // For now, we are not passing the rejection reason to the service
      const result = await redemptionService.cancel(id, body.rejectionReason || 'Rejeitado pelo painel');
      return reply.status(200).send(result);
    }
  );

  // PATCH /api/redemptions/:id/dispatch - Dispatch redemption (ADMIN or PARTNER)
  app.patch(
    '/:id/dispatch',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.PARTNER)],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
       // TODO: Add authorization logic to check if user can dispatch
       // The dispatch service now handles the channel and payload internally
      const result = await redemptionService.dispatch(id, 'UNSPECIFIED', {});
      return reply.status(200).send(result);
    }
  );
};
