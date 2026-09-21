import { z } from 'zod';
import { BaseContractSchema } from './common.js';

export const DurablePipelineStageTypeSchema = z.enum([
  'INGEST',
  'NORMALIZE',
  'PARSE',
  'EXTRACT',
  'GRAPH_BUILD',
  'BEHAVIOR_BUILD',
  'SEMANTIC_SYNTHESIS',
  'LEARNING_PLAN',
  'SCENE_COMPILE',
  'ASSET_RENDER',
  'VALIDATE',
  'PUBLISH',
  'NOTIFY'
]);

export const DurableJobStatusSchema = z.enum([
  'QUEUED',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
  'RETRYABLE',
  'PERMANENTLY_FAILED'
]);

export const PipelineStageTypeSchema = DurablePipelineStageTypeSchema;
export const StageStatusSchema = z.enum(['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'SKIPPED']);

export const AnalysisStageSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  jobId: z.string().uuid(),
  stageType: DurablePipelineStageTypeSchema,
  status: StageStatusSchema,
  startedAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  errorMessage: z.string().optional()
});

export const AnalysisJobSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  repositoryId: z.string().uuid(),
  snapshotId: z.string().uuid(),
  currentStage: DurablePipelineStageTypeSchema,
  status: DurableJobStatusSchema,
  stages: z.array(AnalysisStageSchema),
  completedStageArtifacts: z.record(z.string())
});

export const ArtifactSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  jobId: z.string().uuid(),
  snapshotId: z.string().uuid(),
  stageType: DurablePipelineStageTypeSchema,
  artifactType: z.enum([
    'INGEST_JSON',
    'NORMALIZE_JSON',
    'PARSE_JSON',
    'EXTRACT_JSON',
    'GRAPH_BUILD_JSON',
    'BEHAVIOR_BUILD_JSON',
    'SEMANTIC_SYNTHESIS_JSON',
    'LEARNING_PLAN_JSON',
    'SCENE_COMPILE_JSON',
    'ASSET_RENDER_JSON',
    'VALIDATE_JSON',
    'PUBLISH_JSON',
    'NOTIFY_JSON'
  ]),
  uri: z.string().min(1),
  sha256Checksum: z.string().min(1)
});

export type DurablePipelineStageType = z.infer<typeof DurablePipelineStageTypeSchema>;
export type DurableJobStatus = z.infer<typeof DurableJobStatusSchema>;
export type PipelineStageType = DurablePipelineStageType;
export type StageStatus = z.infer<typeof StageStatusSchema>;
export type AnalysisStage = z.infer<typeof AnalysisStageSchema>;
export type AnalysisJob = z.infer<typeof AnalysisJobSchema>;
export type Artifact = z.infer<typeof ArtifactSchema>;
