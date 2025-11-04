/**
 * Dispatch Message Templates
 *
 * SECURITY FIX: Replaced Handlebars with template literals to prevent template injection attacks.
 * All user inputs are now safely interpolated without code execution risk.
 */

import { TemplateData } from './types.js';

/**
 * Escapes special characters to prevent injection attacks
 */
function escapeText(text: string | undefined | null): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/**
 * WhatsApp message template (plain text - no HTML escaping needed)
 */
function generateWhatsAppTemplate(data: TemplateData): string {
  let message = `Olá ${data.recipientName}! 🎉

Parabéns! Seu resgate foi aprovado:

📦 Recompensa: ${data.rewardName}
🔢 Quantidade: ${data.quantity}
💰 Pontos utilizados: ${data.totalPoints}`;

  if (data.instructions) {
    message += `

📝 Instruções:
${data.instructions}`;
  }

  message += `

Agradecemos pela sua participação!`;

  return message;
}

/**
 * Email subject template
 */
function generateEmailSubjectTemplate(data: TemplateData): string {
  return `Resgate Aprovado: ${data.rewardName}`;
}

/**
 * Email body template (HTML) - with proper HTML escaping
 */
function generateEmailBodyTemplate(data: TemplateData): string {
  const recipientName = escapeText(data.recipientName);
  const rewardName = escapeText(data.rewardName);
  const quantity = escapeText(String(data.quantity));
  const totalPoints = escapeText(String(data.totalPoints));
  const instructions = data.instructions ? escapeText(data.instructions) : null;

  let instructionsBlock = '';
  if (instructions) {
    instructionsBlock = `
    <div class="instructions">
      <strong>📝 Instruções:</strong>
      <p>${instructions}</p>
    </div>`;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background-color: #4CAF50;
      color: white;
      padding: 20px;
      text-align: center;
      border-radius: 8px 8px 0 0;
    }
    .content {
      background-color: #f9f9f9;
      padding: 30px;
      border: 1px solid #ddd;
      border-radius: 0 0 8px 8px;
    }
    .info-block {
      background-color: white;
      padding: 15px;
      margin: 15px 0;
      border-left: 4px solid #4CAF50;
    }
    .info-block strong {
      display: block;
      margin-bottom: 5px;
      color: #4CAF50;
    }
    .instructions {
      background-color: #fff3cd;
      border-left: 4px solid #ffc107;
      padding: 15px;
      margin: 15px 0;
    }
    .footer {
      text-align: center;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #ddd;
      color: #666;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>Resgate Aprovado! 🎉</h1>
  </div>

  <div class="content">
    <p>Olá <strong>${recipientName}</strong>,</p>

    <p>Parabéns! Seu resgate foi aprovado com sucesso.</p>

    <div class="info-block">
      <strong>📦 Recompensa</strong>
      ${rewardName}
    </div>

    <div class="info-block">
      <strong>🔢 Quantidade</strong>
      ${quantity}
    </div>

    <div class="info-block">
      <strong>💰 Pontos Utilizados</strong>
      ${totalPoints}
    </div>
${instructionsBlock}
    <p>Agradecemos pela sua participação no nosso programa de recompensas!</p>
  </div>

  <div class="footer">
    <p>Esta é uma mensagem automática, por favor não responda.</p>
  </div>
</body>
</html>`;
}

/**
 * Email body template (Plain Text)
 */
function generateEmailTextTemplate(data: TemplateData): string {
  let text = `Olá ${data.recipientName},

Parabéns! Seu resgate foi aprovado com sucesso.

Recompensa: ${data.rewardName}
Quantidade: ${data.quantity}
Pontos Utilizados: ${data.totalPoints}`;

  if (data.instructions) {
    text += `

Instruções:
${data.instructions}`;
  }

  text += `

Agradecemos pela sua participação no nosso programa de recompensas!

---
Esta é uma mensagem automática, por favor não responda.`;

  return text;
}

/**
 * TXT file template
 */
function generateTxtFileTemplate(data: TemplateData & { timestamp?: string; redemptionId?: string }): string {
  let text = `=================================================
NOTIFICAÇÃO DE RESGATE
=================================================

Data/Hora: ${data.timestamp || new Date().toLocaleString('pt-BR')}
ID do Resgate: ${data.redemptionId || 'N/A'}

-------------------------------------------------
DESTINATÁRIO
-------------------------------------------------
Nome: ${data.recipientName}`;

  if (data.recipientPhone) {
    text += `
Telefone: ${data.recipientPhone}`;
  }

  if (data.recipientEmail) {
    text += `
Email: ${data.recipientEmail}`;
  }

  text += `

-------------------------------------------------
DETALHES DO RESGATE
-------------------------------------------------
Recompensa: ${data.rewardName}
Quantidade: ${data.quantity}
Pontos Utilizados: ${data.totalPoints}`;

  if (data.instructions) {
    text += `

-------------------------------------------------
INSTRUÇÕES
-------------------------------------------------
${data.instructions}`;
  }

  text += `

=================================================`;

  return text;
}

/**
 * Generates WhatsApp message from template
 * SECURITY FIX: Now uses safe template literals instead of Handlebars
 */
export function generateWhatsAppMessage(data: TemplateData): string {
  return generateWhatsAppTemplate(data);
}

/**
 * Generates email subject from template
 * SECURITY FIX: Now uses safe template literals instead of Handlebars
 */
export function generateEmailSubject(data: TemplateData): string {
  return generateEmailSubjectTemplate(data);
}

/**
 * Generates email body (HTML) from template
 * SECURITY FIX: Now uses safe template literals with HTML escaping
 */
export function generateEmailBody(data: TemplateData): string {
  return generateEmailBodyTemplate(data);
}

/**
 * Generates email body (plain text) from template
 * SECURITY FIX: Now uses safe template literals instead of Handlebars
 */
export function generateEmailText(data: TemplateData): string {
  return generateEmailTextTemplate(data);
}

/**
 * Generates TXT file content from template
 * SECURITY FIX: Now uses safe template literals instead of Handlebars
 */
export function generateTxtFile(data: TemplateData): string {
  return generateTxtFileTemplate({
    ...data,
    timestamp: new Date().toLocaleString('pt-BR'),
  });
}
