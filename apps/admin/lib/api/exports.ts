import { apiClient } from "./client";

export type ReportType = "all" | "users" | "ledger" | "redemptions" | "rewards";

export interface ExportReportOptions {
  type: ReportType;
  startDate?: string;
  endDate?: string;
  userId?: string;
  status?: string;
  partnerId?: string;
}

export async function exportReport(
  options: ExportReportOptions
): Promise<Blob> {
  const queryParams: Record<string, string> = {
    type: options.type
  };

  if (options.startDate) queryParams.startDate = options.startDate;
  if (options.endDate) queryParams.endDate = options.endDate;
  if (options.userId) queryParams.userId = options.userId;
  if (options.status) queryParams.status = options.status;
  if (options.partnerId) queryParams.partnerId = options.partnerId;

  const response = await apiClient.get<Blob>("/exports/report", {
    query: queryParams,
  });

  return response;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export function generateReportFilename(type: ReportType): string {
  const date = new Date().toISOString().split("T")[0];
  return `report-${type}-${date}.xlsx`;
}
