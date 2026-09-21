import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildServer } from '../apps/api/src/server.js';
import { normalizeGitHubUrl } from '../apps/api/src/utils/github-url-normalizer.js';

describe('Watchware Control-Plane API & Security Foundation', () => {
  let app: ReturnType<typeof buildServer>;

  beforeAll(async () => {
    app = buildServer();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('normalizes GitHub URLs accurately', () => {
    const norm1 = normalizeGitHubUrl('https://github.com/facebook/react');
    expect(norm1.owner).toBe('facebook');
    expect(norm1.repository).toBe('react');
    expect(norm1.requestedRef).toBe('main');

    const norm2 = normalizeGitHubUrl('https://github.com/vercel/next.js/tree/canary');
    expect(norm2.owner).toBe('vercel');
    expect(norm2.repository).toBe('next.js');
    expect(norm2.requestedRef).toBe('canary');
  });

  it('submits a valid repository and creates a durable analysis job record', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/repositories/submit',
      payload: {
        repositoryUrl: 'https://github.com/expressjs/express',
        learningIntent: 'UNDERSTAND',
        depth: 'BALANCED',
        branchRef: 'master'
      }
    });

    expect(response.statusCode).toBe(201);
    const body = JSON.parse(response.payload);
    expect(body.job).toBeDefined();
    expect(body.job.id).toBeDefined();
    expect(body.job.currentStage).toBe('REPOSITORY_INGESTION');
    expect(body.isDuplicate).toBe(false);
  });

  it('deduplicates identical repository snapshot submissions without triggering duplicate work', async () => {
    const submissionPayload = {
      repositoryUrl: 'https://github.com/pallets/flask',
      learningIntent: 'ARCHITECTURE_REVIEW',
      depth: 'DEEP_DIVE',
      branchRef: 'main'
    };

    // First submission -> Creates new job
    const res1 = await app.inject({
      method: 'POST',
      url: '/api/repositories/submit',
      payload: submissionPayload
    });
    expect(res1.statusCode).toBe(201);
    const body1 = JSON.parse(res1.payload);
    expect(body1.isDuplicate).toBe(false);

    // Second submission with same snapshot -> Deduplicates and returns existing job
    const res2 = await app.inject({
      method: 'POST',
      url: '/api/repositories/submit',
      payload: submissionPayload
    });
    expect(res2.statusCode).toBe(200);
    const body2 = JSON.parse(res2.payload);
    expect(body2.isDuplicate).toBe(true);
    expect(body2.job.id).toBe(body1.job.id);
  });

  it('fetches job status and job stages via control-plane endpoints', async () => {
    const submitRes = await app.inject({
      method: 'POST',
      url: '/api/repositories/submit',
      payload: {
        repositoryUrl: 'https://github.com/fastify/fastify',
        learningIntent: 'MODIFY'
      }
    });
    const { job } = JSON.parse(submitRes.payload);

    const jobRes = await app.inject({
      method: 'GET',
      url: `/api/jobs/${job.id}`
    });
    expect(jobRes.statusCode).toBe(200);

    const stagesRes = await app.inject({
      method: 'GET',
      url: `/api/jobs/${job.id}/stages`
    });
    expect(stagesRes.statusCode).toBe(200);
    const stagesBody = JSON.parse(stagesRes.payload);
    expect(stagesBody.currentStage).toBe('REPOSITORY_INGESTION');
  });

  it('retrieves seeded sessions, chapter details, and scene records', async () => {
    const sessionsRes = await app.inject({
      method: 'GET',
      url: '/api/sessions'
    });
    expect(sessionsRes.statusCode).toBe(200);
    const { sessions } = JSON.parse(sessionsRes.payload);
    expect(sessions.length).toBeGreaterThan(0);

    const seedSession = sessions[0];
    const sessionDetailRes = await app.inject({
      method: 'GET',
      url: `/api/sessions/${seedSession.id}`
    });
    expect(sessionDetailRes.statusCode).toBe(200);

    const chapterRes = await app.inject({
      method: 'GET',
      url: `/api/chapters/${seedSession.activeChapterId}`
    });
    expect(chapterRes.statusCode).toBe(200);
  });
});
