import { z } from "zod";
import { apiRequest } from "./client";

// Fixed: Added Zod schemas for runtime validation (was using plain interfaces without validation)

const GeneratedCredentialSchema = z.object({
  userId: z.string(),
  email: z.string().email(),
  temporaryPassword: z.string()
});

const ValidationFailureSchema = z.object({
  rowNumber: z.number(),
  cpf: z.string().optional(),
  email: z.string().optional(),
  message: z.string()
});

const ProcessingFailureSchema = z.object({
  rowNumber: z.number(),
  cpf: z.string().optional(),
  email: z.string().optional(),
  message: z.string()
});

export const ImportUsersResponseSchema = z.object({
  importBatchId: z.string(),
  status: z.enum(["PENDING", "PROCESSING", "COMPLETED", "FAILED"]),
  totalRows: z.number(),
  processedRows: z.number(),
  failedRows: z.number(),
  createdUsers: z.number(),
  updatedUsers: z.number(),
  skippedUsers: z.number(),
  errorReportUrl: z.string().optional(),
  generatedCredentials: z.array(GeneratedCredentialSchema).optional(),
  validationFailures: z.array(ValidationFailureSchema).optional(),
  processingFailures: z.array(ProcessingFailureSchema).optional()
});

export type ImportUsersResponse = z.infer<typeof ImportUsersResponseSchema>;

const UserPointsImportSchema = z.object({
  userId: z.string(),
  cpf: z.string(),
  delta: z.number(),
  balance: z.number()
});

const PointsValidationFailureSchema = z.object({
  rowNumber: z.number(),
  cpf: z.string(),
  message: z.string()
});

export const ImportPointsResponseSchema = z.object({
  importBatchId: z.string(),
  totalRows: z.number(),
  processedRows: z.number(),
  failedRows: z.number(),
  totalPointsProcessed: z.number(),
  errorReportUrl: z.string().optional(),
  users: z.array(UserPointsImportSchema),
  validationFailures: z.array(PointsValidationFailureSchema).optional()
});

export type ImportPointsResponse = z.infer<typeof ImportPointsResponseSchema>;

// Fixed: Migrated from axios apiClient to fetch-based apiRequest with Zod validation
// This provides runtime type safety and consistent error handling
export async function importUsers(file: File): Promise<ImportUsersResponse> {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest<ImportUsersResponse>("/api/imports/users", ImportUsersResponseSchema, {
    method: "POST",
    body: formData,
    // Note: Don't set Content-Type header for FormData, browser sets it with boundary
    cache: "no-store"
  });
}

// Fixed: Migrated to apiRequest with Zod validation for consistency
export async function importPoints(
  file: File,
  dryRun: boolean = false
): Promise<ImportPointsResponse> {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest<ImportPointsResponse>("/api/imports/points", ImportPointsResponseSchema, {
    method: "POST",
    body: formData,
    query: dryRun ? { dryRun: "true" } : {},
    cache: "no-store"
  });
}
