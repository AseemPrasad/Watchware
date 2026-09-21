import { z } from 'zod';
import { DurablePipelineStageType } from '@watchware/contracts';

export const StageCheckpointArtifactSchema = z.object({
  jobId: z.string().uuid(),
  snapshotId: z.string().uuid(),
  stageType: z.string(),
  checksum: z.string(),
  data: z.record(z.unknown()),
  createdAt: z.string().datetime()
});

export type StageCheckpointArtifact = z.infer<typeof StageCheckpointArtifactSchema>;

export interface StageDefinition {
  stageType: DurablePipelineStageType;
  order: number;
  timeoutMs: number;
  maxRetries: number;
}

export const DURABLE_PIPELINE_STAGES: StageDefinition[] = [
  { stageType: 'INGEST', order: 1, timeoutMs: 30000, maxRetries: 3 },
  { stageType: 'NORMALIZE', order: 2, timeoutMs: 30000, maxRetries: 3 },
  { stageType: 'PARSE', order: 3, timeoutMs: 60000, maxRetries: 3 },
  { stageType: 'EXTRACT', order: 4, timeoutMs: 60000, maxRetries: 3 },
  { stageType: 'GRAPH_BUILD', order: 5, timeoutMs: 60000, maxRetries: 3 },
  { stageType: 'BEHAVIOR_BUILD', order: 6, timeoutMs: 60000, maxRetries: 3 },
  { stageType: 'SEMANTIC_SYNTHESIS', order: 7, timeoutMs: 120000, maxRetries: 3 },
  { stageType: 'LEARNING_PLAN', order: 8, timeoutMs: 60000, maxRetries: 3 },
  { stageType: 'SCENE_COMPILE', order: 9, timeoutMs: 60000, maxRetries: 3 },
  { stageType: 'ASSET_RENDER', order: 10, timeoutMs: 120000, maxRetries: 3 },
  { stageType: 'VALIDATE', order: 11, timeoutMs: 30000, maxRetries: 3 },
  { stageType: 'PUBLISH', order: 12, timeoutMs: 30000, maxRetries: 3 },
  { stageType: 'NOTIFY', order: 13, timeoutMs: 15000, maxRetries: 3 }
];
