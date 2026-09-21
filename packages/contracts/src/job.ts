import { z } from 'zod';
import { BaseContractSchema } from './common.js';

export const PipelineStageTypeSchema = z.enum([
  'REPOSITORY_INGESTION',
  'EVIDENCE_EXTRACTION',
  'SOFTWARE_MODEL_COMPILATION',
  'BEHAVIOR_MODEL_COMPILATION',
  'LEARNING_MODEL_COMPILATION',
  'SCENE_GRAPH_COMPILATION',
  'AUDIO_ASSET_GENERATION',
  'SESSION_PUBLICATION'
]);

export const StageStatusSchema = z.enum([
  'PENDING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'SKIPPED'
]);

export const AnalysisStageSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  jobId: z.string().uuid(),
  stageType: PipelineStageTypeSchema,
  status: StageStatusSchema,
  startedAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  errorMessage: z.string().optional()
});

export const AnalysisJobSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  repositoryId: z.string().uuid(),
  snapshotId: z.string().uuid(),
  currentStage: PipelineStageTypeSchema,
  status: StageStatusSchema,
  stages: z.array(AnalysisStageSchema),
  completedStageArtifacts: z.record(z.string().url().or(z.string()))
});

export const ArtifactSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  jobId: z.string().uuid(),
  snapshotId: z.string().uuid(),
  stageType: PipelineStageTypeSchema,
  artifactType: z.enum([
    'EVIDENCE_JSON',
    'SOFTWARE_MODEL_JSON',
    'BEHAVIOR_MODEL_JSON',
    'LEARNING_MODEL_JSON',
    'SCENE_GRAPH_JSON',
    'AUDIO_MP3',
    'SESSION_JSON'
  ]),
  uri: z.string().min(1),
  sha256Checksum: z.string().min(1)
});

export type PipelineStageType = z.infer<typeof PipelineStageTypeSchema>;
export type StageStatus = z.infer<typeof StageStatusSchema>;
export type AnalysisStage = z.infer<typeof AnalysisStageSchema>;
export type AnalysisJob = z.infer<typeof AnalysisJobSchema>;
export type Artifact = z.infer<typeof ArtifactSchema>;
