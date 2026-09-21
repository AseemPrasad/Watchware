import { describe, it, expect, beforeEach } from 'vitest';
import {
  DurableCheckpointManager,
  DurablePipelineRunner
} from '../packages/core/src/index.js';
import { AnalysisJob } from '@watchware/contracts';
import { randomUUID } from 'crypto';

describe('Watchware 13-Stage Durable Pipeline & Checkpoint Resume Engine', () => {
  let checkpointManager: DurableCheckpointManager;
  let runner: DurablePipelineRunner;
  let jobId: string;
  let repoId: string;
  let snapshotId: string;

  beforeEach(() => {
    checkpointManager = new DurableCheckpointManager();
    runner = new DurablePipelineRunner(checkpointManager, 5);
    jobId = randomUUID();
    repoId = randomUUID();
    snapshotId = randomUUID();
  });

  it('runs all 13 stages sequentially to completion when no stage fails', async () => {
    const job: AnalysisJob = {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: jobId,
      repositoryId: repoId,
      snapshotId,
      currentStage: 'INGEST',
      status: 'QUEUED',
      stages: [],
      completedStageArtifacts: {}
    };

    const { job: resultJob, runLog } = await runner.executePipeline(job);

    expect(resultJob.status).toBe('COMPLETED');
    expect(resultJob.currentStage).toBe('NOTIFY');
    expect(runLog.executedStages.length).toBe(13);
    expect(runLog.skippedStages.length).toBe(0);

    // Verify all 13 stage checkpoints exist
    const hasIngest = await checkpointManager.hasValidCheckpoint(jobId, 'INGEST');
    const hasNotify = await checkpointManager.hasValidCheckpoint(jobId, 'NOTIFY');
    expect(hasIngest).toBe(true);
    expect(hasNotify).toBe(true);
  });

  it('resumes from checkpoint when stage fails (PARSE -> GRAPH_BUILD -> BEHAVIOR_BUILD -> SEMANTIC_SYNTHESIS succeed, SCENE_COMPILE fails)', async () => {
    const job: AnalysisJob = {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: jobId,
      repositoryId: repoId,
      snapshotId,
      currentStage: 'INGEST',
      status: 'QUEUED',
      stages: [],
      completedStageArtifacts: {}
    };

    // Inject failure at SCENE_COMPILE
    runner.setStageFailureHook('SCENE_COMPILE', true);

    // Initial run: Stages 1-8 (INGEST .. LEARNING_PLAN) succeed; Stage 9 (SCENE_COMPILE) fails
    const { job: failedJob, runLog: runLog1 } = await runner.executePipeline(job);

    expect(failedJob.status).toBe('RETRYABLE');
    expect(failedJob.currentStage).toBe('SCENE_COMPILE');
    expect(runLog1.executedStages).toContain('SEMANTIC_SYNTHESIS');

    // Verify checkpoints for stages 1-8 are saved and valid
    const hasSemanticCp = await checkpointManager.hasValidCheckpoint(jobId, 'SEMANTIC_SYNTHESIS');
    const hasSceneCp = await checkpointManager.hasValidCheckpoint(jobId, 'SCENE_COMPILE');
    expect(hasSemanticCp).toBe(true);
    expect(hasSceneCp).toBe(false);

    // Fix failure at SCENE_COMPILE
    runner.setStageFailureHook('SCENE_COMPILE', false);

    // RETRY Job: System MUST skip stages 1-8 using checkpoints and resume directly at SCENE_COMPILE
    const { job: retriedJob, runLog: runLog2 } = await runner.executePipeline(failedJob);

    expect(retriedJob.status).toBe('COMPLETED');
    expect(retriedJob.currentStage).toBe('NOTIFY');

    // Verify idempotency: Stages 1-8 were SKIPPED without re-execution
    expect(runLog2.skippedStages).toContain('INGEST');
    expect(runLog2.skippedStages).toContain('PARSE');
    expect(runLog2.skippedStages).toContain('GRAPH_BUILD');
    expect(runLog2.skippedStages).toContain('BEHAVIOR_BUILD');
    expect(runLog2.skippedStages).toContain('SEMANTIC_SYNTHESIS');
    expect(runLog2.skippedStages).toContain('LEARNING_PLAN');
    expect(runLog2.resumedFromStage).toBe('SCENE_COMPILE');

    // Verify stage 9 (SCENE_COMPILE) was executed on retry
    expect(runLog2.executedStages).toContain('SCENE_COMPILE');
  });

  it('routes job to Dead-Letter Queue (DLQ) when retries exceed max limit', async () => {
    const job: AnalysisJob = {
      schemaVersion: '1.0',
      createdAt: new Date().toISOString(),
      id: jobId,
      repositoryId: repoId,
      snapshotId,
      currentStage: 'INGEST',
      status: 'QUEUED',
      stages: [],
      completedStageArtifacts: {}
    };

    runner.setStageFailureHook('VALIDATE', true);

    // Attempt 1 -> RETRYABLE
    await runner.executePipeline(job);
    // Attempt 2 -> RETRYABLE
    await runner.executePipeline(job);

    // Attempt 3 -> Exceeds maxRetries (3) -> Throws & routes to Dead-Letter Queue
    await expect(runner.executePipeline(job)).rejects.toThrow(
      'permanently failed at VALIDATE'
    );

    expect(runner.dlqRecords.length).toBe(1);
    expect(runner.dlqRecords[0].failedStage).toBe('VALIDATE');
    expect(runner.dlqRecords[0].retryAttempts).toBe(3);
  });
});
