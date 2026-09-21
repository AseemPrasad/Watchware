import { z } from 'zod';

export const PipelineStageSchema = z.enum([
  'REPOSITORY_INGESTION',
  'EVIDENCE_EXTRACTION',
  'SOFTWARE_MODEL_COMPILATION',
  'BEHAVIOR_MODEL_COMPILATION',
  'LEARNING_MODEL_COMPILATION',
  'SCENE_GRAPH_COMPILATION',
  'AUDIO_ASSET_GENERATION',
  'SESSION_PUBLICATION'
]);

export const JobCheckpointSchema = z.object({
  jobId: z.string().uuid(),
  repositoryUrl: z.string().url(),
  commitHash: z.string().min(1),
  currentStage: PipelineStageSchema,
  completedStages: z.array(PipelineStageSchema),
  stageArtifactPaths: z.record(PipelineStageSchema, z.string()),
  updatedAt: z.string().datetime(),
  errorMessage: z.string().optional()
});

export type PipelineStage = z.infer<typeof PipelineStageSchema>;
export type JobCheckpoint = z.infer<typeof JobCheckpointSchema>;
