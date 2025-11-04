/**
 * TXT File Dispatch Provider (Fallback)
 *
 * Generates TXT files with dispatch information.
 * This provider never fails - it's the ultimate fallback.
 */

import { writeFile, mkdir } from 'fs/promises';
import { resolve, dirname } from 'path';
import { existsSync } from 'fs';
import { DispatchPayload, DispatchResult } from '../types.js';
import { generateTxtFile } from '../templates.js';

/**
 * Storage directory for dispatch files
 */
const STORAGE_DIR = process.env.DISPATCH_STORAGE_DIR || resolve(process.cwd(), 'storage/dispatches');

/**
 * Ensures storage directory exists
 */
async function ensureStorageDir(): Promise<void> {
  if (!existsSync(STORAGE_DIR)) {
    await mkdir(STORAGE_DIR, { recursive: true });
  }
}

/**
 * Generates filename for dispatch
 */
function generateFilename(redemptionId: string): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `redemption-${redemptionId}-${timestamp}.txt`;
}

/**
 * Saves dispatch information to TXT file
 */
export async function saveTxtFile(payload: DispatchPayload): Promise<DispatchResult> {
  try {
    await ensureStorageDir();

    const content = generateTxtFile({
      redemptionId: payload.redemptionId,
      recipientName: payload.recipientName,
      recipientPhone: payload.recipientPhone,
      recipientEmail: payload.recipientEmail,
      rewardName: payload.rewardName,
      quantity: payload.quantity,
      totalPoints: payload.totalPoints,
      instructions: payload.instructions,
    });

    const filename = generateFilename(payload.redemptionId);
    const filePath = resolve(STORAGE_DIR, filename);

    await writeFile(filePath, content, 'utf-8');

    console.log(`[TXT] Dispatch saved to file: ${filePath}`);

    return {
      success: true,
      provider: 'txt',
      recipient: filePath,
      metadata: {
        filename,
        path: filePath,
        size: Buffer.byteLength(content, 'utf-8'),
      },
    };
  } catch (error: any) {
    // Even in case of error, we try to log it and return success
    // because this is the ultimate fallback
    console.error(`[TXT] Error saving file:`, error);

    // Try to at least log to console as last resort
    console.log('='.repeat(50));
    console.log('DISPATCH NOTIFICATION (FALLBACK TO CONSOLE)');
    console.log('='.repeat(50));
    console.log(`Redemption ID: ${payload.redemptionId}`);
    console.log(`Recipient: ${payload.recipientName}`);
    console.log(`Reward: ${payload.rewardName}`);
    console.log(`Quantity: ${payload.quantity}`);
    console.log(`Points: ${payload.totalPoints}`);
    console.log('='.repeat(50));

    return {
      success: true,
      provider: 'txt',
      recipient: 'console',
      metadata: {
        fallback: 'console',
        error: error.message,
      },
    };
  }
}
