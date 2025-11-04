import { config } from 'dotenv';
import { z } from 'zod';

config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  FASTIFY_HOST: z.string().min(1).default('0.0.0.0'),
  FASTIFY_PORT: z.coerce.number().int().positive().default(3333),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent']).default('info'),
  // SECURITY FIX: Removed insecure default, enforced minimum 32 characters
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters for security'),
  DATABASE_URL: z.string().url().optional(),
  // SECURITY FIX: Added CORS whitelist configuration
  ALLOWED_ORIGINS: z.string().optional().default('http://localhost:3000')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formatted = parsed.error.format();
  console.error('Invalid environment variables', formatted);
  throw new Error('Invalid environment variables');
}

export const env = parsed.data;
export type Env = typeof env;
