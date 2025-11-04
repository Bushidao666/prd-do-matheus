import { z } from "zod";
import { apiRequest } from "./client";

export const UserRoleSchema = z.enum(["ADMIN", "MEMBER", "PARTNER"]);
export const UserStatusSchema = z.enum(["ACTIVE", "INACTIVE", "INVITED", "SUSPENDED"]);

export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  cpf: z.string(),
  email: z.string().email(),
  phone: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  role: UserRoleSchema,
  status: UserStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string()
});

export type User = z.infer<typeof UserSchema>;
export type UserRole = z.infer<typeof UserRoleSchema>;
export type UserStatus = z.infer<typeof UserStatusSchema>;

export const UsersListResponseSchema = z.object({
  data: z.array(UserSchema),
  meta: z.object({
    total: z.number(),
    page: z.number(),
    pageSize: z.number(),
    totalPages: z.number()
  })
});

export type UsersListResponse = z.infer<typeof UsersListResponseSchema>;

export type UsersListFilters = {
  role?: UserRole;
  status?: UserStatus;
  search?: string;
  page?: number;
  pageSize?: number;
};

// Fixed: Changed passwordHash to password - backend must hash passwords server-side
// SECURITY: Never send password hashes from client. Always send plaintext password
// and let the backend apply bcrypt hashing with proper cost factor (12+)
export type CreateUserPayload = {
  name: string;
  cpf: string;
  email: string;
  password: string; // Fixed: was passwordHash, now password (backend will hash it)
  phone?: string;
  address?: string;
  role?: UserRole;
  status?: UserStatus;
};

export type UpdateUserPayload = Partial<CreateUserPayload>;

export const UserBalanceSchema = z.object({
  balance: z.number()
});

export type UserBalance = z.infer<typeof UserBalanceSchema>;

export const LedgerEntrySchema = z.object({
  id: z.string(),
  userId: z.string(),
  createdById: z.string().nullable(),
  redemptionId: z.string().nullable(),
  importBatchId: z.string().nullable(),
  type: z.enum(["EARN", "REDEEM", "ADJUSTMENT"]),
  points: z.number(),
  description: z.string().nullable(),
  metadata: z.record(z.unknown()).nullable(),
  createdAt: z.string()
});

export type LedgerEntry = z.infer<typeof LedgerEntrySchema>;

export const UserLedgerResponseSchema = z.object({
  entries: z.array(LedgerEntrySchema),
  nextCursor: z.string().nullable()
});

export type UserLedgerResponse = z.infer<typeof UserLedgerResponseSchema>;

export type UserLedgerFilters = {
  cursor?: string;
  limit?: number;
  order?: "asc" | "desc";
};

// API Functions
export async function fetchUsers(filters: UsersListFilters = {}): Promise<UsersListResponse> {
  return apiRequest<UsersListResponse>("/api/users", UsersListResponseSchema, {
    method: "GET",
    query: filters,
    cache: "no-store"
  });
}

export async function fetchUser(userId: string): Promise<User> {
  return apiRequest<User>(`/api/users/${userId}`, UserSchema, {
    method: "GET",
    cache: "no-store"
  });
}

export async function createUser(payload: CreateUserPayload): Promise<User> {
  return apiRequest<User>("/api/users", UserSchema, {
    method: "POST",
    body: payload
  });
}

export async function updateUser(userId: string, payload: UpdateUserPayload): Promise<User> {
  return apiRequest<User>(`/api/users/${userId}`, UserSchema, {
    method: "PATCH",
    body: payload
  });
}

export async function deleteUser(userId: string): Promise<void> {
  return apiRequest<void>(`/api/users/${userId}`, z.void(), {
    method: "DELETE"
  });
}

export async function fetchUserBalance(userId: string): Promise<UserBalance> {
  return apiRequest<UserBalance>(`/api/users/${userId}/balance`, UserBalanceSchema, {
    method: "GET",
    cache: "no-store"
  });
}

export async function fetchUserLedger(userId: string, filters: UserLedgerFilters = {}): Promise<UserLedgerResponse> {
  return apiRequest<UserLedgerResponse>(`/api/users/${userId}/ledger`, UserLedgerResponseSchema, {
    method: "GET",
    query: filters,
    cache: "no-store"
  });
}
