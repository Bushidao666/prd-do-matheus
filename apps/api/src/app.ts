import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { FastifyInstance } from 'fastify';
import { env } from './env.js';
import { logger } from './logger.js';
import { errorHandler } from './middleware/error-handler.js';
import { systemRoutes } from './routes/system/index.js';
import { authRoutes } from './routes/auth/index.js';
import { usersRoutes } from './routes/users/index.js';
import { partnersRoutes } from './routes/partners/index.js';
import { rewardsRoutes } from './routes/rewards/index.js';
import { ledgerRoutes } from './routes/ledger/index.js';
import { redemptionsRoutes } from './routes/redemptions/index.js';
import { importsRoutes } from './routes/imports/index.js';
import { exportsRoutes } from './routes/exports/index.js';

declare module 'fastify' {
  interface FastifyInstance {
    config: typeof env;
  }
}

export async function buildApp() {
  const app = Fastify({ logger });

  app.decorate('config', env);

  // Register error handler
  app.setErrorHandler(errorHandler);

  // Register plugins
  // SECURITY FIX: Replaced wildcard CORS with whitelist to prevent CSRF attacks
  await app.register(cors, {
    origin: (origin, callback) => {
      const allowedOrigins = env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'];

      // Allow requests with no origin (like mobile apps, Postman, curl)
      if (!origin) {
        callback(null, true);
        return;
      }

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'), false);
      }
    },
    credentials: true
  });
  await app.register(helmet);

  // SECURITY FIX: Register rate limiting to prevent brute force attacks
  await app.register(rateLimit, {
    global: false, // We'll apply rate limiting per-route
    max: 100, // Default global limit
    timeWindow: '1 minute'
  });

  // Register multipart for file uploads
  await app.register(import('@fastify/multipart'), {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB max
    },
  });

  // Register routes
  await app.register(systemRoutes, { prefix: '/api' });
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(usersRoutes, { prefix: '/api/users' });
  await app.register(partnersRoutes, { prefix: '/api/partners' });
  await app.register(rewardsRoutes, { prefix: '/api/rewards' });
  await app.register(ledgerRoutes, { prefix: '/api/users' });
  await app.register(redemptionsRoutes, { prefix: '/api/redemptions' });
  await app.register(importsRoutes, { prefix: '/api/imports' });
  await app.register(exportsRoutes, { prefix: '/api/exports' });

  return app;
}
