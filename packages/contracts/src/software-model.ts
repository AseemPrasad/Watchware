import { z } from 'zod';
import { EvidenceRecordSchema } from './evidence.js';
import { ConfidenceLevelSchema } from './common.js';

export const SymbolKindSchema = z.enum([
  'FUNCTION',
  'METHOD',
  'CLASS',
  'INTERFACE',
  'TYPE_ALIAS',
  'VARIABLE',
  'ENDPOINT',
  'DATABASE_TABLE',
  'DATABASE_COLUMN'
]);

export const CodeSymbolSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: SymbolKindSchema,
  filePath: z.string().min(1),
  exported: z.boolean(),
  evidence: EvidenceRecordSchema,
  confidence: ConfidenceLevelSchema
});

export const DependencyEdgeSchema = z.object({
  sourceSymbolId: z.string().min(1),
  targetSymbolId: z.string().min(1),
  edgeType: z.enum(['CALLS', 'IMPORTS', 'INHERITS', 'USES_TYPE', 'QUERIES_TABLE']),
  evidence: EvidenceRecordSchema
});

export const ModuleComponentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  path: z.string().min(1),
  symbols: z.array(CodeSymbolSchema),
  evidence: EvidenceRecordSchema
});

export const SoftwareModelSchema = z.object({
  version: z.literal('1.0'),
  repositoryUrl: z.string().url(),
  commitHash: z.string().min(1),
  modules: z.array(ModuleComponentSchema),
  dependencies: z.array(DependencyEdgeSchema),
  metadata: z.record(z.unknown())
});

export type SymbolKind = z.infer<typeof SymbolKindSchema>;
export type CodeSymbol = z.infer<typeof CodeSymbolSchema>;
export type DependencyEdge = z.infer<typeof DependencyEdgeSchema>;
export type ModuleComponent = z.infer<typeof ModuleComponentSchema>;
export type SoftwareModel = z.infer<typeof SoftwareModelSchema>;
