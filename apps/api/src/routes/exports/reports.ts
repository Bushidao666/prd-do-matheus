/**
 * Export Reports Route
 * GET /api/exports/report
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { PrismaClient, Prisma } from '@prisma/client';
import * as XLSX from 'xlsx';
import { resolve } from 'path';
import { tmpdir } from 'os';
import { createHash } from 'crypto';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';

const prisma = new PrismaClient();

interface ExportQuery {
  type: 'all' | 'users' | 'ledger' | 'redemptions' | 'rewards';
  dateFrom?: string;
  dateTo?: string;
  userId?: string;
  status?: string;
  partnerId?: string;
  skipCache?: string;
}

interface CacheEntry {
  hash: string;
  path: string;
  timestamp: number;
}

const CACHE_DIR = resolve(tmpdir(), '.report-cache');
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes

/**
 * Format date to PT-BR
 */
function formatDate(date: Date | null | undefined): string {
  if (!date) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

/**
 * Format currency/points
 */
function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '0';
  return new Intl.NumberFormat('pt-BR').format(value);
}

/**
 * Generate cache key
 */
function generateCacheKey(query: ExportQuery): string {
  const hash = createHash('md5');
  hash.update(JSON.stringify(query));
  return hash.digest('hex');
}

/**
 * Check cache
 */
async function getCachedReport(query: ExportQuery): Promise<string | null> {
  if (query.skipCache === 'true') {
    return null;
  }

  try {
    if (!existsSync(CACHE_DIR)) {
      return null;
    }

    const cacheKey = generateCacheKey(query);
    const cachePath = resolve(CACHE_DIR, `${cacheKey}.xlsx`);
    const cacheMetaPath = resolve(CACHE_DIR, `${cacheKey}.json`);

    if (!existsSync(cachePath) || !existsSync(cacheMetaPath)) {
      return null;
    }

    const metaContent = await readFile(cacheMetaPath, 'utf-8');
    const meta: CacheEntry = JSON.parse(metaContent);

    const now = Date.now();
    if (now - meta.timestamp > CACHE_DURATION) {
      return null;
    }

    return cachePath;
  } catch (error) {
    return null;
  }
}

/**
 * Save to cache
 */
async function cacheReport(query: ExportQuery, filePath: string): Promise<void> {
  try {
    if (!existsSync(CACHE_DIR)) {
      await mkdir(CACHE_DIR, { recursive: true });
    }

    const cacheKey = generateCacheKey(query);
    const cachePath = resolve(CACHE_DIR, `${cacheKey}.xlsx`);
    const cacheMetaPath = resolve(CACHE_DIR, `${cacheKey}.json`);

    const fileContent = await readFile(filePath);
    await writeFile(cachePath, fileContent);

    const meta: CacheEntry = {
      hash: cacheKey,
      path: cachePath,
      timestamp: Date.now(),
    };
    await writeFile(cacheMetaPath, JSON.stringify(meta));
  } catch (error) {
    console.warn('Failed to cache report:', error);
  }
}

/**
 * Export users
 */
async function exportUsers(query: ExportQuery): Promise<any[]> {
  const where: Prisma.UserWhereInput = {};

  if (query.partnerId) {
    where.partnerId = query.partnerId;
  }

  const users = await prisma.user.findMany({
    where,
    include: {
      partner: true,
      _count: {
        select: {
          ledgerEntries: true,
          redemptions: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return users.map((user) => ({
    'ID': user.id,
    'Nome': user.name,
    'CPF': user.cpf,
    'Email': user.email,
    'Telefone': user.phone || '',
    'Endereço': user.address || '',
    'Função': user.role,
    'Status': user.status,
    'Parceiro': user.partner?.name || '',
    'Movimentações': user._count.ledgerEntries,
    'Resgates': user._count.redemptions,
    'Criado em': formatDate(user.createdAt),
    'Atualizado em': formatDate(user.updatedAt),
  }));
}

/**
 * Export ledger
 */
async function exportLedger(query: ExportQuery): Promise<any[]> {
  const where: Prisma.LedgerEntryWhereInput = {};

  if (query.userId) {
    where.userId = query.userId;
  }

  if (query.dateFrom || query.dateTo) {
    where.createdAt = {};
    if (query.dateFrom) {
      where.createdAt.gte = new Date(query.dateFrom);
    }
    if (query.dateTo) {
      where.createdAt.lte = new Date(query.dateTo);
    }
  }

  const entries = await prisma.ledgerEntry.findMany({
    where,
    include: {
      user: true,
      createdBy: true,
      redemption: {
        include: { reward: true },
      },
      importBatch: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return entries.map((entry) => ({
    'ID': entry.id,
    'Usuário': entry.user.name,
    'CPF': entry.user.cpf,
    'Tipo': entry.type,
    'Pontos': formatCurrency(entry.points),
    'Descrição': entry.description || '',
    'Referência Externa': entry.externalReference || '',
    'Resgate': entry.redemption ? entry.redemption.reward.name : '',
    'Lote': entry.importBatch?.id || '',
    'Criado por': entry.createdBy?.name || 'Sistema',
    'Data': formatDate(entry.createdAt),
  }));
}

/**
 * Export redemptions
 */
async function exportRedemptions(query: ExportQuery): Promise<any[]> {
  const where: Prisma.RedemptionWhereInput = {};

  if (query.userId) {
    where.userId = query.userId;
  }

  if (query.partnerId) {
    where.partnerId = query.partnerId;
  }

  if (query.status) {
    where.status = query.status as any;
  }

  if (query.dateFrom || query.dateTo) {
    where.requestedAt = {};
    if (query.dateFrom) {
      where.requestedAt.gte = new Date(query.dateFrom);
    }
    if (query.dateTo) {
      where.requestedAt.lte = new Date(query.dateTo);
    }
  }

  const redemptions = await prisma.redemption.findMany({
    where,
    include: {
      user: true,
      reward: true,
      partner: true,
    },
    orderBy: { requestedAt: 'desc' },
  });

  return redemptions.map((redemption) => ({
    'ID': redemption.id,
    'Usuário': redemption.user.name,
    'CPF': redemption.user.cpf,
    'Recompensa': redemption.reward.name,
    'Parceiro': redemption.partner.name,
    'Quantidade': redemption.quantity,
    'Pontos': formatCurrency(redemption.totalPoints),
    'Status': redemption.status,
    'Canal': redemption.dispatchChannel || '',
    'Notas': redemption.notes || '',
    'Solicitado em': formatDate(redemption.requestedAt),
    'Aprovado em': formatDate(redemption.approvedAt),
    'Enviado em': formatDate(redemption.dispatchedAt),
  }));
}

/**
 * Export rewards
 */
async function exportRewards(query: ExportQuery): Promise<any[]> {
  const where: Prisma.RewardWhereInput = {};

  if (query.partnerId) {
    where.partnerId = query.partnerId;
  }

  if (query.status) {
    where.status = query.status as any;
  }

  const rewards = await prisma.reward.findMany({
    where,
    include: {
      partner: true,
      _count: {
        select: { redemptions: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return rewards.map((reward) => ({
    'ID': reward.id,
    'Nome': reward.name,
    'Descrição': reward.description || '',
    'Categoria': reward.category || '',
    'Parceiro': reward.partner.name,
    'Custo': formatCurrency(reward.pointsCost),
    'Estoque': reward.stock || 'Ilimitado',
    'Status': reward.status,
    'Resgates': reward._count.redemptions,
    'Criado em': formatDate(reward.createdAt),
  }));
}

export async function exportReportsRoutes(fastify: FastifyInstance) {
  /**
   * GET /api/exports/report
   * Export report as XLSX
   */
  fastify.get<{ Querystring: ExportQuery }>('/report', async (request: FastifyRequest<{ Querystring: ExportQuery }>, reply: FastifyReply) => {
    try {
      const query = request.query;

      if (!query.type) {
        return reply.code(400).send({
          success: false,
          error: 'Missing required parameter: type',
        });
      }

      // Check cache
      const cachedPath = await getCachedReport(query);
      if (cachedPath) {
        const fileContent = await readFile(cachedPath);
        reply.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        reply.header('Content-Disposition', `attachment; filename="report-${Date.now()}.xlsx"`);
        return reply.send(fileContent);
      }

      // Generate report
      const workbook = XLSX.utils.book_new();

      if (query.type === 'all' || query.type === 'users') {
        const usersData = await exportUsers(query);
        const usersSheet = XLSX.utils.json_to_sheet(usersData);
        XLSX.utils.book_append_sheet(workbook, usersSheet, 'Usuários');
      }

      if (query.type === 'all' || query.type === 'ledger') {
        const ledgerData = await exportLedger(query);
        const ledgerSheet = XLSX.utils.json_to_sheet(ledgerData);
        XLSX.utils.book_append_sheet(workbook, ledgerSheet, 'Movimentações');
      }

      if (query.type === 'all' || query.type === 'redemptions') {
        const redemptionsData = await exportRedemptions(query);
        const redemptionsSheet = XLSX.utils.json_to_sheet(redemptionsData);
        XLSX.utils.book_append_sheet(workbook, redemptionsSheet, 'Resgates');
      }

      if (query.type === 'all' || query.type === 'rewards') {
        const rewardsData = await exportRewards(query);
        const rewardsSheet = XLSX.utils.json_to_sheet(rewardsData);
        XLSX.utils.book_append_sheet(workbook, rewardsSheet, 'Recompensas');
      }

      // Write to temp file
      const tempPath = resolve(tmpdir(), `report-${Date.now()}.xlsx`);
      XLSX.writeFile(workbook, tempPath);

      // Cache the report
      await cacheReport(query, tempPath);

      // Audit log
      const userId = (request as any).user?.id;
      await prisma.auditLog.create({
        data: {
          actorId: userId || null,
          actorType: userId ? 'USER' : 'SYSTEM',
          action: 'EXPORT',
          entityName: 'Report',
          metadata: {
            type: query.type,
            filters: query,
          },
        },
      });

      // Send file
      const fileContent = await readFile(tempPath);
      reply.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      reply.header('Content-Disposition', `attachment; filename="report-${Date.now()}.xlsx"`);
      return reply.send(fileContent);

    } catch (error: any) {
      console.error('Export error:', error);
      return reply.code(500).send({
        success: false,
        error: error.message,
      });
    }
  });
}
