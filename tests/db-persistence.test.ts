import { describe, it, expect, beforeEach } from 'vitest';
import {
  WatchwareDatabaseClient,
  SnapshotRepository,
  EvidenceRepository,
  SoftwareRepository,
  LearningRepository,
  SessionRepository,
  seedDevelopmentDatabase
} from '../packages/db/src/index.js';
import { randomUUID } from 'crypto';

describe('Watchware PostgreSQL Relational Persistence & Snapshot Immutability', () => {
  let db: WatchwareDatabaseClient;
  let snapshotRepo: SnapshotRepository;
  let evidenceRepo: EvidenceRepository;
  let softwareRepo: SoftwareRepository;
  let learningRepo: LearningRepository;
  let sessionRepo: SessionRepository;

  beforeEach(() => {
    db = new WatchwareDatabaseClient();
    snapshotRepo = new SnapshotRepository(db);
    evidenceRepo = new EvidenceRepository(db);
    softwareRepo = new SoftwareRepository(db);
    learningRepo = new LearningRepository(db);
    sessionRepo = new SessionRepository(db);
  });

  it('runs deterministic seed and loads repository, snapshot, and session records', async () => {
    const seed = await seedDevelopmentDatabase(db);
    expect(seed.snapshotId).toBeDefined();

    const repo = await snapshotRepo.getRepositoryById(seed.repoId);
    expect(repo?.name).toBe('watchware-core');

    const snapshot = await snapshotRepo.getSnapshotById(seed.snapshotId);
    expect(snapshot?.commitHash).toBe('a1b2c3d4e5f6');

    const session = await sessionRepo.getSessionById(seed.sessionId);
    expect(session?.playbackState).toBe('IDLE');
  });

  it('performs efficient evidence lookup by snapshot and file path', async () => {
    const seed = await seedDevelopmentDatabase(db);
    const records = await evidenceRepo.findEvidenceBySnapshotAndFile(
      seed.snapshotId,
      'packages/core/src/pipeline.ts'
    );

    expect(records.length).toBe(1);
    expect(records[0].confidence).toBe('VERIFIED');
    expect(records[0].evidenceType).toBe('STATIC_AST');
  });

  it('enforces snapshot immutability: historical sessions are preserved when new snapshots are created', async () => {
    const seed = await seedDevelopmentDatabase(db);

    // Initial session is bound to Snapshot 1
    const originalSession = await sessionRepo.getSessionById(seed.sessionId);
    expect(originalSession?.snapshotId).toBe(seed.snapshotId);

    // A new commit comes in -> create Snapshot 2
    const snapshot2Id = randomUUID();
    const snapshot2 = await snapshotRepo.createSnapshot({
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: snapshot2Id,
      repositoryId: seed.repoId,
      commitHash: 'b2c3d4e5f6a7',
      snapshotTimestamp: new Date().toISOString()
    });

    expect(snapshot2.id).toBe(snapshot2Id);

    // Historical Session bound to Snapshot 1 MUST remain completely unmutated
    const historicalSession = await sessionRepo.getSessionById(seed.sessionId);
    expect(historicalSession?.snapshotId).toBe(seed.snapshotId);
    expect(historicalSession?.snapshotId).not.toBe(snapshot2Id);
  });

  it('prevents deletion of snapshots that have active historical sessions bound (RESTRICT constraint)', async () => {
    const seed = await seedDevelopmentDatabase(db);

    // Attempting to delete snapshot1 while active session exists must throw error
    await expect(snapshotRepo.deleteSnapshot(seed.snapshotId)).rejects.toThrow(
      `Cannot delete snapshot ${seed.snapshotId} because active sessions reference it`
    );
  });
});
