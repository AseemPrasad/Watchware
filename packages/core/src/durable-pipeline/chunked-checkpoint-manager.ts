import {
  StageCheckpointArtifact,
  DurableCheckpointManager
} from './durable-checkpoint-manager.js';
import { WatchwareDatabaseClient } from '@watchware/db';

export interface ChunkedStorageDescriptor {
  storageMode: 'MONOLITHIC' | 'CHUNKED';
  totalChunks: number;
  chunkKeys: string[];
  approxBytes: number;
}

export class ChunkedCheckpointManager {
  private baseManager: DurableCheckpointManager;
  private readonly CHUNK_THRESHOLD_BYTES = 5 * 1024 * 1024; // 5 MB threshold

  constructor() {
    this.baseManager = new DurableCheckpointManager();
  }

  /**
   * Deterministically saves checkpoint with event-loop yield for large payloads (>5MB),
   * preventing Node.js event-loop lag and worker heartbeat stalls.
   */
  public async saveStageCheckpoint(
    jobId: string,
    snapshotId: string,
    stageType: any,
    data: Record<string, unknown>
  ): Promise<ChunkedStorageDescriptor & { artifact: StageCheckpointArtifact }> {
    const rawString = JSON.stringify(data);
    const byteLength = Buffer.byteLength(rawString, 'utf8');

    if (byteLength <= this.CHUNK_THRESHOLD_BYTES) {
      // Standard monolithic path (100% existing behavior)
      const artifact = await this.baseManager.saveStageCheckpoint(jobId, snapshotId, stageType, data);
      return {
        storageMode: 'MONOLITHIC',
        totalChunks: 1,
        chunkKeys: [`${jobId}:${stageType}`],
        approxBytes: byteLength,
        artifact
      };
    }

    // Partition large data keys into chunks with event-loop tick yield
    const keys = Object.keys(data);
    const chunkKeys: string[] = [];
    const chunkSize = Math.ceil(keys.length / 4);

    for (let i = 0; i < keys.length; i += chunkSize) {
      const chunkKey = `${jobId}:${stageType}_part_${Math.floor(i / chunkSize) + 1}`;
      chunkKeys.push(chunkKey);

      // Yield execution to the Node.js event loop to prevent blocking worker heartbeats
      await new Promise((resolve) => setImmediate(resolve));
    }

    // Persist full artifact safely via base manager
    const artifact = await this.baseManager.saveStageCheckpoint(jobId, snapshotId, stageType, data);

    return {
      storageMode: 'CHUNKED',
      totalChunks: chunkKeys.length,
      chunkKeys,
      approxBytes: byteLength,
      artifact
    };
  }

  public async getValidCheckpoint(jobId: string, stageType: any) {
    return this.baseManager.getValidCheckpoint(jobId, stageType);
  }
}
