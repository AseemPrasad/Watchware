import { z } from 'zod';
import { ConfidenceLevelSchema } from './confidence.js';

export const InvalidationReasonSchema = z.enum([
  'FILE_MODIFIED',
  'FILE_ADDED',
  'FILE_DELETED',
  'SYMBOL_CHANGED',
  'SYMBOL_REMOVED',
  'DEPENDENT_CALLER_AFFECTED',
  'BEHAVIOR_FLOW_AFFECTED',
  'CONCEPT_AFFECTED',
  'CHAPTER_AFFECTED',
  'SCENE_AFFECTED'
]);
export type InvalidationReason = z.infer<typeof InvalidationReasonSchema>;

export const InvalidationDecisionSchema = z.object({
  id: z.string(),
  targetKind: z.enum(['FILE', 'SYMBOL', 'RELATIONSHIP', 'API', 'DATABASE_MODEL', 'FLOW', 'CONCEPT', 'CHAPTER', 'SCENE']),
  targetId: z.string(),
  reason: InvalidationReasonSchema,
  triggerId: z.string(),
  explanation: z.string(),
  timestamp: z.string()
});
export type InvalidationDecision = z.infer<typeof InvalidationDecisionSchema>;

export const SnapshotDiffArtifactSchema = z.object({
  snapshotAId: z.string(),
  snapshotBId: z.string(),
  repositoryId: z.string(),
  summary: z.object({
    totalFilesChanged: z.number(),
    totalSymbolsAffected: z.number(),
    totalFlowsAffected: z.number(),
    totalConceptsAffected: z.number(),
    totalScenesAffected: z.number(),
    reusedAnalysisRatio: z.number()
  }),
  affectedFiles: z.array(z.object({
    filePath: z.string(),
    changeType: z.enum(['ADDED', 'MODIFIED', 'DELETED', 'UNCHANGED'])
  })),
  affectedSymbols: z.array(z.object({
    symbolId: z.string(),
    name: z.string(),
    changeType: z.enum(['ADDED', 'MODIFIED', 'REMOVED', 'AFFECTED_BY_DEPENDENCY'])
  })),
  affectedApis: z.array(z.string()),
  affectedDatabaseModels: z.array(z.string()),
  affectedFlows: z.array(z.string()),
  affectedConcepts: z.array(z.string()),
  affectedChapters: z.array(z.string()),
  affectedScenes: z.array(z.string()),
  invalidationDecisions: z.array(InvalidationDecisionSchema),
  createdAt: z.string()
});
export type SnapshotDiffArtifact = z.infer<typeof SnapshotDiffArtifactSchema>;
