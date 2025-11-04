import { createRequire } from 'node:module';
import type { FastifyInstance } from 'fastify';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';

const require = createRequire(import.meta.url);
const packageJson = require('../../../package.json') as { version?: string };
const appVersion = packageJson.version ?? '0.0.0';

describe('system routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responds with ok for /api/health', async () => {
    const response = await request(app.server).get('/api/health');

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('returns version metadata for /api/version', async () => {
    const response = await request(app.server).get('/api/version');

    expect(response.statusCode).toBe(200);
    expect(response.body.version).toBe(appVersion);
    expect(typeof response.body.uptimeSeconds).toBe('number');
    expect(response.body.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(Object.keys(response.body).sort()).toEqual(['uptimeSeconds', 'version']);
  });
});
