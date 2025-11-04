import { UserRole, UserStatus, AuditActorType, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import {
  NotFoundError,
  ForbiddenError,
  ConflictError,
  BadRequestError,
} from '../../lib/errors.js';
import { hashPassword } from '../auth/password.js';
import { createAuditLog } from '../../lib/audit.js';

interface ListUsersQuery {
  role?: UserRole;
  status?: UserStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}

interface CreateUserInput {
  name: string;
  cpf: string;
  email: string;
  password: string; // SECURITY FIX: Accept plain password, hash server-side
  phone?: string;
  address?: string;
  role?: UserRole;
  status?: UserStatus;
}

interface UpdateUserInput {
  name?: string;
  cpf?: string;
  email?: string;
  password?: string; // SECURITY FIX: Accept plain password, hash server-side
  phone?: string;
  address?: string;
  role?: UserRole;
  status?: UserStatus;
}

export async function listUsers(query: ListUsersQuery, requestingUserId: string) {
  const page = query.page || 1;
  const pageSize = Math.min(query.pageSize || 20, 100);
  const skip = (page - 1) * pageSize;

  // Fixed: Replaced 'any' with proper Prisma.UserWhereInput type for type safety
  const where: Prisma.UserWhereInput = {};

  if (query.role) {
    where.role = query.role;
  }

  if (query.status) {
    where.status = query.status;
  }

  // SECURITY FIX: Removed CPF from partial search to prevent PII enumeration (LGPD compliance)
  // CPF can only be searched with exact match via dedicated endpoint
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { email: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        cpf: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        passwordHash: false, // SECURITY FIX P2-2: Explicitly exclude password hash
      },
      skip,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return {
    data: users,
    meta: {
      total,
      page,
      pageSize,
      totalPages,
    },
  };
}

export async function getUserById(
  id: string,
  requestingUserId: string,
  requestingUserRole: UserRole
) {
  // Non-admin users can only access their own data
  if (requestingUserRole !== UserRole.ADMIN && requestingUserId !== id) {
    throw new ForbiddenError('You can only access your own user data');
  }

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      cpf: true,
      email: true,
      phone: true,
      address: true,
      role: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      passwordHash: false, // SECURITY FIX P2-2: Explicitly exclude password hash
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return user;
}

export async function createUser(input: CreateUserInput, requestingUserId: string) {
  // SECURITY FIX P0-1 & P1-3: Always hash password server-side with bcrypt
  // NEVER accept pre-hashed passwords from client
  const passwordHash = await hashPassword(input.password);

  // FIX P0-2: Use try-catch to handle unique constraint violations from database
  // This prevents race condition where two concurrent requests could both pass the duplicate check
  // and attempt to create users with same email/CPF
  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        cpf: input.cpf,
        email: input.email,
        passwordHash,
        phone: input.phone,
        address: input.address,
        role: input.role || UserRole.MEMBER,
        status: input.status || UserStatus.ACTIVE,
      },
      select: {
        id: true,
        name: true,
        cpf: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        passwordHash: false, // SECURITY FIX P2-2: Explicitly exclude password hash
      },
    });

    await createAuditLog({
      actorId: requestingUserId,
      actorType: AuditActorType.USER,
      action: 'CREATE',
      entityName: 'User',
      entityId: user.id,
      changes: { created: user },
    });

    return user;
  } catch (error: any) {
    // Handle unique constraint violation (P2002)
    if (error.code === 'P2002') {
      const field = error.meta?.target?.[0];
      if (field === 'email') {
        throw new ConflictError('Email already registered');
      }
      if (field === 'cpf') {
        throw new ConflictError('CPF already registered');
      }
      throw new ConflictError('User already exists');
    }
    throw error;
  }
}

export async function updateUser(
  id: string,
  input: UpdateUserInput,
  requestingUserId: string
) {
  const existingUser = await prisma.user.findUnique({ where: { id } });

  if (!existingUser) {
    throw new NotFoundError('User not found');
  }

  // SECURITY FIX P0-1 & P1-3: Always hash password server-side if provided
  // NEVER accept pre-hashed passwords from client
  let passwordHash: string | undefined;
  if (input.password) {
    passwordHash = await hashPassword(input.password);
  }

  // FIX P0-2: Rely on database unique constraints instead of check-then-act pattern
  // Use try-catch to handle unique constraint violations atomically
  try {
    // Fixed P2-1: Replaced 'any' with proper Prisma.UserUpdateInput type for type safety
    const updateData: Prisma.UserUpdateInput = { ...input };
    // Remove password from updateData (we handle it separately as passwordHash)
    delete (updateData as any).password;
    if (passwordHash) {
      updateData.passwordHash = passwordHash;
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        cpf: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        passwordHash: false, // SECURITY FIX P2-2: Explicitly exclude password hash
      },
    });

    await createAuditLog({
      actorId: requestingUserId,
      actorType: AuditActorType.USER,
      action: 'UPDATE',
      entityName: 'User',
      entityId: user.id,
      changes: { before: existingUser, after: user },
    });

    return user;
  } catch (error: any) {
    // Handle unique constraint violation (P2002)
    if (error.code === 'P2002') {
      const field = error.meta?.target?.[0];
      if (field === 'email') {
        throw new ConflictError('Email already in use');
      }
      if (field === 'cpf') {
        throw new ConflictError('CPF already in use');
      }
      throw new ConflictError('Unique constraint violation');
    }
    throw error;
  }
}

export async function deleteUser(id: string, requestingUserId: string) {
  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  await prisma.user.delete({ where: { id } });

  await createAuditLog({
    actorId: requestingUserId,
    actorType: AuditActorType.USER,
    action: 'DELETE',
    entityName: 'User',
    entityId: id,
    changes: { deleted: user },
  });
}
