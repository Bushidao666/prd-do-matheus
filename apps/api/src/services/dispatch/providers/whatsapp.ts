/**
 * WhatsApp Dispatch Provider
 *
 * Supports multiple variants:
 * - wa.me (link-based, default)
 * - Twilio API
 * - Z-API
 */

import { DispatchPayload, DispatchResult } from '../types.js';
import { generateWhatsAppMessage } from '../templates.js';

type WhatsAppVariant = 'wa.me' | 'twilio' | 'z-api';

/**
 * WhatsApp Provider configuration from environment
 */
const WHATSAPP_VARIANT: WhatsAppVariant = (process.env.WHATSAPP_VARIANT as WhatsAppVariant) || 'wa.me';
const WHATSAPP_TWILIO_ACCOUNT_SID = process.env.WHATSAPP_TWILIO_ACCOUNT_SID;
const WHATSAPP_TWILIO_AUTH_TOKEN = process.env.WHATSAPP_TWILIO_AUTH_TOKEN;
const WHATSAPP_TWILIO_FROM = process.env.WHATSAPP_TWILIO_FROM;
const WHATSAPP_ZAPI_INSTANCE = process.env.WHATSAPP_ZAPI_INSTANCE;
const WHATSAPP_ZAPI_TOKEN = process.env.WHATSAPP_ZAPI_TOKEN;

/**
 * Normalizes phone number for WhatsApp (removes non-digits, adds country code)
 */
function normalizePhone(phone: string): string {
  let clean = phone.replace(/\D/g, '');

  // Add country code if not present (default: 55 for Brazil)
  if (clean.length === 11 || clean.length === 10) {
    clean = '55' + clean;
  }

  return clean;
}

/**
 * Sends WhatsApp message via wa.me link (no actual API call)
 */
async function sendViaWaMe(payload: DispatchPayload): Promise<DispatchResult> {
  if (!payload.recipientPhone) {
    return {
      success: false,
      provider: 'whatsapp',
      channel: 'WHATSAPP',
      error: 'Phone number is required for WhatsApp dispatch',
    };
  }

  const phone = normalizePhone(payload.recipientPhone);
  const message = generateWhatsAppMessage({
    recipientName: payload.recipientName,
    rewardName: payload.rewardName,
    quantity: payload.quantity,
    totalPoints: payload.totalPoints,
    instructions: payload.instructions,
  });

  const encodedMessage = encodeURIComponent(message);
  const waLink = `https://wa.me/${phone}?text=${encodedMessage}`;

  return {
    success: true,
    provider: 'whatsapp',
    channel: 'WHATSAPP',
    recipient: payload.recipientPhone,
    metadata: {
      variant: 'wa.me',
      link: waLink,
      message,
    },
  };
}

/**
 * Sends WhatsApp message via Twilio API
 */
async function sendViaTwilio(payload: DispatchPayload): Promise<DispatchResult> {
  if (!WHATSAPP_TWILIO_ACCOUNT_SID || !WHATSAPP_TWILIO_AUTH_TOKEN || !WHATSAPP_TWILIO_FROM) {
    return {
      success: false,
      provider: 'whatsapp',
      channel: 'WHATSAPP',
      error: 'Twilio credentials not configured',
    };
  }

  if (!payload.recipientPhone) {
    return {
      success: false,
      provider: 'whatsapp',
      channel: 'WHATSAPP',
      error: 'Phone number is required for WhatsApp dispatch',
    };
  }

  try {
    const phone = normalizePhone(payload.recipientPhone);
    const message = generateWhatsAppMessage({
      recipientName: payload.recipientName,
      rewardName: payload.rewardName,
      quantity: payload.quantity,
      totalPoints: payload.totalPoints,
      instructions: payload.instructions,
    });

    // Twilio API call would go here
    // For now, we'll simulate a successful call
    console.log(`[Twilio] Sending WhatsApp to ${phone}: ${message.substring(0, 50)}...`);

    // In production, use Twilio SDK:
    // const client = require('twilio')(WHATSAPP_TWILIO_ACCOUNT_SID, WHATSAPP_TWILIO_AUTH_TOKEN);
    // await client.messages.create({
    //   from: `whatsapp:${WHATSAPP_TWILIO_FROM}`,
    //   to: `whatsapp:+${phone}`,
    //   body: message,
    // });

    return {
      success: true,
      provider: 'whatsapp',
      channel: 'WHATSAPP',
      recipient: payload.recipientPhone,
      metadata: {
        variant: 'twilio',
        accountSid: WHATSAPP_TWILIO_ACCOUNT_SID,
        from: WHATSAPP_TWILIO_FROM,
        message,
      },
    };
  } catch (error: any) {
    return {
      success: false,
      provider: 'whatsapp',
      channel: 'WHATSAPP',
      error: `Twilio error: ${error.message}`,
    };
  }
}

/**
 * Sends WhatsApp message via Z-API
 */
async function sendViaZApi(payload: DispatchPayload): Promise<DispatchResult> {
  if (!WHATSAPP_ZAPI_INSTANCE || !WHATSAPP_ZAPI_TOKEN) {
    return {
      success: false,
      provider: 'whatsapp',
      channel: 'WHATSAPP',
      error: 'Z-API credentials not configured',
    };
  }

  if (!payload.recipientPhone) {
    return {
      success: false,
      provider: 'whatsapp',
      channel: 'WHATSAPP',
      error: 'Phone number is required for WhatsApp dispatch',
    };
  }

  try {
    const phone = normalizePhone(payload.recipientPhone);
    const message = generateWhatsAppMessage({
      recipientName: payload.recipientName,
      rewardName: payload.rewardName,
      quantity: payload.quantity,
      totalPoints: payload.totalPoints,
      instructions: payload.instructions,
    });

    // Z-API call would go here
    console.log(`[Z-API] Sending WhatsApp to ${phone}: ${message.substring(0, 50)}...`);

    // In production, use Z-API:
    // const response = await fetch(`https://api.z-api.io/instances/${WHATSAPP_ZAPI_INSTANCE}/token/${WHATSAPP_ZAPI_TOKEN}/send-text`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ phone, message }),
    // });

    return {
      success: true,
      provider: 'whatsapp',
      channel: 'WHATSAPP',
      recipient: payload.recipientPhone,
      metadata: {
        variant: 'z-api',
        instance: WHATSAPP_ZAPI_INSTANCE,
        message,
      },
    };
  } catch (error: any) {
    return {
      success: false,
      provider: 'whatsapp',
      channel: 'WHATSAPP',
      error: `Z-API error: ${error.message}`,
    };
  }
}

/**
 * Main WhatsApp dispatch function
 */
export async function sendWhatsApp(payload: DispatchPayload): Promise<DispatchResult> {
  switch (WHATSAPP_VARIANT) {
    case 'twilio':
      return sendViaTwilio(payload);
    case 'z-api':
      return sendViaZApi(payload);
    case 'wa.me':
    default:
      return sendViaWaMe(payload);
  }
}
