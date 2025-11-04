#!/usr/bin/env tsx

/**
 * Import Users Script
 *
 * Imports users from CSV/XLSX files with validation and error reporting.
 *
 * Usage:
 *   tsx scripts/import-users.ts --file users.csv
 *   tsx scripts/import-users.ts --file users.xlsx --created-by <userId>
 *
 * Features:
 * - Parse CSV/XLSX files
 * - Validate CPF (algorithm), email (regex), required fields
 * - UPSERT by CPF (create or update)
 * - Generate error report (XLSX)
 * - Create ImportBatch record
 * - Create AuditLog entries
 * - Support initial_points (creates LedgerEntry)
 */

import { Command } from 'commander';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { parseFile, generateErrorReport, generateFileHash, normalizeRows } from './lib/file-parser.js';
import { validateCPF, validateEmail, validateRequired, stripCPF, normalizePhone } from './lib/validators.js';
import { resolve } from 'path';
import { existsSync } from 'fs';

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

async function importUsers(filePath: string, createdById?: string) {
  console.log('Starting user import...');
  console.log(`File: ${filePath}`);

  // Validate file exists
  if (!existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  // Generate file hash for idempotency
  const fileHash = await generateFileHash(filePath);
  console.log(`File hash: ${fileHash}`);

  // Check if this file was already imported
  const existingImport = await prisma.importBatch.findFirst({
    where: { fileHash, type: 'USERS' },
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

  // Parse file
  console.log('\nParsing file...');
  const rawRows = await parseFile(filePath);
  const rows = normalizeRows(rawRows);
  console.log(`Found ${rows.length} rows`);

  if (rows.length === 0) {
    throw new Error('File is empty or has no valid data');
  }

  // Create ImportBatch record
  const importBatch = await prisma.importBatch.create({
    data: {
      type: 'USERS',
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
  console.log('Processing rows...\n');

  const errors: ImportError[] = [];
  let processedCount = 0;
  let createdCount = 0;
  let updatedCount = 0;
  let failedCount = 0;

  // Process each row
  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 2; // +2 because row 1 is header and arrays are 0-indexed
    const row = rows[i] as UserImportRow;

    try {
      // Extract and normalize fields (support multiple column name variations)
      const name = row.nome || row.name;
      const cpf = row.cpf;
      const email = row.email;
      const phone = row.telefone || row.phone;
      const address = row.endereco || row.address;
      const password = row.senha || row.password;
      const initialPoints = row.pontos_iniciais || row.pontosIniciais ||
                           row.initial_points || row.initialPoints;

      // Validate required fields
      if (!validateRequired(name)) {
        errors.push({ row: rowNum, field: 'nome', error: 'Campo obrigatório', data: row });
        failedCount++;
        continue;
      }

      if (!validateRequired(cpf)) {
        errors.push({ row: rowNum, field: 'cpf', error: 'Campo obrigatório', data: row });
        failedCount++;
        continue;
      }

      if (!validateCPF(cpf!)) {
        errors.push({ row: rowNum, field: 'cpf', error: 'CPF inválido', data: row });
        failedCount++;
        continue;
      }

      if (!validateRequired(email)) {
        errors.push({ row: rowNum, field: 'email', error: 'Campo obrigatório', data: row });
        failedCount++;
        continue;
      }

      if (!validateEmail(email!)) {
        errors.push({ row: rowNum, field: 'email', error: 'Email inválido', data: row });
        failedCount++;
        continue;
      }

      // Normalize data
      const cleanCPF = stripCPF(cpf!);
      const normalizedPhone = phone ? normalizePhone(phone) : null;

      // Generate default password if not provided
      const finalPassword = password || 'senha123'; // Default password
      const passwordHash = await bcrypt.hash(finalPassword, 10);

      // Check if user exists (by CPF)
      const existingUser = await prisma.user.findUnique({
        where: { cpf: cleanCPF },
      });

      let userId: string;
      let wasCreated = false;

      if (existingUser) {
        // Update existing user
        const updatedUser = await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            name: name!,
            email: email!,
            phone: normalizedPhone,
            address: address || null,
            // Don't update password on import unless explicitly provided
            ...(password ? { passwordHash } : {}),
          },
        });
        userId = updatedUser.id;
        updatedCount++;
      } else {
        // Create new user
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
        userId = newUser.id;
        createdCount++;
        wasCreated = true;
      }

      // Create initial points ledger entry if specified
      if (initialPoints && Number(initialPoints) > 0) {
        await prisma.ledgerEntry.create({
          data: {
            userId,
            type: 'CREDIT',
            points: Number(initialPoints),
            description: 'Pontos iniciais (importação)',
            importBatchId: importBatch.id,
            createdById,
            metadata: {
              source: 'import',
              batchId: importBatch.id,
            },
          },
        });
      }

      // Create audit log
      await prisma.auditLog.create({
        data: {
          actorId: createdById || null,
          actorType: createdById ? 'USER' : 'SYSTEM',
          action: wasCreated ? 'CREATE' : 'UPDATE',
          entityName: 'User',
          entityId: userId,
          metadata: {
            source: 'import',
            batchId: importBatch.id,
            rowNumber: rowNum,
          },
        },
      });

      processedCount++;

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

  console.log(`\n\nImport completed!`);
  console.log(`Total rows: ${rows.length}`);
  console.log(`Processed: ${processedCount}`);
  console.log(`Created: ${createdCount}`);
  console.log(`Updated: ${updatedCount}`);
  console.log(`Failed: ${failedCount}`);

  // Generate error report if there are errors
  let errorReportUrl: string | null = null;
  if (errors.length > 0) {
    const errorReportPath = filePath.replace(/\.(csv|xlsx?)$/i, '_errors.xlsx');
    generateErrorReport(errors, errorReportPath);
    errorReportUrl = errorReportPath;
    console.log(`\nError report generated: ${errorReportPath}`);
  }

  // Update ImportBatch record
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

  console.log(`\nImport Batch ID: ${importBatch.id}`);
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
  .name('import-users')
  .description('Import users from CSV/XLSX file')
  .version('1.0.0')
  .requiredOption('-f, --file <path>', 'Path to CSV/XLSX file to import')
  .option('-c, --created-by <userId>', 'User ID of the person running the import')
  .helpOption('-h, --help', 'Display help for command')
  .action(async (options) => {
    try {
      const filePath = resolve(options.file);
      await importUsers(filePath, options.createdBy);
      await prisma.$disconnect();
      process.exit(0);
    } catch (error: any) {
      console.error('\nError:', error.message);
      await prisma.$disconnect();
      process.exit(1);
    }
  });

program.parse();
