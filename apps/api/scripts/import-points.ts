#!/usr/bin/env tsx

/**
 * Import Points Script
 *
 * Imports point credits from CSV/XLSX files with validation and idempotency.
 *
 * Usage:
 *   tsx scripts/import-points.ts --file points.csv
 *   tsx scripts/import-points.ts --file points.xlsx --dry-run
 *   tsx scripts/import-points.ts --file points.csv --created-by <userId>
 *
 * Features:
 * - Parse CSV/XLSX files
 * - Validate userId exists, amount > 0, description
 * - Idempotency via external_reference (UNIQUE constraint)
 * - Dry-run mode (preview without commit)
 * - Create LedgerEntry with type=CREDIT
 * - Create ImportBatch record
 * - Generate error report
 */

import { Command } from 'commander';
import { PrismaClient } from '@prisma/client';
import { parseFile, generateErrorReport, generateFileHash, normalizeRows } from './lib/file-parser.js';
import { validateRequired, validatePositiveNumber } from './lib/validators.js';
import { resolve } from 'path';
import { existsSync } from 'fs';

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

async function importPoints(filePath: string, createdById?: string, dryRun: boolean = false) {
  console.log('Starting points import...');
  console.log(`File: ${filePath}`);
  console.log(`Mode: ${dryRun ? 'DRY-RUN (no changes will be saved)' : 'LIVE'}`);

  // Validate file exists
  if (!existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  // Generate file hash for idempotency
  const fileHash = await generateFileHash(filePath);
  console.log(`File hash: ${fileHash}`);

  // Check if this file was already imported (only in live mode)
  if (!dryRun) {
    const existingImport = await prisma.importBatch.findFirst({
      where: { fileHash, type: 'POINTS' },
    });

    if (existingImport) {
      console.log(`\nWARNING: This file has already been imported!`);
      console.log(`Import Batch ID: ${existingImport.id}`);
      console.log(`Imported at: ${existingImport.createdAt}`);
      console.log(`Status: ${existingImport.status}`);
      console.log(`Processed: ${existingImport.processedRows}/${existingImport.totalRows}`);

      const answer = await askConfirmation('\nDo you want to re-import anyway? (y/N): ');
      if (!answer) {
        console.log('Import cancelled.');
        process.exit(0);
      }
    }
  }

  // Parse file
  console.log('\nParsing file...');
  const rawRows = await parseFile(filePath);
  const rows = normalizeRows(rawRows);
  console.log(`Found ${rows.length} rows`);

  if (rows.length === 0) {
    throw new Error('File is empty or has no valid data');
  }

  // Create ImportBatch record (only in live mode)
  let importBatch: any = null;
  if (!dryRun) {
    importBatch = await prisma.importBatch.create({
      data: {
        type: 'POINTS',
        status: 'PROCESSING',
        originalFile: filePath,
        fileHash,
        totalRows: rows.length,
        processedRows: 0,
        failedRows: 0,
        createdById,
      },
    });
    console.log(`\nImport Batch ID: ${importBatch.id}`);
  }

  console.log('Processing rows...\n');

  const errors: ImportError[] = [];
  let processedCount = 0;
  let failedCount = 0;
  let skippedCount = 0;
  let totalPoints = 0;

  // Process each row
  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 2; // +2 because row 1 is header and arrays are 0-indexed
    const row = rows[i] as PointsImportRow;

    try {
      // Extract and normalize fields
      const userIdField = row.user_id || row.userId;
      const cpf = row.cpf;
      const email = row.email;
      const points = row.pontos || row.points || row.amount;
      const description = row.descricao || row.description;
      const externalReference = row.referencia_externa || row.external_reference || row.externalReference;

      // Validate required fields
      if (!userIdField && !cpf && !email) {
        errors.push({
          row: rowNum,
          field: 'user_id/cpf/email',
          error: 'Pelo menos um identificador de usuário é obrigatório (user_id, cpf ou email)',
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

      // Find user by ID, CPF, or email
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

      // Check for duplicate external reference (if provided)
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

      // In dry-run mode, just validate and count
      if (dryRun) {
        processedCount++;
        totalPoints += pointsValue;
        if (processedCount % 10 === 0) {
          process.stdout.write(`\rValidated: ${processedCount}/${rows.length}`);
        }
        continue;
      }

      // Create ledger entry
      await prisma.ledgerEntry.create({
        data: {
          userId: user.id,
          type: 'CREDIT',
          points: pointsValue,
          description: description!,
          externalReference: externalReference || null,
          importBatchId: importBatch.id,
          createdById,
          metadata: {
            source: 'import',
            batchId: importBatch.id,
            rowNumber: rowNum,
            originalReference: externalReference || null,
          },
        },
      });

      // Create audit log
      await prisma.auditLog.create({
        data: {
          actorId: createdById || null,
          actorType: createdById ? 'USER' : 'SYSTEM',
          action: 'CREATE',
          entityName: 'LedgerEntry',
          entityId: user.id,
          metadata: {
            source: 'import',
            batchId: importBatch.id,
            rowNumber: rowNum,
            points: pointsValue,
            userId: user.id,
          },
        },
      });

      processedCount++;
      totalPoints += pointsValue;

      // Progress indicator
      if (processedCount % 10 === 0) {
        process.stdout.write(`\rProcessed: ${processedCount}/${rows.length}`);
      }

    } catch (error: any) {
      errors.push({
        row: rowNum,
        error: error.message || 'Erro desconhecido',
        data: row,
      });
      failedCount++;
    }
  }

  console.log(`\n\n${dryRun ? 'Validation' : 'Import'} completed!`);
  console.log(`Total rows: ${rows.length}`);
  console.log(`Processed: ${processedCount}`);
  console.log(`Failed: ${failedCount}`);
  console.log(`Skipped (duplicates): ${skippedCount}`);
  console.log(`Total points: ${totalPoints}`);

  if (dryRun) {
    console.log('\n*** DRY-RUN MODE: No changes were saved ***');
    if (errors.length === 0) {
      console.log('File is valid and ready to import!');
    } else {
      console.log(`Found ${errors.length} errors. Fix them before importing.`);
    }
  }

  // Generate error report if there are errors
  let errorReportUrl: string | null = null;
  if (errors.length > 0) {
    const errorReportPath = filePath.replace(/\.(csv|xlsx?)$/i, '_errors.xlsx');
    generateErrorReport(errors, errorReportPath);
    errorReportUrl = errorReportPath;
    console.log(`\nError report generated: ${errorReportPath}`);
  }

  // Update ImportBatch record (only in live mode)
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

    console.log(`\nImport Batch ID: ${importBatch.id}`);
  }
}

function askConfirmation(question: string): Promise<boolean> {
  return new Promise((resolve) => {
    const readline = require('readline').createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    readline.question(question, (answer: string) => {
      readline.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}

// CLI setup
const program = new Command();

program
  .name('import-points')
  .description('Import points from CSV/XLSX file')
  .version('1.0.0')
  .requiredOption('-f, --file <path>', 'Path to CSV/XLSX file to import')
  .option('-c, --created-by <userId>', 'User ID of the person running the import')
  .option('-d, --dry-run', 'Preview import without saving changes')
  .helpOption('-h, --help', 'Display help for command')
  .action(async (options) => {
    try {
      const filePath = resolve(options.file);
      await importPoints(filePath, options.createdBy, options.dryRun || false);
      await prisma.$disconnect();
      process.exit(0);
    } catch (error: any) {
      console.error('\nError:', error.message);
      await prisma.$disconnect();
      process.exit(1);
    }
  });

program.parse();
