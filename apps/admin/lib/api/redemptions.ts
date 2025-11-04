import { z } from "zod";

import { apiRequest } from "./client";

// Fixed: Added missing TXT enum value to match Prisma schema (DispatchChannel enum)
const DispatchChannelSchema = z
  .enum(["WHATSAPP", "EMAIL", "TXT", "UNSPECIFIED"])
  .catch("UNSPECIFIED");

const PartnerSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    whatsapp: z.string().nullish(),
    email: z.string().nullish(),
    phone: z.string().nullish(),
    logoUrl: z.string().nullish()
  })
  .passthrough();

const RewardSummarySchema = z
  .object({
    id: z.string(),
    name: z.string(),
    description: z.string().nullish(),
    imageUrl: z.string().nullish(),
    category: z.string().nullish(),
    pointsCost: z.number(),
    stock: z.number().nullish(),
    partnerId: z.string(),
    status: z
      .enum(["ACTIVE", "INACTIVE", "OUT_OF_STOCK", "ARCHIVED"])
      .catch("ACTIVE")
  })
  .passthrough();

const QuantityLimitSchema = z
  .object({
    min: z.number().int().positive().default(1),
    max: z.number().int().positive().nullish()
  })
  .partial()
  .transform((value) => ({
    min: value.min ?? 1,
    max: value.max ?? null
  }));

export const RewardDetailSchema = RewardSummarySchema.extend({
  partner: PartnerSchema,
  terms: z.string().nullish(),
  dispatchChannel: DispatchChannelSchema.nullish(),
  dispatchInstructions: z.string().nullish(),
  quantityLimit: QuantityLimitSchema.optional()
}).passthrough();

export type RewardDetail = z.infer<typeof RewardDetailSchema>;

export const RedemptionStatusSchema = z.enum([
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
  "DISPATCHED"
]);

export type RedemptionStatus = z.infer<typeof RedemptionStatusSchema>;

const RedemptionUserSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    email: z.string().nullish()
  })
  .passthrough();

const RedemptionDispatchSchema = z
  .object({
    channel: DispatchChannelSchema,
    payload: z.record(z.unknown()).nullish()
  })
  .passthrough();

export const RedemptionSchema = z
  .object({
    id: z.string(),
    status: RedemptionStatusSchema,
    quantity: z.number().int().nonnegative(),
    totalPoints: z.number().nonnegative(),
    requestedAt: z.string().datetime(),
    approvedAt: z.string().datetime().nullish(),
    dispatchedAt: z.string().datetime().nullish(),
    notes: z.string().nullish(),
    user: RedemptionUserSchema.optional(),
    reward: RewardSummarySchema.pick({
      id: true,
      name: true,
      pointsCost: true,
      partnerId: true
    }),
    partner: PartnerSchema.optional(),
    dispatch: RedemptionDispatchSchema.optional()
  })
  .passthrough();

export type Redemption = z.infer<typeof RedemptionSchema>;

export const CreateRedemptionResponseSchema = z.object({
  redemption: RedemptionSchema,
  balances: z.object({
    before: z.number(),
    after: z.number()
  })
});

export type CreateRedemptionResponse = z.infer<typeof CreateRedemptionResponseSchema>;

export type CreateRedemptionPayload = {
  rewardId: string;
  quantity: number;
  notes?: string;
};

export type RedemptionHistoryFilters = {
  status?: RedemptionStatus;
  search?: string;
  page?: number;
  pageSize?: number;
};

// Fixed: Unified pagination schema to use totalPages consistently across the app
export const RedemptionHistoryResponseSchema = z.object({
  data: z.array(RedemptionSchema),
  meta: z
    .object({
      total: z.number(),
      page: z.number(),
      pageSize: z.number(),
      totalPages: z.number() // Fixed: Changed from pageCount to totalPages for consistency
    })
    .default({
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0
    })
});

type RequestConfig = {
  headers?: HeadersInit;
  cache?: RequestCache;
};

export async function getRewardDetail(rewardId: string, config: RequestConfig = {}): Promise<RewardDetail> {
  return apiRequest<RewardDetail>(`/api/catalog/${rewardId}`, RewardDetailSchema, {
    method: "GET",
    headers: config.headers,
    cache: config.cache ?? "no-store"
  });
}

export async function createRedemption(
  payload: CreateRedemptionPayload,
  config: RequestConfig = {}
): Promise<CreateRedemptionResponse> {
  return apiRequest<CreateRedemptionResponse>("/api/redemptions", CreateRedemptionResponseSchema, {
    method: "POST",
    body: payload,
    headers: config.headers,
    cache: config.cache ?? "no-store"
  });
}

export type RedemptionHistoryResponse = z.infer<typeof RedemptionHistoryResponseSchema>;

export async function getMyRedemptions(
  filters: RedemptionHistoryFilters = {},
  config: RequestConfig = {}
): Promise<RedemptionHistoryResponse> {
  return apiRequest<RedemptionHistoryResponse>("/api/redemptions/me", RedemptionHistoryResponseSchema, {
    method: "GET",
    query: filters,
    headers: config.headers,
    cache: config.cache ?? "no-store"
  });
}

// Admin redemption management functions
export type AdminRedemptionFilters = RedemptionHistoryFilters & {
  partnerId?: string;
  rewardId?: string;
  userId?: string;
};

export async function getAdminRedemptions(
  filters: AdminRedemptionFilters = {},
  config: RequestConfig = {}
): Promise<RedemptionHistoryResponse> {
  return apiRequest<RedemptionHistoryResponse>("/api/redemptions", RedemptionHistoryResponseSchema, {
    method: "GET",
    query: filters,
    headers: config.headers,
    cache: config.cache ?? "no-store"
  });
}

export type ApproveRedemptionPayload = {
  notes?: string;
};

export async function approveRedemption(
  redemptionId: string,
  payload: ApproveRedemptionPayload = {},
  config: RequestConfig = {}
): Promise<Redemption> {
  return apiRequest<Redemption>(`/api/redemptions/${redemptionId}/approve`, RedemptionSchema, {
    method: "PATCH",
    body: payload,
    headers: config.headers,
    cache: config.cache ?? "no-store"
  });
}

export type RejectRedemptionPayload = {
  reason: string;
};

export async function rejectRedemption(
  redemptionId: string,
  payload: RejectRedemptionPayload,
  config: RequestConfig = {}
): Promise<Redemption> {
  return apiRequest<Redemption>(`/api/redemptions/${redemptionId}/reject`, RedemptionSchema, {
    method: "PATCH",
    body: payload,
    headers: config.headers,
    cache: config.cache ?? "no-store"
  });
}

// Fixed: Added TXT to match backend DispatchChannel enum
export type DispatchRedemptionPayload = {
  channel?: "WHATSAPP" | "EMAIL" | "TXT" | "UNSPECIFIED";
  message?: string;
};

export async function dispatchRedemption(
  redemptionId: string,
  payload: DispatchRedemptionPayload = {},
  config: RequestConfig = {}
): Promise<Redemption> {
  return apiRequest<Redemption>(`/api/redemptions/${redemptionId}/dispatch`, RedemptionSchema, {
    method: "PATCH",
    body: payload,
    headers: config.headers,
    cache: config.cache ?? "no-store"
  });
}
