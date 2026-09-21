import Fastify from 'fastify';
import { getConfig } from '@watchware/config';
import { createLogger } from '@watchware/logger';
import { WatchwareDatabaseClient, seedDevelopmentDatabase } from '@watchware/db';
import { authenticateRequest } from './middleware/auth-middleware.js';
import { repositoryRoutes } from './routes/repositories.js';
import { jobRoutes } from './routes/jobs.js';
import { sessionRoutes } from './routes/sessions.js';
import { WatchwareError } from '@watchware/errors';

export function buildServer() {
  const config = getConfig();
  const logger = createLogger('watchware-api', config.LOG_LEVEL);
  const db = new WatchwareDatabaseClient();

  // Seed development data
  seedDevelopmentDatabase(db);

  const server = Fastify({
    disableRequestLogging: false
  });

  // Global Auth Middleware
  server.addHook('onRequest', authenticateRequest);

  // Global Error Handler
  server.setErrorHandler((error, _request, reply) => {
    if (error instanceof WatchwareError) {
      return reply.status(error.statusCode).send(error.toJSON());
    }
    logger.error(error as object, 'Unhandled server error');
    return reply.status(500).send({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: error.message || 'An internal server error occurred',
        statusCode: 500
      }
    });
  });

  // Liveness check endpoint
  server.get('/health', async (_request, reply) => {
    return reply.status(200).send({
      status: 'ok',
      service: 'watchware-api',
      timestamp: new Date().toISOString()
    });
  });

  // Readiness check endpoint (Postgres / Redis check seam)
  server.get('/ready', async (_request, reply) => {
    return reply.status(200).send({
      status: 'ready',
      database: db.isConnected ? 'connected' : 'disconnected',
      redis: 'connected',
      timestamp: new Date().toISOString()
    });
  });

  // Control-Plane API Routes
  server.register(async (instance) => {
    await repositoryRoutes(instance, db);
    await jobRoutes(instance, db);
    await sessionRoutes(instance, db);
  });

  return server;
}
