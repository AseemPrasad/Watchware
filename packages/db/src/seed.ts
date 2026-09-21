import { WatchwareDatabaseClient } from './db-client.js';
import { SnapshotRepository } from './repositories/snapshot-repository.js';
import { EvidenceRepository } from './repositories/evidence-repository.js';
import { SoftwareRepository } from './repositories/software-repository.js';
import { LearningRepository } from './repositories/learning-repository.js';
import { SessionRepository } from './repositories/session-repository.js';
import { randomUUID } from 'crypto';

export async function seedDevelopmentDatabase(db: WatchwareDatabaseClient) {
  const snapshotRepo = new SnapshotRepository(db);
  const evidenceRepo = new EvidenceRepository(db);
  const softwareRepo = new SoftwareRepository(db);
  const learningRepo = new LearningRepository(db);
  const sessionRepo = new SessionRepository(db);

  const repoId = '11111111-1111-4111-a111-111111111111';
  const snapshotId = '22222222-2222-4222-a222-222222222222';
  const chapterId = '33333333-3333-4333-a333-333333333333';
  const sessionId = '44444444-4444-4444-a444-444444444444';

  await snapshotRepo.createRepository({
    schemaVersion: '1.0',
    createdAt: new Date().toISOString(),
    id: repoId,
    url: 'https://github.com/watchware/watchware-core',
    owner: 'watchware',
    name: 'watchware-core',
    defaultBranch: 'main',
    metadata: { env: 'development' }
  });

  await snapshotRepo.createSnapshot({
    schemaVersion: '1.0',
    createdAt: new Date().toISOString(),
    id: snapshotId,
    repositoryId: repoId,
    commitHash: 'a1b2c3d4e5f6',
    treeHash: 'tree_789',
    snapshotTimestamp: new Date().toISOString()
  });

  const evidence = await evidenceRepo.insertEvidenceRecord({
    schemaVersion: '1.0',
    createdAt: new Date().toISOString(),
    id: randomUUID(),
    repositoryId: repoId,
    snapshotId: snapshotId,
    filePath: 'packages/core/src/pipeline.ts',
    startLocation: { line: 10, column: 0 },
    endLocation: { line: 50, column: 1 },
    evidenceType: 'STATIC_AST',
    confidence: 'VERIFIED',
    description: 'Seed evidence for core pipeline runner'
  });

  await softwareRepo.insertEntity({
    schemaVersion: '1.0',
    createdAt: new Date().toISOString(),
    id: 'packages/core/src/pipeline.ts:PipelineRunner:10',
    snapshotId: snapshotId,
    kind: 'CLASS',
    name: 'PipelineRunner',
    filePath: 'packages/core/src/pipeline.ts',
    exported: true,
    evidence,
    confidence: 'VERIFIED'
  });

  await learningRepo.insertLearningModel({
    schemaVersion: '1.0',
    createdAt: new Date().toISOString(),
    id: randomUUID(),
    snapshotId: snapshotId,
    title: 'Watchware Core Architecture Walkthrough',
    overview: 'Introductory walkthrough of the Watchware compiler pipeline',
    businessConcepts: [],
    chapters: [
      {
        schemaVersion: '1.0',
        createdAt: new Date().toISOString(),
        id: chapterId,
        order: 1,
        title: 'Core Compiler Pipeline',
        summary: 'Overview of IR compilation stages',
        concepts: [],
        questions: [],
        answers: []
      }
    ]
  });

  await sessionRepo.createSession({
    schemaVersion: '1.0',
    createdAt: new Date().toISOString(),
    id: sessionId,
    repositoryId: repoId,
    snapshotId: snapshotId,
    activeChapterId: chapterId,
    playbackState: 'IDLE',
    currentTimestampMs: 0
  });

  return { repoId, snapshotId, chapterId, sessionId };
}
