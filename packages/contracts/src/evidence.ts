import { z } from 'zod';
import { BaseContractSchema, ConfidenceLevelSchema, LocationSchema } from './common.js';

export const EvidenceTypeSchema = z.enum([
  'STATIC_AST',
  'DYNAMIC_TRACING',
  'CONFIG_ANALYSIS',
  'GIT_HISTORY',
  'LLM_SYNTHESIS',
  'SOURCE_CODE',
  'SYMBOL',
  'RELATIONSHIP',
  'CONFIG',
  'TEST',
  'DATABASE_SCHEMA',
  'RUNTIME_OBSERVATION',
  'DERIVED_GRAPH'
]);

export const EvidenceRecordSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  repositoryId: z.string().uuid(),
  snapshotId: z.string().uuid(),
  filePath: z.string().min(1),
  startLocation: z.object({
    line: z.number().int().positive(),
    column: z.number().int().nonnegative()
  }),
  endLocation: z.object({
    line: z.number().int().positive(),
    column: z.number().int().nonnegative()
  }),
  entityId: z.string().optional(),
  evidenceType: EvidenceTypeSchema,
  confidence: ConfidenceLevelSchema,
  snippet: z.string().optional(),
  description: z.string().min(1)
});

export type EvidenceType = z.infer<typeof EvidenceTypeSchema>;
export type EvidenceRecord = z.infer<typeof EvidenceRecordSchema>;
