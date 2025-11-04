/**
 * Exports Routes
 */

import { FastifyInstance } from 'fastify';
import { exportReportsRoutes } from './reports.js';

export async function exportsRoutes(fastify: FastifyInstance) {
  await fastify.register(exportReportsRoutes);
}
