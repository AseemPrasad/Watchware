import { z } from 'zod';
import { BaseContractSchema, ConfidenceLevelSchema } from './common.js';
import { EvidenceRecordSchema } from './evidence.js';

export const SoftwareEntityKindSchema = z.enum([
  'FILE',
  'MODULE',
  'FUNCTION',
  'METHOD',
  'CLASS',
  'INTERFACE',
  'TYPE_ALIAS',
  'VARIABLE',
  'CONSTANT',
  'DECORATOR',
  'ANNOTATION',
  'STRUCT',
  'ENUM',
  'PACKAGE',
  'ENDPOINT',
  'DATABASE_TABLE',
  'DATABASE_COLUMN'
]);

export const SoftwareEntitySchema = BaseContractSchema.extend({
  id: z.string().min(1),
  snapshotId: z.string().uuid(),
  kind: SoftwareEntityKindSchema,
  name: z.string().min(1),
  filePath: z.string().min(1),
  exported: z.boolean(),
  evidence: EvidenceRecordSchema,
  confidence: ConfidenceLevelSchema
});

export const SoftwareRelationshipKindSchema = z.enum([
  'CALLS',
  'IMPORTS',
  'EXPORTS',
  'INHERITS',
  'IMPLEMENTS',
  'USES_TYPE',
  'QUERIES_TABLE'
]);

export const SoftwareRelationshipSchema = BaseContractSchema.extend({
  id: z.string().uuid(),
  snapshotId: z.string().uuid(),
  sourceEntityId: z.string().min(1),
  targetEntityId: z.string().min(1),
  kind: SoftwareRelationshipKindSchema,
  evidence: EvidenceRecordSchema,
  confidence: ConfidenceLevelSchema
});

export type SoftwareEntityKind = z.infer<typeof SoftwareEntityKindSchema>;
export type SoftwareEntity = z.infer<typeof SoftwareEntitySchema>;
export type SoftwareRelationshipKind = z.infer<typeof SoftwareRelationshipKindSchema>;
export type SoftwareRelationship = z.infer<typeof SoftwareRelationshipSchema>;
