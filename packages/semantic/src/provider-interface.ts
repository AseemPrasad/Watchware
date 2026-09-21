import { z } from 'zod';
import { ConfidenceLevelSchema } from '@watchware/contracts';

export const SemanticMetadataSchema = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),
  modelVersion: z.string().optional(),
  promptVersion: z.string().min(1),
  inputArtifactHash: z.string().min(1),
  outputHash: z.string().min(1),
  timestamp: z.string().min(1),
  tokensUsed: z.number().int().min(0).optional(),
  estimatedCostUsd: z.number().min(0).optional()
});

export const SemanticAnalysisRequestSchema = z.object({
  task: z.enum(['ANALYZE_DOMAIN', 'SYNTHESIZE_CONCEPTS', 'EXPLAIN_BEHAVIOR', 'GENERATE_QUESTIONS']),
  structuredInput: z.record(z.unknown()),
  promptVersion: z.string().default('1.0.0'),
  timeoutMs: z.number().positive().default(30000),
  maxTokens: z.number().positive().default(2048)
});

export const SemanticAnalysisResponseSchema = z.object({
  success: z.boolean(),
  result: z.unknown(),
  metadata: SemanticMetadataSchema,
  rawPrompt: z.string().optional(),
  warnings: z.array(z.string()).default([])
});

export type SemanticMetadata = z.infer<typeof SemanticMetadataSchema>;
export type SemanticAnalysisRequest = z.infer<typeof SemanticAnalysisRequestSchema>;
export type SemanticAnalysisResponse = z.infer<typeof SemanticAnalysisResponseSchema>;

export interface SemanticProvider {
  providerName: string;
  modelName: string;

  analyze(request: SemanticAnalysisRequest): Promise<SemanticAnalysisResponse>;
  synthesize(request: SemanticAnalysisRequest): Promise<SemanticAnalysisResponse>;
  explain(request: SemanticAnalysisRequest): Promise<SemanticAnalysisResponse>;
  generateQuestions(request: SemanticAnalysisRequest): Promise<SemanticAnalysisResponse>;
}
