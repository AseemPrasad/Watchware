import { z } from 'zod';
import { EvidenceRecordSchema } from './evidence.js';
import { ConfidenceLevelSchema } from './common.js';
import { BusinessConceptSchema } from './learning.js';

export const UserLearningIntentSchema = z.enum([
  'UNDERSTAND',
  'JOIN_PROJECT',
  'MODIFY',
  'ARCHITECTURE_REVIEW',
  'LEGACY_MAINTENANCE'
]);

export const AnswerabilitySchema = z.enum([
  'DIRECTLY_ANSWERABLE',
  'REQUIRES_RUNTIME_TRACING',
  'PARTIALLY_INFERRED'
]);

export const AnticipatedQuestionSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  reasonItMatters: z.string().min(1),
  relatedChapterId: z.string().optional(),
  relatedConcepts: z.array(z.string()),
  relatedEvidence: z.array(EvidenceRecordSchema),
  confidence: ConfidenceLevelSchema.default('VERIFIED'),
  answerability: AnswerabilitySchema.default('DIRECTLY_ANSWERABLE'),
  answer: z.string().min(1)
});

export const ConceptBeatSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  explanation: z.string().min(1),
  targetSymbolIds: z.array(z.string()),
  evidence: z.array(EvidenceRecordSchema)
});

export const LearningChapterSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().nonnegative(),
  title: z.string().min(1),
  summary: z.string().min(1),
  prerequisiteChapterIds: z.array(z.string()).default([]),
  architecturalImportance: z.enum(['HIGH', 'MEDIUM', 'LOW']).default('MEDIUM'),
  deservesVisualExplanation: z.boolean().default(true),
  concepts: z.array(ConceptBeatSchema),
  anticipatedQuestions: z.array(AnticipatedQuestionSchema)
});

export const SessionPartitionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  domainBoundary: z.string().min(1),
  chapters: z.array(LearningChapterSchema)
});

export const LearningModelSchema = z.object({
  version: z.literal('1.0'),
  repositoryUrl: z.string().url(),
  commitHash: z.string().min(1),
  userIntent: UserLearningIntentSchema.default('UNDERSTAND'),
  title: z.string().min(1),
  overview: z.string().min(1),
  businessConcepts: z.array(BusinessConceptSchema).default([]),
  sessions: z.array(SessionPartitionSchema),
  chapters: z.array(LearningChapterSchema),
  complexityMetrics: z.object({
    fileCount: z.number().int().min(0),
    totalChapters: z.number().int().min(0),
    totalSessions: z.number().int().min(0),
    hasPrerequisiteCycles: z.literal(false)
  })
});

export const TeachingUnitAnswerabilitySchema = z.enum([
  'FULLY_ANSWERABLE',
  'INSUFFICIENT_EVIDENCE',
  'UNKNOWN'
]);

export const TeachingUnitClaimSchema = z.object({
  id: z.string().min(1),
  statement: z.string().min(1),
  confidence: ConfidenceLevelSchema.default('VERIFIED'),
  evidenceRefIds: z.array(z.string()).default([]),
  isFactualNarrative: z.boolean().default(true)
});

export const TeachingUnitVisualPlanSchema = z.object({
  suggestedSceneType: z.string().min(1),
  focusedNodeIds: z.array(z.string()).default([]),
  diagramType: z.string().optional()
});

export const StructuredTeachingUnitSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  title: z.string().min(1),
  answer: z.string().min(1),
  explanation: z.string().min(1),
  claims: z.array(TeachingUnitClaimSchema).default([]),
  evidence: z.array(EvidenceRecordSchema).default([]),
  confidence: ConfidenceLevelSchema.default('VERIFIED'),
  answerability: TeachingUnitAnswerabilitySchema.default('FULLY_ANSWERABLE'),
  visualPlan: TeachingUnitVisualPlanSchema,
  sourceLocations: z.array(z.object({
    filePath: z.string(),
    startLine: z.number().optional(),
    endLine: z.number().optional()
  })).default([]),
  takeaway: z.string().min(1),
  relatedQuestions: z.array(z.string()).default([])
});

export type UserLearningIntent = z.infer<typeof UserLearningIntentSchema>;
export type Answerability = z.infer<typeof AnswerabilitySchema>;
export type AnticipatedQuestion = z.infer<typeof AnticipatedQuestionSchema>;
export type ConceptBeat = z.infer<typeof ConceptBeatSchema>;
export type LearningChapter = z.infer<typeof LearningChapterSchema>;
export type SessionPartition = z.infer<typeof SessionPartitionSchema>;
export type LearningModel = z.infer<typeof LearningModelSchema>;
export type TeachingUnitAnswerability = z.infer<typeof TeachingUnitAnswerabilitySchema>;
export type TeachingUnitClaim = z.infer<typeof TeachingUnitClaimSchema>;
export type TeachingUnitVisualPlan = z.infer<typeof TeachingUnitVisualPlanSchema>;
export type StructuredTeachingUnit = z.infer<typeof StructuredTeachingUnitSchema>;


