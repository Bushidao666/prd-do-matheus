import { buildApp } from './app.js';
import { env } from './env.js';

let app: Awaited<ReturnType<typeof buildApp>>;

async function start() {
  try {
    app = await buildApp();
    await app.listen({
      host: env.FASTIFY_HOST,
      port: env.FASTIFY_PORT
    });
    app.log.info({ host: env.FASTIFY_HOST, port: env.FASTIFY_PORT }, 'HTTP server listening');
  } catch (error) {
    console.error('Failed to start Fastify server', error);
    process.exit(1);
  }
}

start();

async function shutdown(signal: NodeJS.Signals) {
  app.log.info({ signal }, 'Received shutdown signal');
  try {
    await app.close();
    app.log.info('Fastify server closed gracefully');
    process.exit(0);
  } catch (error) {
    app.log.error(error, 'Error during graceful shutdown');
    process.exit(1);
  }
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void shutdown(signal);
  });
}
