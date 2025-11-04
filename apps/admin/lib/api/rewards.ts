import { z } from "zod";
import { apiRequest } from "./client";

export const RewardStatusSchema = z.enum(["ACTIVE", "INACTIVE", "OUT_OF_STOCK", "ARCHIVED"]);

export const RewardSchema = z.object({
  id: z.string(),
  partnerId: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  // Fixed: imageUrl must be valid URL or null, never empty string
  imageUrl: z.string().url().nullable().optional().or(z.literal("").transform(() => null)),
  category: z.string().nullable().optional(),
  pointsCost: z.number(),
  stock: z.number().nullable().optional(),
  status: RewardStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string()
});

export type Reward = z.infer<typeof RewardSchema>;
export type RewardStatus = z.infer<typeof RewardStatusSchema>;

export const RewardsListResponseSchema = z.object({
  data: z.array(RewardSchema),
  meta: z.object({
    total: z.number(),
    page: z.number(),
    pageSize: z.number(),
    totalPages: z.number()
  })
});

export type RewardsListResponse = z.infer<typeof RewardsListResponseSchema>;

export type RewardsListFilters = {
  partnerId?: string;
  category?: string;
  status?: RewardStatus;
  search?: string;
  page?: number;
  pageSize?: number;
};

export type CreateRewardPayload = {
  partnerId: string;
  name: string;
  description?: string;
  imageUrl?: string;
  category?: string;
  pointsCost: number;
  stock?: number;
  status?: RewardStatus;
};

export type UpdateRewardPayload = Partial<Omit<CreateRewardPayload, "partnerId">>;

// API Functions
export async function fetchRewards(filters: RewardsListFilters = {}): Promise<RewardsListResponse> {
  return apiRequest<RewardsListResponse>("/api/rewards", RewardsListResponseSchema, {
    method: "GET",
    query: filters,
    cache: "no-store"
  });
}

export async function fetchReward(rewardId: string): Promise<Reward> {
  return apiRequest<Reward>(`/api/rewards/${rewardId}`, RewardSchema, {
    method: "GET",
    cache: "no-store"
  });
}

export async function createReward(payload: CreateRewardPayload): Promise<Reward> {
  return apiRequest<Reward>("/api/rewards", RewardSchema, {
    method: "POST",
    body: payload
  });
}

export async function updateReward(rewardId: string, payload: UpdateRewardPayload): Promise<Reward> {
  return apiRequest<Reward>(`/api/rewards/${rewardId}`, RewardSchema, {
    method: "PATCH",
    body: payload
  });
}

export async function deleteReward(rewardId: string): Promise<void> {
  return apiRequest<void>(`/api/rewards/${rewardId}`, z.void(), {
    method: "DELETE"
  });
}
