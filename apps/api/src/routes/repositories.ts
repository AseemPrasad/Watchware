import { FastifyInstance } from 'fastify';
import { RepositorySubmissionRequestSchema } from '@watchware/contracts';
import { WatchwareDatabaseClient, SnapshotRepository } from '@watchware/db';
import { normalizeGitHubUrl } from '../utils/github-url-normalizer.js';
import { ValidationError } from '@watchware/errors';
import { randomUUID } from 'crypto';

export async function repositoryRoutes(server: FastifyInstance, db: WatchwareDatabaseClient) {
  const snapshotRepo = new SnapshotRepository(db);

  // POST /api/repositories/submit
  server.post('/api/repositories/submit', async (request, reply) => {
    const parseResult = RepositorySubmissionRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      throw new ValidationError('Invalid repository submission request', {
        errors: parseResult.error.format()
      });
    }

    const { repositoryUrl, learningIntent, depth, branchRef, targetAreas } = parseResult.data;
    const normalized = normalizeGitHubUrl(repositoryUrl, branchRef);

    // 1. Find or create Repository
    let repository = await snapshotRepo.findSnapshotByCommit(normalized.canonicalUrl, 'any');
    let repoRecord = Array.from(db.getTable('repositories').values()).find(
      (r) => r.url === normalized.canonicalUrl
    );

    if (!repoRecord) {
      const repoId = randomUUID();
      repoRecord = {
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: repoId,
        url: normalized.canonicalUrl,
        owner: normalized.owner,
        name: normalized.repository,
        defaultBranch: normalized.requestedRef,
        metadata: {
          submittedBy: request.user?.id,
          learningIntent,
          depth,
          targetAreas: targetAreas ?? []
        }
      };
      await snapshotRepo.createRepository(repoRecord);
    }

    // 2. Compute snapshot commit identity
    const commitHash = `commit_${normalized.requestedRef}_head`;

    // 3. Find or create Snapshot
    let snapshotRecord = await snapshotRepo.findSnapshotByCommit(repoRecord.id, commitHash);
    if (!snapshotRecord) {
      const snapshotId = randomUUID();
      snapshotRecord = {
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: snapshotId,
        repositoryId: repoRecord.id,
        commitHash,
        treeHash: `tree_${commitHash}`,
        snapshotTimestamp: new Date().toISOString()
      };
      await snapshotRepo.createSnapshot(snapshotRecord);
    }

    // 4. Job Deduplication Check: Prevent duplicate work for same immutable snapshot
    const jobsTable = db.getTable('analysis_jobs');
    let existingJob = Array.from(jobsTable.values()).find(
      (job) => job.snapshotId === snapshotRecord.id && (job.status === 'RUNNING' || job.status === 'COMPLETED' || job.status === 'PENDING')
    );

    if (existingJob) {
      return reply.status(200).send({
        job: existingJob,
        isDuplicate: true,
        message: 'Analysis job already exists for this repository snapshot. Returning existing job.'
      });
    }

    // 5. Create new AnalysisJob
    const jobId = randomUUID();
    const stageId = randomUUID();
    const newJob = {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: jobId,
      repositoryId: repoRecord.id,
      snapshotId: snapshotRecord.id,
      currentStage: 'REPOSITORY_INGESTION',
      status: 'PENDING',
      stages: [
        {
          schemaVersion: '1.0',
          createdAt: new Date().toISOString(),
          id: stageId,
          jobId,
          stageType: 'REPOSITORY_INGESTION',
          status: 'PENDING'
        }
      ],
      completedStageArtifacts: {}
    };

    jobsTable.set(jobId, newJob);

    return reply.status(201).send({
      job: newJob,
      isDuplicate: false,
      message: 'Analysis job created successfully.'
    });
  });

  // GET /api/repositories
  server.get('/api/repositories', async (_request, reply) => {
    const repos = Array.from(db.getTable('repositories').values());
    return reply.status(200).send({ repositories: repos });
  });

  // GET /api/repositories/:id/snapshots
  server.get('/api/repositories/:id/snapshots', async (request, reply) => {
    const { id } = request.params as { id: string };
    const snapshots = Array.from(db.getTable('repository_snapshots').values()).filter(
      (s) => s.repositoryId === id
    );
    return reply.status(200).send({ repositoryId: id, snapshots });
  });
}
