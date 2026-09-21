import { z } from 'zod';
import { ConfidenceLevelSchema } from './confidence.js';

export const CompletenessCategorySchema = z.enum([
  'STRUCTURE',
  'BEHAVIOR',
  'RUNTIME',
  'SEMANTIC',
  'COVERAGE'
]);
export type CompletenessCategory = z.infer<typeof CompletenessCategorySchema>;

export const QualityMetricSchema = z.object({
  category: CompletenessCategorySchema,
  name: z.string(),
  score: z.number().min(0).max(1),
  details: z.string()
});
export type QualityMetric = z.infer<typeof QualityMetricSchema>;

export const LimitationExplanationSchema = z.object({
  category: CompletenessCategorySchema,
  title: z.string(),
  explanation: z.string(),
  impact: z.string()
});
export type LimitationExplanation = z.infer<typeof LimitationExplanationSchema>;

export const AnalysisCompletenessReportSchema = z.object({
  repositoryId: z.string(),
  snapshotId: z.string(),
  overallScore: z.number().min(0).max(1),
  metrics: z.object({
    repositoryCoverage: z.number().min(0).max(1),
    parseCoverage: z.number().min(0).max(1),
    unresolvedSymbolRatio: z.number().min(0).max(1),
    structuralCertainty: z.number().min(0).max(1),
    behavioralCertainty: z.number().min(0).max(1),
    runtimeEvidenceAvailability: z.number().min(0).max(1),
    semanticEvidenceCoverage: z.number().min(0).max(1)
  }),
  unsupportedAreas: z.array(z.string()),
  limitations: z.array(LimitationExplanationSchema),
  generatedAt: z.string()
});
export type AnalysisCompletenessReport = z.infer<typeof AnalysisCompletenessReportSchema>;
