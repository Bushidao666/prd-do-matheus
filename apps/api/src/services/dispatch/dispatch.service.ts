/**
 * Dispatch Service
 *
 * Orchestrates dispatch of redemption notifications through multiple channels
 * with fallback logic and comprehensive logging.
 *
 * Features:
 * - Multiple dispatch channels (WhatsApp, Email, TXT)
 * - Fallback chain: WhatsApp → Email → TXT
 * - Retry logic
 * - Comprehensive logging to DispatchLog
 * - Never fails (TXT fallback always succeeds)
 */

import { sendWhatsApp } from './providers/whatsapp.js';
import { sendEmail } from './providers/smtp.js';
import { saveTxtFile } from './providers/txt.js';
import { DispatchPayload, DispatchResult, DispatchProviderType, DispatchChannel } from './types.js';
// FIX P2-7: Use shared Prisma singleton instead of creating new instance
// This prevents connection pool exhaustion in production
import { prisma } from '../../lib/prisma.js';
import { BadRequestError, NotFoundError } from '../../lib/errors.js';

/**
 * Dispatch configuration
 */
const MAX_RETRIES = parseInt(process.env.DISPATCH_MAX_RETRIES || '3', 10);
const RETRY_DELAY_MS = parseInt(process.env.DISPATCH_RETRY_DELAY_MS || '1000', 10);
const PREFERRED_CHANNEL: DispatchChannel = (process.env.DISPATCH_PREFERRED_CHANNEL as DispatchChannel) || 'WHATSAPP';
const ENABLE_FALLBACK = process.env.DISPATCH_ENABLE_FALLBACK !== 'false';

/**
 * Sleep utility for retry delay
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Logs dispatch attempt to database
 */
async function logDispatch(
  redemptionId: string,
  result: DispatchResult,
  attemptNumber: number
): Promise<void> {
  try {
    await prisma.dispatchLog.create({
      data: {
        redemptionId,
        channel: result.channel || null,
        provider: result.provider,
        recipient: result.recipient || '',
        status: result.success ? 'SUCCESS' : 'FAILED',
        errorMessage: result.error || null,
        metadata: result.metadata || {},
        attemptNumber,
        sentAt: result.success ? new Date() : null,
      },
    });
  } catch (error) {
    console.error('[Dispatch] Failed to log dispatch:', error);
  }
}

/**
 * Attempts to send via WhatsApp with retries
 */
async function tryWhatsApp(payload: DispatchPayload): Promise<DispatchResult> {
  if (!payload.recipientPhone) {
    return {
      success: false,
      provider: 'whatsapp',
      channel: 'WHATSAPP',
      error: 'No phone number available',
    };
  }

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    console.log(`[Dispatch] WhatsApp attempt ${attempt}/${MAX_RETRIES} for redemption ${payload.redemptionId}`);

    const result = await sendWhatsApp(payload);
    await logDispatch(payload.redemptionId, result, attempt);

    if (result.success) {
      console.log(`[Dispatch] WhatsApp sent successfully on attempt ${attempt}`);
      return result;
    }

    if (attempt < MAX_RETRIES) {
      console.log(`[Dispatch] WhatsApp attempt ${attempt} failed, retrying in ${RETRY_DELAY_MS}ms...`);
      await sleep(RETRY_DELAY_MS);
    }
  }

  return {
    success: false,
    provider: 'whatsapp',
    channel: 'WHATSAPP',
    error: `Failed after ${MAX_RETRIES} attempts`,
  };
}

/**
 * Attempts to send via Email with retries
 */
async function tryEmail(payload: DispatchPayload): Promise<DispatchResult> {
  if (!payload.recipientEmail) {
    return {
      success: false,
      provider: 'smtp',
      channel: 'EMAIL',
      error: 'No email address available',
    };
  }

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    console.log(`[Dispatch] Email attempt ${attempt}/${MAX_RETRIES} for redemption ${payload.redemptionId}`);

    const result = await sendEmail(payload);
    await logDispatch(payload.redemptionId, result, attempt);

    if (result.success) {
      console.log(`[Dispatch] Email sent successfully on attempt ${attempt}`);
      return result;
    }

    if (attempt < MAX_RETRIES) {
      console.log(`[Dispatch] Email attempt ${attempt} failed, retrying in ${RETRY_DELAY_MS}ms...`);
      await sleep(RETRY_DELAY_MS);
    }
  }

  return {
    success: false,
    provider: 'smtp',
    channel: 'EMAIL',
    error: `Failed after ${MAX_RETRIES} attempts`,
  };
}

/**
 * Fallback to TXT file (never fails)
 */
async function fallbackToTxt(payload: DispatchPayload): Promise<DispatchResult> {
  console.log(`[Dispatch] Using TXT fallback for redemption ${payload.redemptionId}`);

  const result = await saveTxtFile(payload);
  await logDispatch(payload.redemptionId, result, 1);

  return result;
}

/**
 * Main dispatch function with fallback chain
 */
export async function dispatchRedemption(payload: DispatchPayload): Promise<DispatchResult> {
  console.log(`[Dispatch] Starting dispatch for redemption ${payload.redemptionId}`);
  console.log(`[Dispatch] Preferred channel: ${PREFERRED_CHANNEL}`);
  console.log(`[Dispatch] Fallback enabled: ${ENABLE_FALLBACK}`);

  let result: DispatchResult;

  // Try preferred channel first
  if (PREFERRED_CHANNEL === 'WHATSAPP') {
    result = await tryWhatsApp(payload);
    if (result.success) {
      await updateRedemptionDispatch(payload.redemptionId, result);
      return result;
    }

    // Fallback to email
    if (ENABLE_FALLBACK) {
      console.log(`[Dispatch] WhatsApp failed, falling back to email`);
      result = await tryEmail(payload);
      if (result.success) {
        await updateRedemptionDispatch(payload.redemptionId, result);
        return result;
      }
    }
  } else {
    // EMAIL preferred
    result = await tryEmail(payload);
    if (result.success) {
      await updateRedemptionDispatch(payload.redemptionId, result);
      return result;
    }

    // Fallback to WhatsApp
    if (ENABLE_FALLBACK) {
      console.log(`[Dispatch] Email failed, falling back to WhatsApp`);
      result = await tryWhatsApp(payload);
      if (result.success) {
        await updateRedemptionDispatch(payload.redemptionId, result);
        return result;
      }
    }
  }

  // Ultimate fallback: TXT file (never fails)
  if (ENABLE_FALLBACK) {
    console.log(`[Dispatch] All channels failed, using TXT fallback`);
    result = await fallbackToTxt(payload);
    await updateRedemptionDispatch(payload.redemptionId, result);
    return result;
  }

  // If fallback is disabled and all attempts failed
  console.error(`[Dispatch] All dispatch attempts failed for redemption ${payload.redemptionId}`);
  return {
    success: false,
    provider: 'whatsapp',
    error: 'All dispatch channels failed',
  };
}

/**
 * Updates redemption record with dispatch information
 * FIX P2-9: Also update status to DISPATCHED to maintain consistency
 */
async function updateRedemptionDispatch(
  redemptionId: string,
  result: DispatchResult
): Promise<void> {
  try {
    // FIX P2-9: Import RedemptionStatus to set status correctly
    const { RedemptionStatus } = await import('@prisma/client');

    await prisma.redemption.update({
      where: { id: redemptionId },
      data: {
        status: RedemptionStatus.DISPATCHED, // FIX P2-9: Update status to DISPATCHED
        dispatchChannel: result.channel || null,
        dispatchPayload: {
          provider: result.provider,
          recipient: result.recipient,
          metadata: result.metadata,
          dispatchedAt: new Date().toISOString(),
        },
        dispatchedAt: new Date(),
      },
    });

    console.log(`[Dispatch] Updated redemption ${redemptionId} with dispatch information and status DISPATCHED`);
  } catch (error) {
    console.error('[Dispatch] Failed to update redemption:', error);
  }
}

/**
 * Dispatches a redemption by ID
 */
export async function dispatchRedemptionById(redemptionId: string): Promise<DispatchResult> {
  console.log(`[Dispatch] Loading redemption ${redemptionId}`);

  const redemption = await prisma.redemption.findUnique({
    where: { id: redemptionId },
    include: {
      user: true,
      reward: true,
      partner: true,
    },
  });

  if (!redemption) {
    throw new NotFoundError(`Redemption ${redemptionId} not found`);
  }

  if (redemption.status !== 'APPROVED') {
    throw new BadRequestError(`Redemption ${redemptionId} is not approved (status: ${redemption.status})`);
  }

  const payload: DispatchPayload = {
    redemptionId: redemption.id,
    recipientName: redemption.user.name,
    recipientPhone: redemption.user.phone || undefined,
    recipientEmail: redemption.user.email,
    rewardName: redemption.reward.name,
    quantity: redemption.quantity,
    totalPoints: redemption.totalPoints,
    instructions: redemption.notes || undefined,
    metadata: {
      partnerId: redemption.partnerId,
      partnerName: redemption.partner.name,
      rewardId: redemption.rewardId,
    },
  };

  return dispatchRedemption(payload);
}

/**
 * Batch dispatches multiple redemptions
 * FIX P2-8: Parallelize batch operations using Promise.allSettled for better performance
 * Sequential processing of 100 redemptions could take 200+ seconds if each takes 2s
 * Parallel processing significantly reduces total time
 */
export async function batchDispatchRedemptions(redemptionIds: string[]): Promise<DispatchResult[]> {
  console.log(`[Dispatch] Batch dispatching ${redemptionIds.length} redemptions in parallel`);

  // FIX P2-8: Use Promise.allSettled to process all redemptions in parallel
  // This allows failures in one redemption without affecting others
  const promises = redemptionIds.map(async (redemptionId) => {
    try {
      const result = await dispatchRedemptionById(redemptionId);
      return result;
    } catch (error: any) {
      console.error(`[Dispatch] Error dispatching ${redemptionId}:`, error);
      return {
        success: false,
        provider: 'whatsapp' as const,
        error: error.message,
      };
    }
  });

  const settledResults = await Promise.allSettled(promises);

  // Extract results from settled promises
  const results: DispatchResult[] = settledResults.map((settled) => {
    if (settled.status === 'fulfilled') {
      return settled.value;
    } else {
      // Promise was rejected (shouldn't happen because we catch errors, but just in case)
      return {
        success: false,
        provider: 'whatsapp' as const,
        error: settled.reason?.message || 'Unknown error',
      };
    }
  });

  const successCount = results.filter((r) => r.success).length;
  console.log(`[Dispatch] Batch complete: ${successCount}/${redemptionIds.length} successful`);

  return results;
}
