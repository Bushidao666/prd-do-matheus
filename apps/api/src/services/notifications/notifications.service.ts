/**
 * Notification Service
 *
 * Handles sending notification emails for various events:
 * - Points earned/added
 * - Redemption status changes
 * - Password reset
 */

import nodemailer, { Transporter } from 'nodemailer';
import { User, RedemptionStatus } from '@prisma/client';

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
const NOTIFICATIONS_ENABLED = process.env.NOTIFICATIONS_ENABLED !== 'false';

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
 * Generic email sending function
 */
async function sendEmail(
  to: string,
  subject: string,
  html: string,
  text: string
): Promise<boolean> {
  if (!NOTIFICATIONS_ENABLED) {
    console.log(`[Notifications] Email notifications disabled. Would send to ${to}: ${subject}`);
    return true;
  }

  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: `"${SMTP_FROM_NAME}" <${SMTP_FROM}>`,
      to,
      subject,
      text,
      html,
    });

    console.log(`[Notifications] Email sent to ${to}: ${info.messageId}`);
    return true;
  } catch (error: any) {
    console.error(`[Notifications] Error sending email to ${to}:`, error);
    return false;
  }
}

/**
 * Send email notification when points are added to user's account
 */
export async function sendPointsEarnedEmail(
  user: Pick<User, 'email' | 'name'>,
  points: number,
  description?: string
): Promise<boolean> {
  const subject = `Você ganhou ${points} pontos!`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #4CAF50; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
        .content { background-color: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-top: none; border-radius: 0 0 5px 5px; }
        .points { font-size: 48px; font-weight: bold; color: #4CAF50; text-align: center; margin: 20px 0; }
        .description { background-color: white; padding: 15px; border-left: 4px solid #4CAF50; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Pontos Adicionados!</h1>
        </div>
        <div class="content">
          <p>Olá, <strong>${user.name}</strong>!</p>
          <p>Você acaba de receber pontos na sua conta:</p>
          <div class="points">+${points} pontos</div>
          ${description ? `<div class="description"><strong>Detalhes:</strong><br>${description}</div>` : ''}
          <p>Continue acumulando pontos e aproveite as recompensas disponíveis!</p>
        </div>
        <div class="footer">
          <p>Este é um email automático. Por favor, não responda.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
Olá, ${user.name}!

Você acaba de receber pontos na sua conta:

+${points} pontos

${description ? `Detalhes: ${description}` : ''}

Continue acumulando pontos e aproveite as recompensas disponíveis!
  `.trim();

  return sendEmail(user.email, subject, html, text);
}

/**
 * Send email notification when redemption status changes
 */
export async function sendRedemptionStatusEmail(
  user: Pick<User, 'email' | 'name'>,
  redemption: {
    id: string;
    rewardName: string;
    quantity: number;
    totalPoints: number;
    status: RedemptionStatus;
    rejectionReason?: string | null;
  }
): Promise<boolean> {
  let subject: string;
  let statusMessage: string;
  let statusColor: string;

  switch (redemption.status) {
    case RedemptionStatus.APPROVED:
      subject = 'Seu resgate foi aprovado!';
      statusMessage = 'aprovado';
      statusColor = '#4CAF50';
      break;
    case RedemptionStatus.REJECTED:
      subject = 'Seu resgate foi rejeitado';
      statusMessage = 'rejeitado';
      statusColor = '#f44336';
      break;
    case RedemptionStatus.DISPATCHED:
      subject = 'Seu resgate foi enviado!';
      statusMessage = 'enviado';
      statusColor = '#2196F3';
      break;
    case RedemptionStatus.CANCELLED:
      subject = 'Seu resgate foi cancelado';
      statusMessage = 'cancelado';
      statusColor = '#FF9800';
      break;
    default:
      subject = 'Atualização sobre seu resgate';
      statusMessage = redemption.status.toLowerCase();
      statusColor = '#757575';
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: ${statusColor}; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
        .content { background-color: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-top: none; border-radius: 0 0 5px 5px; }
        .status-badge { display: inline-block; background-color: ${statusColor}; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; text-transform: uppercase; }
        .details { background-color: white; padding: 20px; margin: 20px 0; border-radius: 5px; }
        .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #eee; }
        .detail-label { font-weight: bold; }
        .rejection-reason { background-color: #ffebee; padding: 15px; border-left: 4px solid #f44336; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Atualização de Resgate</h1>
        </div>
        <div class="content">
          <p>Olá, <strong>${user.name}</strong>!</p>
          <p>Seu resgate foi <span class="status-badge">${statusMessage}</span></p>

          <div class="details">
            <div class="detail-row">
              <span class="detail-label">Produto:</span>
              <span>${redemption.rewardName}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Quantidade:</span>
              <span>${redemption.quantity}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Pontos:</span>
              <span>${redemption.totalPoints}</span>
            </div>
          </div>

          ${redemption.status === RedemptionStatus.REJECTED && redemption.rejectionReason
            ? `<div class="rejection-reason">
                 <strong>Motivo da rejeição:</strong><br>
                 ${redemption.rejectionReason}
               </div>
               <p>Seus pontos foram devolvidos à sua conta.</p>`
            : ''}

          ${redemption.status === RedemptionStatus.APPROVED
            ? '<p>Seu resgate está sendo processado e será enviado em breve.</p>'
            : ''}

          ${redemption.status === RedemptionStatus.DISPATCHED
            ? '<p>Seu resgate foi enviado! Você deverá recebê-lo em breve.</p>'
            : ''}
        </div>
        <div class="footer">
          <p>Este é um email automático. Por favor, não responda.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
Olá, ${user.name}!

Seu resgate foi ${statusMessage.toUpperCase()}.

Detalhes do resgate:
- Produto: ${redemption.rewardName}
- Quantidade: ${redemption.quantity}
- Pontos: ${redemption.totalPoints}

${redemption.status === RedemptionStatus.REJECTED && redemption.rejectionReason
    ? `Motivo da rejeição: ${redemption.rejectionReason}\n\nSeus pontos foram devolvidos à sua conta.`
    : ''}

${redemption.status === RedemptionStatus.APPROVED
    ? 'Seu resgate está sendo processado e será enviado em breve.'
    : ''}

${redemption.status === RedemptionStatus.DISPATCHED
    ? 'Seu resgate foi enviado! Você deverá recebê-lo em breve.'
    : ''}
  `.trim();

  return sendEmail(user.email, subject, html, text);
}

/**
 * Send password reset email with token
 */
export async function sendPasswordResetEmail(
  user: Pick<User, 'email' | 'name'>,
  resetToken: string
): Promise<boolean> {
  const subject = 'Recuperação de senha';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #2196F3; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
        .content { background-color: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-top: none; border-radius: 0 0 5px 5px; }
        .token { font-size: 32px; font-weight: bold; text-align: center; background-color: white; padding: 20px; margin: 20px 0; border: 2px dashed #2196F3; border-radius: 5px; letter-spacing: 5px; }
        .warning { background-color: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Recuperação de Senha</h1>
        </div>
        <div class="content">
          <p>Olá, <strong>${user.name}</strong>!</p>
          <p>Você solicitou a recuperação de senha da sua conta. Use o código abaixo para redefinir sua senha:</p>

          <div class="token">${resetToken}</div>

          <p>Este código é válido por <strong>1 hora</strong>.</p>

          <div class="warning">
            <strong>⚠️ Atenção:</strong> Se você não solicitou esta recuperação de senha, ignore este email. Sua conta permanecerá segura.
          </div>
        </div>
        <div class="footer">
          <p>Este é um email automático. Por favor, não responda.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `
Olá, ${user.name}!

Você solicitou a recuperação de senha da sua conta. Use o código abaixo para redefinir sua senha:

Código: ${resetToken}

Este código é válido por 1 hora.

⚠️ ATENÇÃO: Se você não solicitou esta recuperação de senha, ignore este email. Sua conta permanecerá segura.
  `.trim();

  return sendEmail(user.email, subject, html, text);
}
