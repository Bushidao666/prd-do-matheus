import { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { PartnerStatus, UserRole } from '@prisma/client';
import * as partnersService from '../../services/partners/partners.service.js';
import { authenticate, authorize } from '../../middleware/auth.js';

const listQuerySchema = z.object({
  status: z.nativeEnum(PartnerStatus).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().optional(),
});

const createSchema = z.object({
  name: z.string().min(1),
  tradeName: z.string().optional(),
  description: z.string().optional(),
  responsibleName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  address: z.string().optional(),
  logoUrl: z.string().url().optional(),
  status: z.nativeEnum(PartnerStatus).optional(),
});

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  tradeName: z.string().optional(),
  description: z.string().optional(),
  responsibleName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  address: z.string().optional(),
  logoUrl: z.string().url().optional(),
  status: z.nativeEnum(PartnerStatus).optional(),
});

export const partnersRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/partners - List partners
  app.get(
    '/',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.PARTNER)],
    },
    async (request, reply) => {
      const query = listQuerySchema.parse(request.query);
      const result = await partnersService.listPartners(
        query,
        request.user!.userId,
        request.user!.role,
        request.user!.partnerId
      );
      return reply.status(200).send(result);
    }
  );

  // GET /api/partners/:id - Get partner by ID
  app.get(
    '/:id',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN, UserRole.PARTNER)],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const result = await partnersService.getPartnerById(
        id,
        request.user!.userId,
        request.user!.role,
        request.user!.partnerId
      );
      return reply.status(200).send(result);
    }
  );

  // POST /api/partners - Create partner (ADMIN only)
  app.post(
    '/',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN)],
    },
    async (request, reply) => {
      const body = createSchema.parse(request.body);
      const result = await partnersService.createPartner(body, request.user!.userId);
      return reply.status(201).send(result);
    }
  );

  // PATCH /api/partners/:id - Update partner (ADMIN only)
  // FIX P3-2: Use only PATCH for partial updates (removed PUT to follow REST semantics)
  app.patch(
    '/:id',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN)],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const body = updateSchema.parse(request.body);
      const result = await partnersService.updatePartner(id, body, request.user!.userId);
      return reply.status(200).send(result);
    }
  );

  // DELETE /api/partners/:id - Delete partner (ADMIN only)
  app.delete(
    '/:id',
    {
      preHandler: [authenticate, authorize(UserRole.ADMIN)],
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      await partnersService.deletePartner(id, request.user!.userId);
      return reply.status(204).send();
    }
  );
};
