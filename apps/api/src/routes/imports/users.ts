/**
 * Import Users Route
 * POST /api/imports/users
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { writeFile, unlink } from 'fs/promises';
import { resolve } from 'path';
import { tmpdir } from 'os';
import { parseFile, generateErrorReport, generateFileHash, normalizeRows } from '../../../scripts/lib/file-parser.js';
import { validateCPF, validateEmail, validateRequired, stripCPF, normalizePhone } from '../../../scripts/lib/validators.js';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

interface ImportError {
  row: number;
  field?: string;
  error: string;
  data?: any;
}

interface UserImportRow {
  nome?: string;
  name?: string;
  cpf?: string;
  email?: string;
  telefone?: string;
  phone?: string;
  endereco?: string;
  address?: string;
  senha?: string;
  password?: string;
  pontos_iniciais?: string | number;
  pontosIniciais?: string | number;
  initial_points?: string | number;
  initialPoints?: string | number;
}

export async function importUsersRoutes(fastify: FastifyInstance) {
  /**
   * POST /api/imports/users
   * Upload and import users from CSV/XLSX
   */
  fastify.post('/users', async (request: FastifyRequest, reply: FastifyReply) => {
    const data = await request.file();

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
    const tempPath = resolve(tmpdir(), `import-users-${Date.now()}.${extension}`);

    try {
      const buffer = await data.toBuffer();
      await writeFile(tempPath, buffer);

      // Generate file hash
      const fileHash = await generateFileHash(tempPath);

      // Check if file was already imported
      const existingImport = await prisma.importBatch.findFirst({
        where: { fileHash, type: 'USERS' },
      });

      if (existingImport) {
        return reply.code(409).send({
          success: false,
          error: 'This file has already been imported',
          importBatchId: existingImport.id,
          importedAt: existingImport.createdAt,
        });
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

      // Create import batch
      const importBatch = await prisma.importBatch.create({
        data: {
          type: 'USERS',
          status: 'PROCESSING',
          originalFile: filename,
          fileHash,
          totalRows: rows.length,
          processedRows: 0,
          failedRows: 0,
          createdById: userId,
        },
      });

      const errors: ImportError[] = [];
      let processedCount = 0;
      let createdCount = 0;
      let updatedCount = 0;
      let failedCount = 0;

      // Process each row
      for (let i = 0; i < rows.length; i++) {
        const rowNum = i + 2;
        const row = rows[i] as UserImportRow;

        try {
          const name = row.nome || row.name;
          const cpf = row.cpf;
          const email = row.email;
          const phone = row.telefone || row.phone;
          const address = row.endereco || row.address;
          const password = row.senha || row.password;
          const initialPoints = row.pontos_iniciais || row.pontosIniciais ||
                               row.initial_points || row.initialPoints;

          // Validate
          if (!validateRequired(name)) {
            errors.push({ row: rowNum, field: 'nome', error: 'Campo obrigatório', data: row });
            failedCount++;
            continue;
          }

          if (!validateRequired(cpf) || !validateCPF(cpf!)) {
            errors.push({ row: rowNum, field: 'cpf', error: 'CPF inválido', data: row });
            failedCount++;
            continue;
          }

          if (!validateRequired(email) || !validateEmail(email!)) {
            errors.push({ row: rowNum, field: 'email', error: 'Email inválido', data: row });
            failedCount++;
            continue;
          }

          const cleanCPF = stripCPF(cpf!);
          const normalizedPhone = phone ? normalizePhone(phone) : null;
          const finalPassword = password || 'senha123';
          const passwordHash = await bcrypt.hash(finalPassword, 10);

          // UPSERT
          const existingUser = await prisma.user.findUnique({
            where: { cpf: cleanCPF },
          });

          let userRecordId: string;
          let wasCreated = false;

          if (existingUser) {
            const updatedUser = await prisma.user.update({
              where: { id: existingUser.id },
              data: {
                name: name!,
                email: email!,
                phone: normalizedPhone,
                address: address || null,
                ...(password ? { passwordHash } : {}),
              },
            });
            userRecordId = updatedUser.id;
            updatedCount++;
          } else {
            const newUser = await prisma.user.create({
              data: {
                name: name!,
                cpf: cleanCPF,
                email: email!,
                passwordHash,
                phone: normalizedPhone,
                address: address || null,
                role: 'MEMBER',
                status: 'ACTIVE',
              },
            });
            userRecordId = newUser.id;
            createdCount++;
            wasCreated = true;
          }

          // Create initial points if specified
          // FIX P0-BLOCKER: Use EARN instead of CREDIT
          if (initialPoints && Number(initialPoints) > 0) {
            await prisma.ledgerEntry.create({
              data: {
                userId: userRecordId,
                type: 'EARN',
                points: Number(initialPoints),
                description: 'Pontos iniciais (importação)',
                importBatchId: importBatch.id,
                createdById: userId,
                metadata: {
                  source: 'import',
                  batchId: importBatch.id,
                },
              },
            });
          }

          // Audit log
          await prisma.auditLog.create({
            data: {
              actorId: userId || null,
              actorType: userId ? 'USER' : 'SYSTEM',
              action: wasCreated ? 'CREATE' : 'UPDATE',
              entityName: 'User',
              entityId: userRecordId,
              metadata: {
                source: 'import',
                batchId: importBatch.id,
                rowNumber: rowNum,
              },
            },
          });

          processedCount++;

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

      // Update import batch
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
            created: createdCount,
            updated: updatedCount,
            failed: failedCount,
            hasErrors: errors.length > 0,
          },
        },
      });

      // Cleanup temp file
      await unlink(tempPath).catch(() => {});

      return reply.send({
        success: true,
        importBatchId: importBatch.id,
        summary: {
          total: rows.length,
          processed: processedCount,
          created: createdCount,
          updated: updatedCount,
          failed: failedCount,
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
