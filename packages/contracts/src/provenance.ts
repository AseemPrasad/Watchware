import { z } from 'zod';
import { ConfidenceLevelSchema } from './common.js';
import { EvidenceRecordSchema } from './evidence.js';

export const ReasoningTypeSchema = z.enum([
  'DETERMINISTIC_AST',
  'DYNAMIC_TRACING',
  'STATIC_CONFIG',
  'GIT_CHURN',
  'LLM_SYNTHESIS',
  'GRAPH_PROJECTION'
]);

export const ProvenanceClaimSchema = z.object({
  id: z.string().min(1),
  claim: z.string().min(1),
  confidence: ConfidenceLevelSchema,
  evidenceReferences: z.array(z.string().min(1)),
  reasoningType: ReasoningTypeSchema,
  sourceSnapshotId: z.string().uuid(),
  producer: z.string().min(1),
  producerVersion: z.string().min(1),
  timestamp: z.string().min(1)
});

export const QuestionAnswerTraceSchema = z.object({
  questionId: z.string().min(1),
  question: z.string().min(1),
  answer: z.string().min(1),
  claims: z.array(ProvenanceClaimSchema),
  evidence: z.array(EvidenceRecordSchema),
  sourceLocations: z.array(z.object({
    filePath: z.string().min(1),
    startLine: z.number().int().min(1),
    endLine: z.number().int().min(1),
    snippet: z.string().optional()
  }))
});

export type ReasoningType = z.infer<typeof ReasoningTypeSchema>;
export type ProvenanceClaim = z.infer<typeof ProvenanceClaimSchema>;
export type QuestionAnswerTrace = z.infer<typeof QuestionAnswerTraceSchema>;
