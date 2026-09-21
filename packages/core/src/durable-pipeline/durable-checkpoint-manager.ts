import { StageCheckpointArtifact, StageCheckpointArtifactSchema } from './stage-contracts.js';
import { DurablePipelineStageType } from '@watchware/contracts';
import { createHash } from 'crypto';

export class DurableCheckpointManager {
  private checkpoints = new Map<string, StageCheckpointArtifact>();

  private getCheckpointKey(jobId: string, stageType: DurablePipelineStageType): string {
    return `${jobId}:${stageType}`;
  }

  public async saveStageCheckpoint(
    jobId: string,
    snapshotId: string,
    stageType: DurablePipelineStageType,
    data: Record<string, unknown>
  ): Promise<StageCheckpointArtifact> {
    const rawJson = JSON.stringify(data);
    const checksum = createHash('sha256').update(rawJson).digest('hex');

    const artifact: StageCheckpointArtifact = {
      jobId,
      snapshotId,
      stageType,
      checksum,
      data,
      createdAt: new Date().toISOString()
    };

    const validated = StageCheckpointArtifactSchema.parse(artifact);
    const key = this.getCheckpointKey(jobId, stageType);
    this.checkpoints.set(key, validated);
    return validated;
  }

  public async getValidCheckpoint(
    jobId: string,
    stageType: DurablePipelineStageType
  ): Promise<StageCheckpointArtifact | null> {
    const key = this.getCheckpointKey(jobId, stageType);
    const artifact = this.checkpoints.get(key);
    if (!artifact) return null;

    try {
      return StageCheckpointArtifactSchema.parse(artifact);
    } catch {
      return null;
    }
  }

  public async hasValidCheckpoint(
    jobId: string,
    stageType: DurablePipelineStageType
  ): Promise<boolean> {
    const cp = await this.getValidCheckpoint(jobId, stageType);
    return cp !== null;
  }

  public clear() {
    this.checkpoints.clear();
  }
}
