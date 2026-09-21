import { FastifyInstance } from 'fastify';
import { WatchwareDatabaseClient } from '@watchware/db';
import { NotFoundError } from '@watchware/errors';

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
}
