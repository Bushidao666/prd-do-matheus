import pino from 'pino';
import { env } from './env.js';

const isDevelopment = env.NODE_ENV === 'development';

export const logger = pino({
  level: env.LOG_LEVEL,
  transport: isDevelopment
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'HH:MM:ss Z'
        }
      }
    : undefined
});

export function maskSensitive<T extends Record<string, unknown>>(payload: T): T {
  // TODO(codex-backend-audit): implementar mascaramento de PII conforme BR-SEC-004
  return payload;
}
