import { z } from 'zod';
import { BaseContractSchema } from './common.js';

export const LearningIntentSchema = z.enum([
  'UNDERSTAND',
  'JOIN_PROJECT',
  'MODIFY',
  'ARCHITECTURE_REVIEW',
  'LEGACY_MAINTENANCE'
]);

export const AnalysisDepthSchema = z.enum([
  'QUICK_OVERVIEW',
  'BALANCED',
  'DEEP_DIVE'
]);

export const RepositorySubmissionRequestSchema = z.object({
  repositoryUrl: z.string().url(),
  learningIntent: LearningIntentSchema.default('UNDERSTAND'),
  depth: AnalysisDepthSchema.default('BALANCED'),
  branchRef: z.string().optional(),
  targetAreas: z.array(z.string()).optional()
});

export const NormalizedGitHubUrlSchema = z.object({
  owner: z.string().min(1),
  repository: z.string().min(1),
  requestedRef: z.string().min(1),
  canonicalUrl: z.string().url()
});

export type LearningIntent = z.infer<typeof LearningIntentSchema>;
export type AnalysisDepth = z.infer<typeof AnalysisDepthSchema>;
export type RepositorySubmissionRequest = z.infer<typeof RepositorySubmissionRequestSchema>;
export type NormalizedGitHubUrl = z.infer<typeof NormalizedGitHubUrlSchema>;
