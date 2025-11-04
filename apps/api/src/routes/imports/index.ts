/**
 * Imports Routes
 */

import { FastifyInstance } from 'fastify';
import { importUsersRoutes } from './users.js';
import { importPointsRoutes } from './points.js';

export async function importsRoutes(fastify: FastifyInstance) {
  await fastify.register(importUsersRoutes);
  await fastify.register(importPointsRoutes);
}
