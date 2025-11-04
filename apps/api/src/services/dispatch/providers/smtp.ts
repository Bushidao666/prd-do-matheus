/**
 * SMTP/Email Dispatch Provider
 *
 * Sends email notifications via Nodemailer
 */

import nodemailer, { Transporter } from 'nodemailer';
import { DispatchPayload, DispatchResult } from '../types.js';
import { generateEmailSubject, generateEmailBody, generateEmailText } from '../templates.js';

/**
 * SMTP configuration from environment
 */
const SMTP_HOST = process.env.SMTP_HOST || 'localhost';
const SMTP_PORT = parseInt(process.env.SMTP_PORT || '587', 10);
const SMTP_SECURE = process.env.SMTP_SECURE === 'true';
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const SMTP_FROM = process.env.SMTP_FROM || 'noreply@example.com';
const SMTP_FROM_NAME = process.env.SMTP_FROM_NAME || 'Programa de Recompensas';

let transporter: Transporter | null = null;

/**
 * Initializes SMTP transporter
 */
function getTransporter(): Transporter {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: SMTP_USER && SMTP_PASS ? {
        user: SMTP_USER,
        pass: SMTP_PASS,
      } : undefined,
    });
  }
  return transporter;
}

/**
 * Validates email address to prevent SMTP header injection
 * FIX P1-6: Email validation to prevent SMTP injection attacks
 */
function validateEmail(email: string): boolean {
  // Check for SMTP header injection attempts (CR/LF characters)
  if (/[\r\n]/.test(email)) {
    return false;
  }

  // Basic RFC 5322 email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Sends email via SMTP
 */
export async function sendEmail(payload: DispatchPayload): Promise<DispatchResult> {
  if (!payload.recipientEmail) {
    return {
      success: false,
      provider: 'smtp',
      channel: 'EMAIL',
      error: 'Email address is required for email dispatch',
    };
  }

  // FIX P1-6: Validate email to prevent SMTP header injection
  if (!validateEmail(payload.recipientEmail)) {
    return {
      success: false,
      provider: 'smtp',
      channel: 'EMAIL',
      error: 'Invalid email address format or potential injection attempt detected',
    };
  }

  try {
    const subject = generateEmailSubject({
      recipientName: payload.recipientName,
      rewardName: payload.rewardName,
      quantity: payload.quantity,
      totalPoints: payload.totalPoints,
      instructions: payload.instructions,
    });

    const html = generateEmailBody({
      recipientName: payload.recipientName,
      rewardName: payload.rewardName,
      quantity: payload.quantity,
      totalPoints: payload.totalPoints,
      instructions: payload.instructions,
    });

    const text = generateEmailText({
      recipientName: payload.recipientName,
      rewardName: payload.rewardName,
      quantity: payload.quantity,
      totalPoints: payload.totalPoints,
      instructions: payload.instructions,
    });

    const transporter = getTransporter();

    const info = await transporter.sendMail({
      from: `"${SMTP_FROM_NAME}" <${SMTP_FROM}>`,
      to: payload.recipientEmail,
      subject,
      text,
      html,
    });

    console.log(`[SMTP] Email sent to ${payload.recipientEmail}: ${info.messageId}`);

    return {
      success: true,
      provider: 'smtp',
      channel: 'EMAIL',
      recipient: payload.recipientEmail,
      metadata: {
        messageId: info.messageId,
        subject,
        from: SMTP_FROM,
      },
    };
  } catch (error: any) {
    console.error(`[SMTP] Error sending email:`, error);
    return {
      success: false,
      provider: 'smtp',
      channel: 'EMAIL',
      error: `SMTP error: ${error.message}`,
    };
  }
}

/**
 * Verifies SMTP connection
 */
export async function verifyConnection(): Promise<boolean> {
  try {
    const transporter = getTransporter();
    await transporter.verify();
    console.log('[SMTP] Connection verified');
    return true;
  } catch (error) {
    console.error('[SMTP] Connection verification failed:', error);
    return false;
  }
}
