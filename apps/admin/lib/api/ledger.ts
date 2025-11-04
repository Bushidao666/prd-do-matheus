import { z } from "zod";

import { apiRequest } from "./client";

const ExpiringSoonSchema = z.object({
  amount: z.number(),
  expiresAt: z.string().datetime()
});

export const LedgerSummarySchema = z.object({
  balance: z.number(),
  lifetimeEarned: z.number(),
  lifetimeRedeemed: z.number(),
  expiringSoon: z.array(ExpiringSoonSchema).default([]),
  updatedAt: z.string().datetime()
});

export type LedgerSummary = z.infer<typeof LedgerSummarySchema>;

export const LedgerActivityItemSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  description: z.string().nullable().optional(),
  points: z.number(),
  balanceAfter: z.number().nullable().optional(),
  category: z.string().nullable().optional(),
  partner: z
    .object({
      id: z.string(),
      name: z.string()
    })
    .nullable()
    .optional(),
  occurredAt: z.string().datetime()
});

export type LedgerActivityItem = z.infer<typeof LedgerActivityItemSchema>;

export const LedgerActivitiesResponseSchema = z.object({
  items: z.array(LedgerActivityItemSchema),
  nextCursor: z.string().nullable().optional(),
  total: z.number().nullable().optional()
});

export type LedgerActivitiesResponse = z.infer<typeof LedgerActivitiesResponseSchema>;

export type LedgerActivitiesFilters = {
  partnerId?: string;
  category?: string;
  cursor?: string;
  limit?: number;
};

// Fixed: Now properly passes AbortSignal to apiRequest for cancellable requests
export async function fetchLedgerSummary(signal?: AbortSignal): Promise<LedgerSummary> {
  return apiRequest<LedgerSummary>("/api/ledger/summary", LedgerSummarySchema, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    signal // Fixed: Pass signal to enable request cancellation
  });
}

// Fixed: Now properly passes AbortSignal to apiRequest
export async function fetchLedgerActivities(
  filters: LedgerActivitiesFilters = {},
  signal?: AbortSignal
): Promise<LedgerActivitiesResponse> {
  return apiRequest<LedgerActivitiesResponse>("/api/ledger/activities", LedgerActivitiesResponseSchema, {
    method: "GET",
    query: filters,
    cache: "no-store",
    signal // Fixed: Pass signal to enable request cancellation
  });
}

// Admin manual adjustment
export type ManualAdjustPayload = {
  userId: string;
  deltaPoints: number;
  reason: string;
  description?: string;
};

export const ManualAdjustResponseSchema = z.object({
  entry: z.object({
    id: z.string(),
    userId: z.string(),
    createdById: z.string(),
    redemptionId: z.string().nullable(),
    importBatchId: z.string().nullable(),
    type: z.enum(["EARN", "REDEEM", "ADJUSTMENT"]),
    points: z.number(),
    description: z.string().nullable(),
    metadata: z.record(z.unknown()).nullable(),
    createdAt: z.string()
  }),
  balance: z.number()
});

export type ManualAdjustResponse = z.infer<typeof ManualAdjustResponseSchema>;

export async function manualAdjustPoints(payload: ManualAdjustPayload): Promise<ManualAdjustResponse> {
  return apiRequest<ManualAdjustResponse>("/api/ledger/manual-adjust", ManualAdjustResponseSchema, {
    method: "POST",
    body: payload,
    cache: "no-store"
  });
}
