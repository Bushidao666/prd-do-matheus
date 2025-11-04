import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyPluginAsync } from 'fastify';

const require = createRequire(import.meta.url);
const currentDir = dirname(fileURLToPath(import.meta.url));
const packageJsonPath = resolve(currentDir, '../../../../../package.json');
const packageJson = require(packageJsonPath) as { version?: string };
const appVersion = packageJson.version ?? '0.0.0';

export const systemRoutes: FastifyPluginAsync = async (app) => {
  app.get('/health', async () => ({ status: 'ok' }));

  app.get('/version', async () => ({
    version: appVersion,
    uptimeSeconds: Math.round(process.uptime())
  }));
};
