import { FastifyInstance } from 'fastify';
import { WatchwareDatabaseClient } from '@watchware/db';
import { NotFoundError } from '@watchware/errors';
import { StageEventBroadcaster } from '@watchware/core';

export async function jobRoutes(server: FastifyInstance, db: WatchwareDatabaseClient) {
  // GET /api/jobs/:id
  server.get('/api/jobs/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const job = db.getTable('analysis_jobs').get(id);

    if (!job) {
      throw new NotFoundError(`Analysis job ${id} not found`);
    }

    return reply.status(200).send({ job });
  });

  // GET /api/jobs/:id/stages
  server.get('/api/jobs/:id/stages', async (request, reply) => {
    const { id } = request.params as { id: string };
    const job = db.getTable('analysis_jobs').get(id);

    if (!job) {
      throw new NotFoundError(`Analysis job ${id} not found`);
    }

    return reply.status(200).send({
      jobId: id,
      currentStage: job.currentStage,
      status: job.status,
      stages: job.stages ?? []
    });
  });

  // GET /api/jobs/:id/events (Server-Sent Events streaming)
  server.get('/api/jobs/:id/events', async (request, reply) => {
    const { id } = request.params as { id: string };
    const job = db.getTable('analysis_jobs').get(id);

    if (!job) {
      throw new NotFoundError(`Analysis job ${id} not found`);
    }

    reply.raw.setHeader('Content-Type', 'text/event-stream');
    reply.raw.setHeader('Cache-Control', 'no-cache');
    reply.raw.setHeader('Connection', 'keep-alive');
    reply.raw.setHeader('Access-Control-Allow-Origin', '*');
    reply.raw.setHeader('X-Accel-Buffering', 'no');
    reply.raw.setHeader('Content-Encoding', 'none');

    // Send initial status frame
    reply.raw.write(`event: initial\ndata: ${JSON.stringify({ jobId: id, status: job.status, stage: job.currentStage })}\n\n`);

    const broadcaster = StageEventBroadcaster.getInstance();
    const unsubscribe = broadcaster.subscribe(id, (event) => {
      reply.raw.write(`event: progress\ndata: ${JSON.stringify(event)}\n\n`);
    });

    request.raw.on('close', () => {
      unsubscribe();
    });
  });
}

