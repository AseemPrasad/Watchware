import { FastifyInstance } from 'fastify';
import { WatchwareDatabaseClient, SessionRepository, LearningRepository } from '@watchware/db';
import { NotFoundError } from '@watchware/errors';

export async function sessionRoutes(server: FastifyInstance, db: WatchwareDatabaseClient) {
  const sessionRepo = new SessionRepository(db);
  const learningRepo = new LearningRepository(db);

  // GET /api/sessions
  server.get('/api/sessions', async (_request, reply) => {
    const sessions = Array.from(db.getTable('sessions').values());
    return reply.status(200).send({ sessions });
  });

  // GET /api/sessions/:id
  server.get('/api/sessions/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const session = await sessionRepo.getSessionById(id);

    if (!session) {
      throw new NotFoundError(`Session ${id} not found`);
    }

    return reply.status(200).send({ session });
  });

  // GET /api/chapters/:id
  server.get('/api/chapters/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const chapter = db.getTable('chapters').get(id);

    if (!chapter) {
      throw new NotFoundError(`Chapter ${id} not found`);
    }

    const scenes = await learningRepo.getScenesByChapter(id);

    return reply.status(200).send({
      chapter,
      scenes
    });
  });

  // GET /api/scenes/:id
  server.get('/api/scenes/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const scene = db.getTable('scenes').get(id);

    if (!scene) {
      throw new NotFoundError(`Scene ${id} not found`);
    }

    return reply.status(200).send({ scene });
  });
}
