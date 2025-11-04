/**
 * File parsing utilities for CSV and XLSX files
 */

import * as XLSX from 'xlsx';
import { createReadStream } from 'fs';
import { createHash } from 'crypto';
import { readFile } from 'fs/promises';

export interface ParsedRow {
  [key: string]: any;
}

/**
 * Parses CSV or XLSX file and returns rows as objects
 */
export async function parseFile(filePath: string): Promise<ParsedRow[]> {
  const extension = filePath.split('.').pop()?.toLowerCase();

  if (extension === 'csv') {
    return parseCSV(filePath);
  } else if (extension === 'xlsx' || extension === 'xls') {
    return parseXLSX(filePath);
  } else {
    throw new Error(`Unsupported file format: ${extension}. Supported formats: CSV, XLSX, XLS`);
  }
}

/**
 * Parses CSV file
 */
async function parseCSV(filePath: string): Promise<ParsedRow[]> {
  const fileBuffer = await readFile(filePath);
  const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet, { raw: false, defval: null });
  return data as ParsedRow[];
}

/**
 * Parses XLSX file
 */
async function parseXLSX(filePath: string): Promise<ParsedRow[]> {
  const fileBuffer = await readFile(filePath);
  const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet, { raw: false, defval: null });
  return data as ParsedRow[];
}

/**
 * Generates error report as XLSX file
 */
export function generateErrorReport(
  errors: Array<{ row: number; field?: string; error: string; data?: any }>,
  outputPath: string
): void {
  const reportData = errors.map((err) => ({
    'Linha': err.row,
    'Campo': err.field || 'Geral',
    'Erro': err.error,
    'Dados': err.data ? JSON.stringify(err.data) : '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(reportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Erros');
  XLSX.writeFile(workbook, outputPath);
}

/**
 * Generates file hash (SHA256) for idempotency checking
 */
export async function generateFileHash(filePath: string): Promise<string> {
  const fileBuffer = await readFile(filePath);
  const hash = createHash('sha256');
  hash.update(fileBuffer);
  return hash.digest('hex');
}

/**
 * Normalizes column names (removes spaces, special chars, converts to camelCase)
 */
export function normalizeColumnName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * Normalizes all column names in parsed rows
 */
export function normalizeRows(rows: ParsedRow[]): ParsedRow[] {
  return rows.map((row) => {
    const normalized: ParsedRow = {};
    for (const [key, value] of Object.entries(row)) {
      const normalizedKey = normalizeColumnName(key);
      normalized[normalizedKey] = value;
    }
    return normalized;
  });
}
