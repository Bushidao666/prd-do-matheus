import { z } from "zod";
import { apiRequest } from "./client";

export const PartnerStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);

export const PartnerSchema = z.object({
  id: z.string(),
  name: z.string(),
  tradeName: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  responsibleName: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
  whatsapp: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  // Fixed: logoUrl can be null/undefined or a valid URL (not empty string)
  logoUrl: z.string().url().nullable().optional().or(z.literal("").transform(() => null)),
  status: PartnerStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string()
});

export type Partner = z.infer<typeof PartnerSchema>;
export type PartnerStatus = z.infer<typeof PartnerStatusSchema>;

export const PartnersListResponseSchema = z.object({
  data: z.array(PartnerSchema),
  meta: z.object({
    total: z.number(),
    page: z.number(),
    pageSize: z.number(),
    totalPages: z.number()
  })
});

export type PartnersListResponse = z.infer<typeof PartnersListResponseSchema>;

export type PartnersListFilters = {
  status?: PartnerStatus;
  search?: string;
  page?: number;
  pageSize?: number;
};

// Fixed: Removed auto-generated fields (id, createdAt, updatedAt)
// Backend generates these fields automatically using CUID and timestamps
export type CreatePartnerPayload = {
  name: string;
  tradeName?: string;
  description?: string;
  responsibleName?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  logoUrl?: string;
  status?: PartnerStatus; // Fixed: Made optional with default ACTIVE in backend
};

export type UpdatePartnerPayload = Partial<Omit<CreatePartnerPayload, "id">>;

// API Functions
export async function fetchPartners(filters: PartnersListFilters = {}): Promise<PartnersListResponse> {
  return apiRequest<PartnersListResponse>("/api/partners", PartnersListResponseSchema, {
    method: "GET",
    query: filters,
    cache: "no-store"
  });
}

export async function fetchPartner(partnerId: string): Promise<Partner> {
  return apiRequest<Partner>(`/api/partners/${partnerId}`, PartnerSchema, {
    method: "GET",
    cache: "no-store"
  });
}

export async function createPartner(payload: CreatePartnerPayload): Promise<Partner> {
  return apiRequest<Partner>("/api/partners", PartnerSchema, {
    method: "POST",
    body: payload
  });
}

export async function updatePartner(partnerId: string, payload: UpdatePartnerPayload): Promise<Partner> {
  return apiRequest<Partner>(`/api/partners/${partnerId}`, PartnerSchema, {
    method: "PATCH",
    body: payload
  });
}

export async function deletePartner(partnerId: string): Promise<void> {
  return apiRequest<void>(`/api/partners/${partnerId}`, z.void(), {
    method: "DELETE"
  });
}
