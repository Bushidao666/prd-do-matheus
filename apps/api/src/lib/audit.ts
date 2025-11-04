import { prisma } from './prisma.js';
import { AuditActorType } from '@prisma/client';

interface AuditLogData {
  actorId?: string;
  actorType: AuditActorType;
  action: string;
  entityName: string;
  entityId?: string;
  changes?: Record<string, any>;
  metadata?: Record<string, any>;
}

export async function createAuditLog(data: AuditLogData) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: data.actorId,
        actorType: data.actorType,
        action: data.action,
        entityName: data.entityName,
        entityId: data.entityId,
        changes: data.changes || {},
        metadata: data.metadata || {},
      },
    });
  } catch (error) {
    // Log error but don't fail the operation
    console.error('Failed to create audit log:', error);
  }
}
