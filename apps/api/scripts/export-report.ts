#!/usr/bin/env tsx

/**
 * Export Report Script
 *
 * Exports comprehensive reports from the database as multi-sheet XLSX files.
 *
 * Usage:
 *   tsx scripts/export-report.ts --type all --output report.xlsx
 *   tsx scripts/export-report.ts --type users --output users.xlsx
 *   tsx scripts/export-report.ts --type ledger --from 2024-01-01 --to 2024-12-31
 *   tsx scripts/export-report.ts --type redemptions --status COMPLETED
 *   tsx scripts/export-report.ts --type rewards --partner <partnerId>
 *
 * Features:
 * - Multiple sheets (Users, Ledger, Redemptions, Rewards)
 * - Filters: dateFrom, dateTo, userId, status, partnerId
 * - Headers in PT-BR
 * - Date/currency formatting
 * - Cache support (15min) to avoid regeneration
 */

import { Command } from 'commander';
import { PrismaClient, Prisma } from '@prisma/client';
import * as XLSX from 'xlsx';
import { resolve } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { createHash } from 'crypto';
import { readFile, writeFile, stat } from 'fs/promises';

const prisma = new PrismaClient();

interface ExportOptions {
  type: 'all' | 'users' | 'ledger' | 'redemptions' | 'rewards';
  output: string;
  dateFrom?: string;
  dateTo?: string;
  userId?: string;
  status?: string;
  partnerId?: string;
  skipCache?: boolean;
}

interface CacheEntry {
  hash: string;
  path: string;
  timestamp: number;
}

const CACHE_DIR = resolve(process.cwd(), '.cache');
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes

/**
 * Generates cache key from export options
 */
function generateCacheKey(options: ExportOptions): string {
  const hash = createHash('md5');
  hash.update(JSON.stringify(options));
  return hash.digest('hex');
}

/**
 * Checks if cache is valid and returns cached file path
 */
async function getCachedReport(options: ExportOptions): Promise<string | null> {
  if (options.skipCache) {
    return null;
  }

  try {
    const cacheKey = generateCacheKey(options);
    const cachePath = resolve(CACHE_DIR, `${cacheKey}.xlsx`);
    const cacheMetaPath = resolve(CACHE_DIR, `${cacheKey}.json`);

    if (!existsSync(cachePath) || !existsSync(cacheMetaPath)) {
      return null;
    }

    const metaContent = await readFile(cacheMetaPath, 'utf-8');
    const meta: CacheEntry = JSON.parse(metaContent);

    // Check if cache is still valid
    const now = Date.now();
    if (now - meta.timestamp > CACHE_DURATION) {
      return null;
    }

    console.log('Found cached report (age: ' + Math.round((now - meta.timestamp) / 1000) + 's)');
    return cachePath;

  } catch (error) {
    return null;
  }
}

/**
 * Saves report to cache
 */
async function cacheReport(options: ExportOptions, filePath: string): Promise<void> {
  try {
    if (!existsSync(CACHE_DIR)) {
      mkdirSync(CACHE_DIR, { recursive: true });
    }

    const cacheKey = generateCacheKey(options);
    const cachePath = resolve(CACHE_DIR, `${cacheKey}.xlsx`);
    const cacheMetaPath = resolve(CACHE_DIR, `${cacheKey}.json`);

    // Copy report to cache
    const fileContent = await readFile(filePath);
    await writeFile(cachePath, fileContent);

    // Save metadata
    const meta: CacheEntry = {
      hash: cacheKey,
      path: cachePath,
      timestamp: Date.now(),
    };
    await writeFile(cacheMetaPath, JSON.stringify(meta, null, 2));

    console.log('Report cached successfully');
  } catch (error) {
    console.warn('Failed to cache report:', error);
  }
}

/**
 * Formats date to PT-BR format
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
 * Formats currency (points) to PT-BR format
 */
function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '0';
  return new Intl.NumberFormat('pt-BR').format(value);
}

/**
 * Exports users data
 */
async function exportUsers(options: ExportOptions): Promise<any[]> {
  console.log('Exporting users...');

  const where: Prisma.UserWhereInput = {};

  if (options.partnerId) {
    where.partnerId = options.partnerId;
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

  console.log(`Found ${users.length} users`);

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
 * Exports ledger entries data
 */
async function exportLedger(options: ExportOptions): Promise<any[]> {
  console.log('Exporting ledger entries...');

  const where: Prisma.LedgerEntryWhereInput = {};

  if (options.userId) {
    where.userId = options.userId;
  }

  if (options.dateFrom || options.dateTo) {
    where.createdAt = {};
    if (options.dateFrom) {
      where.createdAt.gte = new Date(options.dateFrom);
    }
    if (options.dateTo) {
      where.createdAt.lte = new Date(options.dateTo);
    }
  }

  const entries = await prisma.ledgerEntry.findMany({
    where,
    include: {
      user: true,
      createdBy: true,
      redemption: {
        include: {
          reward: true,
        },
      },
      importBatch: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  console.log(`Found ${entries.length} ledger entries`);

  return entries.map((entry) => ({
    'ID': entry.id,
    'Usuário': entry.user.name,
    'CPF': entry.user.cpf,
    'Tipo': entry.type,
    'Pontos': formatCurrency(entry.points),
    'Descrição': entry.description || '',
    'Referência Externa': entry.externalReference || '',
    'Resgate': entry.redemption ? entry.redemption.reward.name : '',
    'Lote de Importação': entry.importBatch?.id || '',
    'Criado por': entry.createdBy?.name || 'Sistema',
    'Data': formatDate(entry.createdAt),
  }));
}

/**
 * Exports redemptions data
 */
async function exportRedemptions(options: ExportOptions): Promise<any[]> {
  console.log('Exporting redemptions...');

  const where: Prisma.RedemptionWhereInput = {};

  if (options.userId) {
    where.userId = options.userId;
  }

  if (options.partnerId) {
    where.partnerId = options.partnerId;
  }

  if (options.status) {
    where.status = options.status as any;
  }

  if (options.dateFrom || options.dateTo) {
    where.requestedAt = {};
    if (options.dateFrom) {
      where.requestedAt.gte = new Date(options.dateFrom);
    }
    if (options.dateTo) {
      where.requestedAt.lte = new Date(options.dateTo);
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

  console.log(`Found ${redemptions.length} redemptions`);

  return redemptions.map((redemption) => ({
    'ID': redemption.id,
    'Usuário': redemption.user.name,
    'CPF': redemption.user.cpf,
    'Recompensa': redemption.reward.name,
    'Parceiro': redemption.partner.name,
    'Quantidade': redemption.quantity,
    'Total de Pontos': formatCurrency(redemption.totalPoints),
    'Status': redemption.status,
    'Canal de Envio': redemption.dispatchChannel || '',
    'Notas': redemption.notes || '',
    'Razão de Cancelamento': redemption.cancellationReason || '',
    'Solicitado em': formatDate(redemption.requestedAt),
    'Aprovado em': formatDate(redemption.approvedAt),
    'Enviado em': formatDate(redemption.dispatchedAt),
  }));
}

/**
 * Exports rewards data
 */
async function exportRewards(options: ExportOptions): Promise<any[]> {
  console.log('Exporting rewards...');

  const where: Prisma.RewardWhereInput = {};

  if (options.partnerId) {
    where.partnerId = options.partnerId;
  }

  if (options.status) {
    where.status = options.status as any;
  }

  const rewards = await prisma.reward.findMany({
    where,
    include: {
      partner: true,
      _count: {
        select: {
          redemptions: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  console.log(`Found ${rewards.length} rewards`);

  return rewards.map((reward) => ({
    'ID': reward.id,
    'Nome': reward.name,
    'Descrição': reward.description || '',
    'Categoria': reward.category || '',
    'Parceiro': reward.partner.name,
    'Custo em Pontos': formatCurrency(reward.pointsCost),
    'Estoque': reward.stock || 'Ilimitado',
    'Status': reward.status,
    'Resgates': reward._count.redemptions,
    'Criado em': formatDate(reward.createdAt),
    'Atualizado em': formatDate(reward.updatedAt),
  }));
}

/**
 * Main export function
 */
async function exportReport(options: ExportOptions): Promise<void> {
  console.log('Starting report export...');
  console.log(`Type: ${options.type}`);
  console.log(`Output: ${options.output}`);

  // Check cache
  const cachedPath = await getCachedReport(options);
  if (cachedPath) {
    console.log(`Using cached report: ${cachedPath}`);
    // Copy cached file to output
    const cachedContent = await readFile(cachedPath);
    await writeFile(options.output, cachedContent);
    console.log(`Report copied to: ${options.output}`);
    return;
  }

  const workbook = XLSX.utils.book_new();

  // Export based on type
  if (options.type === 'all' || options.type === 'users') {
    const usersData = await exportUsers(options);
    const usersSheet = XLSX.utils.json_to_sheet(usersData);
    XLSX.utils.book_append_sheet(workbook, usersSheet, 'Usuários');
  }

  if (options.type === 'all' || options.type === 'ledger') {
    const ledgerData = await exportLedger(options);
    const ledgerSheet = XLSX.utils.json_to_sheet(ledgerData);
    XLSX.utils.book_append_sheet(workbook, ledgerSheet, 'Movimentações');
  }

  if (options.type === 'all' || options.type === 'redemptions') {
    const redemptionsData = await exportRedemptions(options);
    const redemptionsSheet = XLSX.utils.json_to_sheet(redemptionsData);
    XLSX.utils.book_append_sheet(workbook, redemptionsSheet, 'Resgates');
  }

  if (options.type === 'all' || options.type === 'rewards') {
    const rewardsData = await exportRewards(options);
    const rewardsSheet = XLSX.utils.json_to_sheet(rewardsData);
    XLSX.utils.book_append_sheet(workbook, rewardsSheet, 'Recompensas');
  }

  // Write file
  XLSX.writeFile(workbook, options.output);
  console.log(`\nReport generated successfully: ${options.output}`);

  // Cache the report
  await cacheReport(options, options.output);

  // Create audit log
  await prisma.auditLog.create({
    data: {
      actorType: 'SYSTEM',
      action: 'EXPORT',
      entityName: 'Report',
      metadata: {
        type: options.type,
        output: options.output,
        filters: {
          dateFrom: options.dateFrom,
          dateTo: options.dateTo,
          userId: options.userId,
          status: options.status,
          partnerId: options.partnerId,
        },
      },
    },
  });
}

// CLI setup
const program = new Command();

program
  .name('export-report')
  .description('Export comprehensive reports from the database')
  .version('1.0.0')
  .requiredOption('-t, --type <type>', 'Report type: all, users, ledger, redemptions, rewards')
  .requiredOption('-o, --output <path>', 'Output file path (XLSX)')
  .option('--from <date>', 'Filter: start date (YYYY-MM-DD)')
  .option('--to <date>', 'Filter: end date (YYYY-MM-DD)')
  .option('-u, --user-id <userId>', 'Filter: user ID')
  .option('-s, --status <status>', 'Filter: status')
  .option('-p, --partner-id <partnerId>', 'Filter: partner ID')
  .option('--skip-cache', 'Skip cache and regenerate report')
  .helpOption('-h, --help', 'Display help for command')
  .action(async (options) => {
    try {
      const exportOptions: ExportOptions = {
        type: options.type,
        output: resolve(options.output),
        dateFrom: options.from,
        dateTo: options.to,
        userId: options.userId,
        status: options.status,
        partnerId: options.partnerId,
        skipCache: options.skipCache || false,
      };

      await exportReport(exportOptions);
      await prisma.$disconnect();
      process.exit(0);
    } catch (error: any) {
      console.error('\nError:', error.message);
      await prisma.$disconnect();
      process.exit(1);
    }
  });

program.parse();
