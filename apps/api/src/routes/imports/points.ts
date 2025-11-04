/**
 * Import Points Route
 * POST /api/imports/points
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { writeFile, unlink } from 'fs/promises';
import { resolve } from 'path';
import { tmpdir } from 'os';
import { parseFile, generateErrorReport, generateFileHash, normalizeRows } from '../../../scripts/lib/file-parser.js';
import { validateRequired, validatePositiveNumber } from '../../../scripts/lib/validators.js';

const prisma = new PrismaClient();

interface ImportError {
  row: number;
  field?: string;
  error: string;
  data?: any;
}

interface PointsImportRow {
  user_id?: string;
  userId?: string;
  cpf?: string;
  email?: string;
  pontos?: string | number;
  points?: string | number;
  amount?: string | number;
  descricao?: string;
  description?: string;
  referencia_externa?: string;
  external_reference?: string;
  externalReference?: string;
}

interface ImportPointsBody {
  dryRun?: boolean;
}

export async function importPointsRoutes(fastify: FastifyInstance) {
  /**
   * POST /api/imports/points
   * Upload and import points from CSV/XLSX
   */
  fastify.post<{ Querystring: ImportPointsBody }>('/points', async (request: FastifyRequest<{ Querystring: ImportPointsBody }>, reply: FastifyReply) => {
    const data = await request.file();
    const dryRun = request.query.dryRun === true || request.query.dryRun === 'true';

    if (!data) {
      return reply.code(400).send({
        success: false,
        error: 'No file uploaded',
      });
    }

    // Validate file type
    const filename = data.filename;
    const extension = filename.split('.').pop()?.toLowerCase();

    if (!['csv', 'xlsx', 'xls'].includes(extension || '')) {
      return reply.code(400).send({
        success: false,
        error: 'Invalid file type. Supported formats: CSV, XLSX, XLS',
      });
    }

    // Save uploaded file temporarily
    const tempPath = resolve(tmpdir(), `import-points-${Date.now()}.${extension}`);

    try {
      const buffer = await data.toBuffer();
      await writeFile(tempPath, buffer);

      // Generate file hash
      const fileHash = await generateFileHash(tempPath);

      // Check if file was already imported (skip in dry-run)
      if (!dryRun) {
        const existingImport = await prisma.importBatch.findFirst({
          where: { fileHash, type: 'POINTS' },
        });

        if (existingImport) {
          return reply.code(409).send({
            success: false,
            error: 'This file has already been imported',
            importBatchId: existingImport.id,
            importedAt: existingImport.createdAt,
          });
        }
      }

      // Parse file
      const rawRows = await parseFile(tempPath);
      const rows = normalizeRows(rawRows);

      if (rows.length === 0) {
        return reply.code(400).send({
          success: false,
          error: 'File is empty or has no valid data',
        });
      }

      // Get user ID from auth (if available)
      const userId = (request as any).user?.id;

      // Create import batch (only in live mode)
      let importBatch: any = null;
      if (!dryRun) {
        importBatch = await prisma.importBatch.create({
          data: {
            type: 'POINTS',
            status: 'PROCESSING',
            originalFile: filename,
            fileHash,
            totalRows: rows.length,
            processedRows: 0,
            failedRows: 0,
            createdById: userId,
          },
        });
      }

      const errors: ImportError[] = [];
      let processedCount = 0;
      let failedCount = 0;
      let skippedCount = 0;
      let totalPoints = 0;

      // Process each row
      for (let i = 0; i < rows.length; i++) {
        const rowNum = i + 2;
        const row = rows[i] as PointsImportRow;

        try {
          const userIdField = row.user_id || row.userId;
          const cpf = row.cpf;
          const email = row.email;
          const points = row.pontos || row.points || row.amount;
          const description = row.descricao || row.description;
          const externalReference = row.referencia_externa || row.external_reference || row.externalReference;

          // Validate
          if (!userIdField && !cpf && !email) {
            errors.push({
              row: rowNum,
              field: 'user_id/cpf/email',
              error: 'Pelo menos um identificador de usuário é obrigatório',
              data: row,
            });
            failedCount++;
            continue;
          }

          if (!validateRequired(points)) {
            errors.push({ row: rowNum, field: 'pontos', error: 'Campo obrigatório', data: row });
            failedCount++;
            continue;
          }

          if (!validatePositiveNumber(points)) {
            errors.push({ row: rowNum, field: 'pontos', error: 'Deve ser um número positivo', data: row });
            failedCount++;
            continue;
          }

          if (!validateRequired(description)) {
            errors.push({ row: rowNum, field: 'descricao', error: 'Campo obrigatório', data: row });
            failedCount++;
            continue;
          }

          // Find user
          let user = null;
          if (userIdField) {
            user = await prisma.user.findUnique({ where: { id: userIdField } });
          }
          if (!user && cpf) {
            user = await prisma.user.findUnique({ where: { cpf: cpf.replace(/\D/g, '') } });
          }
          if (!user && email) {
            user = await prisma.user.findUnique({ where: { email } });
          }

          if (!user) {
            errors.push({
              row: rowNum,
              error: 'Usuário não encontrado',
              data: row,
            });
            failedCount++;
            continue;
          }

          // Check for duplicate external reference
          if (externalReference) {
            const existingEntry = await prisma.ledgerEntry.findUnique({
              where: { externalReference },
            });

            if (existingEntry) {
              errors.push({
                row: rowNum,
                field: 'external_reference',
                error: 'Referência externa já existe (duplicada)',
                data: row,
              });
              skippedCount++;
              continue;
            }
          }

          const pointsValue = Number(points);

          // In dry-run mode, just validate
          if (dryRun) {
            processedCount++;
            totalPoints += pointsValue;
            continue;
          }

          // Create ledger entry
          // FIX P0-BLOCKER: Use EARN instead of CREDIT
          await prisma.ledgerEntry.create({
            data: {
              userId: user.id,
              type: 'EARN',
              points: pointsValue,
              description: description!,
              externalReference: externalReference || null,
              importBatchId: importBatch.id,
              createdById: userId,
              metadata: {
                source: 'import',
                batchId: importBatch.id,
                rowNumber: rowNum,
              },
            },
          });

          // Audit log
          await prisma.auditLog.create({
            data: {
              actorId: userId || null,
              actorType: userId ? 'USER' : 'SYSTEM',
              action: 'CREATE',
              entityName: 'LedgerEntry',
              entityId: user.id,
              metadata: {
                source: 'import',
                batchId: importBatch?.id,
                rowNumber: rowNum,
                points: pointsValue,
              },
            },
          });

          processedCount++;
          totalPoints += pointsValue;

        } catch (error: any) {
          errors.push({
            row: rowNum,
            error: error.message || 'Erro desconhecido',
            data: row,
          });
          failedCount++;
        }
      }

      // Generate error report if needed
      let errorReportUrl: string | null = null;
      if (errors.length > 0) {
        const errorReportPath = tempPath.replace(/\.(csv|xlsx?)$/i, '_errors.xlsx');
        generateErrorReport(errors, errorReportPath);
        errorReportUrl = errorReportPath;
      }

      // Update import batch (only in live mode)
      if (!dryRun && importBatch) {
        await prisma.importBatch.update({
          where: { id: importBatch.id },
          data: {
            status: failedCount === rows.length ? 'FAILED' : 'COMPLETED',
            processedRows: processedCount,
            failedRows: failedCount,
            errorReportUrl,
            processedAt: new Date(),
            summary: {
              total: rows.length,
              processed: processedCount,
              failed: failedCount,
              skipped: skippedCount,
              totalPoints,
              hasErrors: errors.length > 0,
            },
          },
        });
      }

      // Cleanup temp file
      await unlink(tempPath).catch(() => {});

      return reply.send({
        success: true,
        dryRun,
        importBatchId: importBatch?.id,
        summary: {
          total: rows.length,
          processed: processedCount,
          failed: failedCount,
          skipped: skippedCount,
          totalPoints,
        },
        errorReportUrl: errorReportUrl || undefined,
      });

    } catch (error: any) {
      // Cleanup temp file
      await unlink(tempPath).catch(() => {});

      return reply.code(500).send({
        success: false,
        error: error.message,
      });
    }
  });
}
