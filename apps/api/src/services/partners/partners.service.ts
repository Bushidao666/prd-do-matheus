import { PartnerStatus, UserRole, AuditActorType, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../../lib/errors.js';
import { createAuditLog } from '../../lib/audit.js';

interface ListPartnersQuery {
  status?: PartnerStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}

interface CreatePartnerInput {
  name: string;
  tradeName?: string;
  description?: string;
  responsibleName?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  logoUrl?: string;
  status?: PartnerStatus;
}

interface UpdatePartnerInput {
  name?: string;
  tradeName?: string;
  description?: string;
  responsibleName?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  logoUrl?: string;
  status?: PartnerStatus;
}

export async function listPartners(
  query: ListPartnersQuery,
  requestingUserId: string,
  requestingUserRole: UserRole,
  userPartnerId?: string | null
) {
  const page = query.page || 1;
  const pageSize = Math.min(query.pageSize || 20, 100);
  const skip = (page - 1) * pageSize;

  // Fixed: Replaced 'any' with proper Prisma.PartnerWhereInput type for type safety
  const where: Prisma.PartnerWhereInput = {};

  // Partners can only see their own record
  if (requestingUserRole === UserRole.PARTNER && userPartnerId) {
    where.id = userPartnerId;
  }

  if (query.status) {
    where.status = query.status;
  }

  // FIX P2-5: Build conditional OR array to handle optional email field properly
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' as const } },
      { tradeName: { contains: query.search, mode: 'insensitive' as const } },
      // Only include email search if query is not empty (email is optional field)
      ...(query.search ? [{ email: { contains: query.search, mode: 'insensitive' as const } }] : []),
    ];
  }

  const [partners, total] = await Promise.all([
    prisma.partner.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.partner.count({ where }),
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return {
    data: partners,
    meta: {
      total,
      page,
      pageSize,
      totalPages,
    },
  };
}

export async function getPartnerById(
  id: string,
  requestingUserId: string,
  requestingUserRole: UserRole,
  userPartnerId?: string | null
) {
  // Partners can only access their own partner record
  if (requestingUserRole === UserRole.PARTNER && userPartnerId !== id) {
    throw new ForbiddenError('You can only access your own partner data');
  }

  const partner = await prisma.partner.findUnique({
    where: { id },
  });

  if (!partner) {
    throw new NotFoundError('Partner not found');
  }

  return partner;
}

export async function createPartner(input: CreatePartnerInput, requestingUserId: string) {
  const partner = await prisma.partner.create({
    data: {
      name: input.name,
      tradeName: input.tradeName,
      description: input.description,
      responsibleName: input.responsibleName,
      email: input.email,
      phone: input.phone,
      whatsapp: input.whatsapp,
      address: input.address,
      logoUrl: input.logoUrl,
      status: input.status || PartnerStatus.ACTIVE,
    },
  });

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'CREATE',
    entityName: 'Partner',
    entityId: partner.id,
    changes: { created: partner },
  });

  return partner;
}

export async function updatePartner(
  id: string,
  input: UpdatePartnerInput,
  requestingUserId: string
) {
  const existingPartner = await prisma.partner.findUnique({ where: { id } });

  if (!existingPartner) {
    throw new NotFoundError('Partner not found');
  }

  const partner = await prisma.partner.update({
    where: { id },
    data: input,
  });

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'UPDATE',
    entityName: 'Partner',
    entityId: partner.id,
    changes: { before: existingPartner, after: partner },
  });

  return partner;
}

export async function deletePartner(id: string, requestingUserId: string) {
  const partner = await prisma.partner.findUnique({ where: { id } });

  if (!partner) {
    throw new NotFoundError('Partner not found');
  }

  // Check if partner has associated rewards
  const rewardsCount = await prisma.reward.count({
    where: { partnerId: id },
  });

  if (rewardsCount > 0) {
    throw new BadRequestError(
      'Cannot delete partner with associated rewards. Please delete or reassign rewards first.'
    );
  }

  await prisma.partner.delete({ where: { id } });

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'DELETE',
    entityName: 'Partner',
    entityId: id,
    changes: { deleted: partner },
  });
}
