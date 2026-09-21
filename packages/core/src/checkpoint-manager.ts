import { JobCheckpoint, PipelineStage, JobCheckpointSchema } from '@watchware/contracts';

export interface CheckpointStore {
  saveCheckpoint(checkpoint: JobCheckpoint): Promise<void>;
  getCheckpoint(jobId: string): Promise<JobCheckpoint | null>;
}

export class InMemoryCheckpointStore implements CheckpointStore {
  private store = new Map<string, JobCheckpoint>();

  public async saveCheckpoint(checkpoint: JobCheckpoint): Promise<void> {
    // Strict schema validation
    const validated = JobCheckpointSchema.parse(checkpoint);
    this.store.set(validated.jobId, validated);
  }

  public async getCheckpoint(jobId: string): Promise<JobCheckpoint | null> {
    const cp = this.store.get(jobId);
    return cp ? JobCheckpointSchema.parse(cp) : null;
  }
}

export class CheckpointManager {
  constructor(private store: CheckpointStore) {}

  public async recordStageCompletion(
    jobId: string,
    repositoryUrl: string,
    commitHash: string,
    completedStage: PipelineStage,
    nextStage: PipelineStage,
    artifactPath: string
  ): Promise<JobCheckpoint> {
    const existing = await this.store.getCheckpoint(jobId);

    const completedStages = existing ? Array.from(new Set([...existing.completedStages, completedStage])) : [completedStage];
    const stageArtifactPaths = existing ? { ...existing.stageArtifactPaths, [completedStage]: artifactPath } : { [completedStage]: artifactPath };

    const checkpoint: JobCheckpoint = {
      jobId,
      repositoryUrl,
      commitHash,
      currentStage: nextStage,
      completedStages,
      stageArtifactPaths: stageArtifactPaths as Record<PipelineStage, string>,
      updatedAt: new Date().toISOString()
    };

    await this.store.saveCheckpoint(checkpoint);
    return checkpoint;
  }
}
