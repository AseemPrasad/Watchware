import { z } from 'zod';
import { BaseContractSchema, ConfidenceLevelSchema } from './common.js';
import { EvidenceRecordSchema } from './evidence.js';

export const BusinessConceptSchema = BaseContractSchema.extend({
  id: z.string().min(1),
  snapshotId: z.string().min(1),
  domainName: z.string().min(1),
  description: z.string().min(1),
  relatedEntities: z.array(z.string()),
  relatedFlows: z.array(z.string()),
  evidence: z.array(EvidenceRecordSchema),
  confidence: ConfidenceLevelSchema.default('VERIFIED'),
  associatedEntityIds: z.array(z.string()).optional()
});

export const QuestionSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  text: z.string().min(1),
  category: z.enum(['ARCHITECTURE', 'DATA_FLOW', 'EDGE_CASE', 'PERFORMANCE', 'SECURITY']),
  evidence: z.array(EvidenceRecordSchema)
});

export const AnswerSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  questionId: z.string().uuid(),
  text: z.string().min(1),
  evidence: z.array(EvidenceRecordSchema)
});

export const LearningConceptSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  title: z.string().min(1),
  explanation: z.string().min(1),
  targetEntityIds: z.array(z.string()),
  evidence: z.array(EvidenceRecordSchema)
});

export const ChapterSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  order: z.number().int().nonnegative(),
  title: z.string().min(1),
  summary: z.string().min(1),
  concepts: z.array(LearningConceptSchema),
  questions: z.array(QuestionSchema),
  answers: z.array(AnswerSchema)
});

export const LearningModelSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  snapshotId: z.string().uuid(),
  title: z.string().min(1),
  overview: z.string().min(1),
  businessConcepts: z.array(BusinessConceptSchema),
  chapters: z.array(ChapterSchema)
});

export type BusinessConcept = z.infer<typeof BusinessConceptSchema>;
export type Question = z.infer<typeof QuestionSchema>;
export type Answer = z.infer<typeof AnswerSchema>;
export type LearningConcept = z.infer<typeof LearningConceptSchema>;
export type Chapter = z.infer<typeof ChapterSchema>;
export type LearningModel = z.infer<typeof LearningModelSchema>;
