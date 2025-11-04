/**
 * Dispatch Service - Main Export
 */

export {
  dispatchRedemption,
  dispatchRedemptionById,
  batchDispatchRedemptions,
} from './dispatch.service.js';

export type {
  DispatchPayload,
  DispatchResult,
  DispatchChannel,
  DispatchProviderType,
  TemplateData,
} from './types.js';
