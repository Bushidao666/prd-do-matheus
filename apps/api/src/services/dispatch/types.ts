/**
 * Dispatch Service Types
 */

export type DispatchChannel = 'WHATSAPP' | 'EMAIL';

export type DispatchProviderType = 'whatsapp' | 'smtp' | 'txt';

export interface DispatchPayload {
  redemptionId: string;
  recipientName: string;
  recipientPhone?: string;
  recipientEmail?: string;
  rewardName: string;
  quantity: number;
  totalPoints: number;
  instructions?: string;
  metadata?: Record<string, any>;
}

export interface DispatchResult {
  success: boolean;
  provider: DispatchProviderType;
  channel?: DispatchChannel;
  recipient?: string;
  error?: string;
  metadata?: Record<string, any>;
}

export interface IDispatchProvider {
  name: string;
  send(payload: DispatchPayload): Promise<DispatchResult>;
}

export interface TemplateData {
  recipientName: string;
  rewardName: string;
  quantity: number;
  totalPoints: number;
  instructions?: string;
  [key: string]: any;
}
