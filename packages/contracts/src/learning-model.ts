import { z } from 'zod';
import { EvidenceRecordSchema } from './evidence.js';

export const AnticipatedQuestionSchema = z.object({
  id: z.string().uuid(),
  question: z.string().min(1),
  answer: z.string().min(1),
  evidence: z.array(EvidenceRecordSchema)
});

export const ConceptBeatSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  explanation: z.string().min(1),
  targetSymbolIds: z.array(z.string()),
  evidence: z.array(EvidenceRecordSchema)
});

export const LegacyChapterSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().nonnegative(),
  title: z.string().min(1),
  summary: z.string().min(1),
  concepts: z.array(ConceptBeatSchema),
  anticipatedQuestions: z.array(AnticipatedQuestionSchema)
});

export const LegacyLearningModelSchema = z.object({
  version: z.literal('1.0'),
  repositoryUrl: z.string().url(),
  commitHash: z.string().min(1),
  title: z.string().min(1),
  overview: z.string().min(1),
  chapters: z.array(LegacyChapterSchema)
});

export type AnticipatedQuestion = z.infer<typeof AnticipatedQuestionSchema>;
export type ConceptBeat = z.infer<typeof ConceptBeatSchema>;
export type LegacyChapter = z.infer<typeof LegacyChapterSchema>;
export type LegacyLearningModel = z.infer<typeof LegacyLearningModelSchema>;
